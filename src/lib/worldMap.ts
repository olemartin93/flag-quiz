import { geoNaturalEarth1, geoPath } from 'd3-geo'
import type { Feature, FeatureCollection, Geometry, MultiPolygon, Polygon, Position } from 'geojson'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import topologyJson from 'world-atlas/countries-50m.json'
import { CONTINENTS, COUNTRY_BY_CODE, type Continent } from '../data/countries'
import { GEO } from '../data/geo'

export type Point = readonly [number, number]
export type Bounds = readonly [Point, Point]

export interface MapShape {
  readonly key: string
  readonly name: string
  /** Quiz country this shape belongs to, or null for territories not in the quiz. */
  readonly code: string | null
  readonly continent: Continent | null
  readonly d: string
  /** Bounds and centre of the largest polygon, so France isn't framed with French Guiana. */
  readonly bounds: Bounds
  readonly centroid: Point
  /** Largest side of the main polygon, in map units. */
  readonly extent: number
}

export interface MapMarker {
  readonly code: string
  readonly point: Point
  /** Size of the drawn shape (0 when there is none). Markers fade out once the shape is big enough to tap. */
  readonly extent: number
}

type CountryProps = { readonly name: string }
const topology = topologyJson as unknown as Topology<{ countries: GeometryCollection<CountryProps> }>

const ANTARCTICA = '010'

const collection = feature(topology, topology.objects.countries) as FeatureCollection<Geometry, CountryProps>
const features = collection.features.filter((f) => f.id !== ANTARCTICA)

export const MAP_W = 1000
const projection = geoNaturalEarth1().fitWidth(MAP_W, { type: 'FeatureCollection', features })
const path = geoPath(projection)
const [[, top], [, bottom]] = path.bounds({ type: 'FeatureCollection', features })
projection.translate([projection.translate()[0], projection.translate()[1] - top + 4])
export const MAP_H = Math.ceil(bottom - top + 8)

const codeById = new Map<string, string>(Object.entries(GEO).map(([code, g]) => [g.id, code]))

function mainPolygon(f: Feature<Geometry, CountryProps>): Feature<Polygon | MultiPolygon, CountryProps> {
  const g = f.geometry
  if (g.type !== 'MultiPolygon') return f as Feature<Polygon, CountryProps>
  let best: Position[][] | undefined
  let bestArea = -1
  for (const coords of g.coordinates) {
    const a = path.area({ type: 'Polygon', coordinates: coords })
    if (a > bestArea) {
      bestArea = a
      best = coords
    }
  }
  return { ...f, geometry: { type: 'Polygon', coordinates: best ?? [] } }
}

const toPoint = (p: readonly number[]): Point => [p[0] ?? 0, p[1] ?? 0]

export const SHAPES: readonly MapShape[] = features.map((f, i) => {
  const id = f.id === undefined ? `n:${f.properties.name}` : String(f.id)
  // A few ids appear twice (e.g. Australia and its small island territories), so keys add the index.
  const key = `${i}:${id}`
  const code = codeById.get(id) ?? null
  const main = mainPolygon(f)
  const [a, b] = path.bounds(main)
  return {
    key,
    name: f.properties.name,
    code,
    continent: code ? (COUNTRY_BY_CODE.get(code)?.continent ?? null) : null,
    d: path(f) ?? '',
    bounds: [toPoint(a), toPoint(b)],
    centroid: toPoint(path.centroid(main)),
    extent: Math.max(b[0] - a[0], b[1] - a[1]),
  }
})

export const SHAPE_BY_CODE: ReadonlyMap<string, MapShape> = (() => {
  const map = new Map<string, MapShape>()
  for (const s of SHAPES) {
    if (s.code === null) continue
    const prev = map.get(s.code)
    if (!prev || s.extent > prev.extent) map.set(s.code, s)
  }
  return map
})()

export function project(lng: number, lat: number): Point {
  return toPoint(projection([lng, lat]) ?? [0, 0])
}

/** Countries too small to tap at world zoom get a dot (or are only a dot). */
export const MARKERS: readonly MapMarker[] = Object.entries(GEO).flatMap(([code, g]): MapMarker[] => {
  const shape = SHAPE_BY_CODE.get(code)
  const extent = shape?.extent ?? 0
  if (extent > 14) return []
  return [{ code, point: shape && extent > 0 ? shape.centroid : project(g.lng, g.lat), extent }]
})

export function countryCenter(code: string): Point | null {
  const shape = SHAPE_BY_CODE.get(code)
  if (shape) return shape.centroid
  const g = GEO[code]
  return g ? project(g.lng, g.lat) : null
}

/** Framing box for a country: its main polygon, or a small box around its marker. */
export function countryBounds(code: string): Bounds | null {
  const shape = SHAPE_BY_CODE.get(code)
  if (shape && shape.extent > 2) return shape.bounds
  const c = countryCenter(code)
  if (!c) return null
  return [
    [c[0] - 6, c[1] - 6],
    [c[0] + 6, c[1] + 6],
  ]
}

export function unionBounds(list: readonly Bounds[]): Bounds | null {
  if (list.length === 0) return null
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const [[a, b], [c, d]] of list) {
    x0 = Math.min(x0, a)
    y0 = Math.min(y0, b)
    x1 = Math.max(x1, c)
    y1 = Math.max(y1, d)
  }
  return [
    [x0, y0],
    [x1, y1],
  ]
}

function lngLatBox(west: number, south: number, east: number, north: number): Bounds {
  const pts: Point[] = []
  for (let i = 0; i <= 8; i++) {
    const lng = west + ((east - west) * i) / 8
    const lat = south + ((north - south) * i) / 8
    pts.push(project(lng, south), project(lng, north), project(west, lat), project(east, lat))
  }
  return [
    [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1]))],
    [Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))],
  ]
}

export const REGION_BOUNDS: Readonly<Record<Continent, Bounds>> = {
  Africa: lngLatBox(-20, -36, 55, 38),
  Asia: lngLatBox(25, -11, 150, 56),
  Europe: lngLatBox(-25, 34, 45, 71),
  'North America': lngLatBox(-140, 5, -52, 72),
  'South America': lngLatBox(-82, -56, -34, 13),
  Oceania: lngLatBox(110, -48, 180, 5),
}

/** Starting view: the inhabited world without the empty far Pacific and polar areas. */
export const HOME_BOUNDS: Bounds = lngLatBox(-120, -38, 150, 62)

export const WORLD_BOUNDS: Bounds = [
  [0, 0],
  [MAP_W, MAP_H],
]

export const CONTINENT_FILL: Readonly<Record<Continent, string>> = {
  Africa: 'fill-amber-300 dark:fill-amber-700',
  Asia: 'fill-rose-300 dark:fill-rose-800',
  Europe: 'fill-sky-300 dark:fill-sky-700',
  'North America': 'fill-emerald-300 dark:fill-emerald-700',
  'South America': 'fill-lime-300 dark:fill-lime-700',
  Oceania: 'fill-violet-300 dark:fill-violet-700',
}

export const CONTINENT_SWATCH: Readonly<Record<Continent, string>> = {
  Africa: 'bg-amber-300 dark:bg-amber-700',
  Asia: 'bg-rose-300 dark:bg-rose-800',
  Europe: 'bg-sky-300 dark:bg-sky-700',
  'North America': 'bg-emerald-300 dark:bg-emerald-700',
  'South America': 'bg-lime-300 dark:bg-lime-700',
  Oceania: 'bg-violet-300 dark:bg-violet-700',
}

export { CONTINENTS }
