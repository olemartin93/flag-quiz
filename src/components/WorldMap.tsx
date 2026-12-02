import { memo, useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { flagUrl } from '../lib/flags'
import { MAP_H, MAP_W, MARKERS, SHAPES, SHAPE_BY_CODE, WORLD_BOUNDS, countryCenter, type Bounds, type MapShape } from '../lib/worldMap'

interface View {
  readonly scale: number
  readonly x: number
  readonly y: number
}

interface Size {
  readonly w: number
  readonly h: number
}

export interface MapFocus {
  readonly bounds: Bounds
  /** Change to re-run the same focus (e.g. tapping a region chip twice). */
  readonly nonce: number
}

interface WorldMapProps {
  /** Tailwind fill classes for a country shape. Keep it stable (useCallback) so panning stays cheap. */
  readonly fillFor: (shape: MapShape) => string
  readonly markerFillFor: (code: string) => string
  readonly showFlags: boolean
  readonly selected: string | null
  readonly focus: MapFocus | null
  readonly onTap: (code: string | null) => void
  readonly className?: string
}

const MAX_ZOOM = 60
const TAP_SLOP = 8
const FLAG_W = 22
const FLAG_H = 16.5

function fitScale(size: Size): number {
  return Math.min(size.w / MAP_W, size.h / MAP_H)
}

function clampView(v: View, size: Size): View {
  const min = fitScale(size)
  const scale = Math.min(Math.max(v.scale, min), min * MAX_ZOOM)
  const clampAxis = (pos: number, content: number, viewport: number) =>
    content <= viewport ? (viewport - content) / 2 : Math.min(0, Math.max(viewport - content, pos))
  return { scale, x: clampAxis(v.x, MAP_W * scale, size.w), y: clampAxis(v.y, MAP_H * scale, size.h) }
}

function viewForBounds(bounds: Bounds, size: Size): View {
  const [[x0, y0], [x1, y1]] = bounds
  const pad = 24
  const min = fitScale(size)
  const scale = Math.min(
    min * 24,
    Math.max(min, Math.min((size.w - pad * 2) / Math.max(1, x1 - x0), (size.h - pad * 2) / Math.max(1, y1 - y0))),
  )
  const cx = (x0 + x1) / 2
  const cy = (y0 + y1) / 2
  return clampView({ scale, x: size.w / 2 - cx * scale, y: size.h / 2 - cy * scale }, size)
}

const CountriesLayer = memo(function CountriesLayer({
  fillFor,
  selected,
}: {
  readonly fillFor: (shape: MapShape) => string
  readonly selected: string | null
}) {
  return (
    <g className="stroke-white dark:stroke-slate-950" strokeWidth={0.6} strokeLinejoin="round">
      {SHAPES.map((s) => {
        const isSelected = s.code !== null && s.code === selected
        return (
        <path
          key={s.key}
          d={s.d}
          data-code={s.code ?? undefined}
          vectorEffect="non-scaling-stroke"
          className={`transition-[fill] duration-300 ${fillFor(s)} ${isSelected ? 'stroke-slate-900 dark:stroke-white' : ''}`}
          strokeWidth={isSelected ? 1.6 : undefined}
        />
        )
      })}
    </g>
  )
})

const OverlayLayer = memo(function OverlayLayer({
  scale,
  showFlags,
  selected,
  markerFillFor,
}: {
  readonly scale: number
  readonly showFlags: boolean
  readonly selected: string | null
  readonly markerFillFor: (code: string) => string
}) {
  const px = 1 / scale
  const flags = showFlags
    ? SHAPES.filter((s) => s.code !== null && s.code !== selected && s.extent * scale >= 44)
    : []
  const selectedCenter = selected ? countryCenter(selected) : null
  return (
    <>
      {MARKERS.filter((m) => m.extent * scale < 10 || m.code === selected).map((m) => (
        <circle
          key={m.code}
          data-code={m.code}
          cx={m.point[0]}
          cy={m.point[1]}
          // A generous invisible hit area keeps tiny islands tappable.
          r={9 * px}
          className="fill-transparent"
        />
      ))}
      {MARKERS.filter((m) => m.extent * scale < 10 || m.code === selected).map((m) => (
        <circle
          key={`dot-${m.code}`}
          cx={m.point[0]}
          cy={m.point[1]}
          r={(m.code === selected ? 5 : 3.2) * px}
          strokeWidth={1.2 * px}
          className={`pointer-events-none stroke-white dark:stroke-slate-950 ${markerFillFor(m.code)}`}
        />
      ))}
      {flags.map((s) => (
        <image
          key={`flag-${s.key}`}
          href={flagUrl(s.code ?? '')}
          x={s.centroid[0] - (FLAG_W / 2) * px}
          y={s.centroid[1] - (FLAG_H / 2) * px}
          width={FLAG_W * px}
          height={FLAG_H * px}
          preserveAspectRatio="none"
          className="pointer-events-none opacity-90"
        />
      ))}
      {selected && selectedCenter && (
        <g className="pointer-events-none" transform={`translate(${selectedCenter[0]} ${selectedCenter[1]}) scale(${px})`}>
          <rect x={-21} y={-46} width={42} height={31.5} rx={3} className="fill-white stroke-slate-900 dark:stroke-white" strokeWidth={1.5} />
          <image href={flagUrl(selected)} x={-19} y={-44} width={38} height={27.5} preserveAspectRatio="none" />
          <path d="M-6 -14.5 L0 -6 L6 -14.5 Z" className="fill-slate-900 dark:fill-white" />
        </g>
      )}
    </>
  )
})

export function WorldMap({ fillFor, markerFillFor, showFlags, selected, focus, onTap, className = '' }: WorldMapProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState<Size | null>(null)
  const [view, setView] = useState<View>({ scale: 1, x: 0, y: 0 })
  const viewRef = useRef(view)
  viewRef.current = view
  const sizeRef = useRef(size)
  sizeRef.current = size
  const anim = useRef<number | null>(null)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<{ view: View; pts: { x: number; y: number }[]; moved: boolean; maxPointers: number } | null>(null)

  const stopAnim = () => {
    if (anim.current !== null) cancelAnimationFrame(anim.current)
    anim.current = null
  }

  const flyTo = useCallback((target: View) => {
    stopAnim()
    const from = viewRef.current
    const start = performance.now()
    const duration = 450
    const s = sizeRef.current
    if (!s) return
    // Interpolate the world point at the centre of the screen, and the zoom in log space.
    const c0 = { x: (s.w / 2 - from.x) / from.scale, y: (s.h / 2 - from.y) / from.scale }
    const c1 = { x: (s.w / 2 - target.x) / target.scale, y: (s.h / 2 - target.y) / target.scale }
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const e = 1 - Math.pow(1 - t, 3)
      const scale = Math.exp(Math.log(from.scale) + (Math.log(target.scale) - Math.log(from.scale)) * e)
      const cx = c0.x + (c1.x - c0.x) * e
      const cy = c0.y + (c1.y - c0.y) * e
      setView({ scale, x: s.w / 2 - cx * scale, y: s.h / 2 - cy * scale })
      anim.current = t < 1 ? requestAnimationFrame(step) : null
    }
    anim.current = requestAnimationFrame(step)
  }, [])

  // Track the container size; the SVG viewBox matches it 1:1 so screen and SVG pixels agree.
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) return
      const next = { w: Math.round(r.width), h: Math.round(r.height) }
      const prev = sizeRef.current
      if (prev && prev.w === next.w && prev.h === next.h) return
      sizeRef.current = next
      setSize(next)
      setView((v) => (prev ? clampView(v, next) : viewForBounds(WORLD_BOUNDS, next)))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const hasSize = size !== null
  // Only re-run when a new focus is requested, not on every resize.
  useEffect(() => {
    const s = sizeRef.current
    if (!focus || !s) return
    flyTo(viewForBounds(focus.bounds, s))
  }, [focus, hasSize, flyTo])

  useEffect(() => () => stopAnim(), [])

  const zoomAt = useCallback((factor: number, cx?: number, cy?: number) => {
    const s = sizeRef.current
    if (!s) return
    const v = viewRef.current
    const px = cx ?? s.w / 2
    const py = cy ?? s.h / 2
    const scale = v.scale * factor
    const wx = (px - v.x) / v.scale
    const wy = (py - v.y) / v.scale
    return clampView({ scale, x: px - wx * scale, y: py - wy * scale }, s)
  }, [])

  // Mouse wheel / trackpad zoom. Needs a non-passive listener to stop the page scrolling.
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      stopAnim()
      const r = svg.getBoundingClientRect()
      const next = zoomAt(Math.exp(-e.deltaY * 0.0025), e.clientX - r.left, e.clientY - r.top)
      if (next) setView(next)
    }
    svg.addEventListener('wheel', onWheel, { passive: false })
    return () => svg.removeEventListener('wheel', onWheel)
    // The SVG only exists once the container has been measured.
  }, [zoomAt, hasSize])

  const local = (e: ReactPointerEvent) => {
    const r = svgRef.current?.getBoundingClientRect()
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) }
  }

  const restartGesture = (moved: boolean, maxPointers: number) => {
    gesture.current = { view: viewRef.current, pts: [...pointers.current.values()], moved, maxPointers }
  }

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    stopAnim()
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, local(e))
    const g = gesture.current
    restartGesture(g?.moved ?? false, Math.max(g?.maxPointers ?? 0, pointers.current.size))
  }

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, local(e))
    const g = gesture.current
    const s = sizeRef.current
    if (!g || !s) return
    const now = [...pointers.current.values()]
    const a0 = g.pts[0]
    const a1 = now[0]
    if (!a0 || !a1) return
    if (now.length >= 2 && g.pts.length >= 2) {
      const b0 = g.pts[1]
      const b1 = now[1]
      if (!b0 || !b1) return
      const d0 = Math.hypot(b0.x - a0.x, b0.y - a0.y) || 1
      const d1 = Math.hypot(b1.x - a1.x, b1.y - a1.y)
      const m0 = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 }
      const m1 = { x: (a1.x + b1.x) / 2, y: (a1.y + b1.y) / 2 }
      const scale = g.view.scale * (d1 / d0)
      const wx = (m0.x - g.view.x) / g.view.scale
      const wy = (m0.y - g.view.y) / g.view.scale
      g.moved = true
      setView(clampView({ scale, x: m1.x - wx * scale, y: m1.y - wy * scale }, s))
      return
    }
    const dx = a1.x - a0.x
    const dy = a1.y - a0.y
    if (!g.moved && Math.hypot(dx, dy) < TAP_SLOP) return
    g.moved = true
    setView(clampView({ scale: g.view.scale, x: g.view.x + dx, y: g.view.y + dy }, s))
  }

  const onPointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.delete(e.pointerId)
    const g = gesture.current
    if (pointers.current.size > 0) {
      // Lifting one finger of a pinch: carry on panning from here without a jump.
      restartGesture(true, g?.maxPointers ?? 2)
      return
    }
    gesture.current = null
    if (!g || g.moved || g.maxPointers > 1 || e.type === 'pointercancel') return
    const hit = document.elementFromPoint(e.clientX, e.clientY)
    const code = hit instanceof Element ? (hit.closest('[data-code]')?.getAttribute('data-code') ?? null) : null
    onTap(code)
  }

  const button =
    'flex h-9 w-9 items-center justify-center rounded-xl bg-white/90 text-lg font-bold text-slate-700 shadow ring-1 ring-slate-200 active:scale-95 dark:bg-slate-900/90 dark:text-slate-200 dark:ring-slate-700'

  return (
    <div ref={wrapRef} className={`relative overflow-hidden rounded-2xl bg-sky-100 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800 ${className}`}>
      {size && (
        <svg
          ref={svgRef}
          width={size.w}
          height={size.h}
          viewBox={`0 0 ${size.w} ${size.h}`}
          className="block touch-none select-none"
          role="img"
          aria-label="World map. Drag to move, pinch or use the buttons to zoom, tap a country to select it."
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <g transform={`translate(${view.x} ${view.y}) scale(${view.scale})`}>
            <CountriesLayer fillFor={fillFor} selected={selected} />
            <OverlayLayer scale={view.scale} showFlags={showFlags} selected={selected} markerFillFor={markerFillFor} />
          </g>
        </svg>
      )}
      <div className="absolute top-2 right-2 flex flex-col gap-1.5">
        <button type="button" aria-label="Zoom in" className={button} onClick={() => { const v = zoomAt(1.8); if (v) flyTo(v) }}>
          +
        </button>
        <button type="button" aria-label="Zoom out" className={button} onClick={() => { const v = zoomAt(1 / 1.8); if (v) flyTo(v) }}>
          −
        </button>
        <button
          type="button"
          aria-label="Show whole world"
          className={`${button} text-base`}
          onClick={() => size && flyTo(viewForBounds(WORLD_BOUNDS, size))}
        >
          🌐
        </button>
      </div>
      {selected && !SHAPE_BY_CODE.has(selected) && !countryCenter(selected) && (
        <div className="absolute inset-x-0 bottom-2 text-center text-xs text-slate-500">Not shown on this map</div>
      )}
    </div>
  )
}
