import { useCallback, useMemo, useState } from 'react'
import { Flag } from '../components/Flag'
import { Card } from '../components/ui'
import { WorldMap, type MapFocus } from '../components/WorldMap'
import { CONTINENTS, COUNTRIES, COUNTRY_BY_CODE, type Continent, type Country } from '../data/countries'
import { play } from '../lib/feedback'
import { MASTERY_LABEL, mastery, type Mastery } from '../lib/mastery'
import { normalize } from '../lib/match'
import { shuffle } from '../lib/random'
import { useAppState } from '../lib/store'
import {
  CONTINENT_FILL,
  CONTINENT_SWATCH,
  HOME_BOUNDS,
  REGION_BOUNDS,
  WORLD_BOUNDS,
  countryBounds,
  unionBounds,
  type Bounds,
  type MapShape,
} from '../lib/worldMap'

/** Countries to highlight when arriving from somewhere else (e.g. a historical flag). */
export interface MapHighlight {
  readonly title: string
  readonly codes: readonly string[]
  readonly key: number
}

type Mode = 'explore' | 'find'
type ColorBy = 'continent' | 'mastery'

const MASTERY_FILL: Record<Mastery, string> = {
  new: 'fill-slate-300 dark:fill-slate-600',
  learning: 'fill-rose-400 dark:fill-rose-600',
  known: 'fill-amber-300 dark:fill-amber-600',
  mastered: 'fill-emerald-400 dark:fill-emerald-600',
}
const MASTERY_SWATCH: Record<Mastery, string> = {
  new: 'bg-slate-300 dark:bg-slate-600',
  learning: 'bg-rose-400 dark:bg-rose-600',
  known: 'bg-amber-300 dark:bg-amber-600',
  mastered: 'bg-emerald-400 dark:bg-emerald-600',
}
const OTHER_FILL = 'fill-slate-200 dark:fill-slate-800'
const DIM_FILL = 'fill-slate-300/70 dark:fill-slate-700/70'
const SELECTED_FILL = 'fill-indigo-500 dark:fill-indigo-400'
const HIGHLIGHT_FILL = 'fill-amber-400 dark:fill-amber-500'
const CORRECT_FILL = 'fill-emerald-500'
const WRONG_FILL = 'fill-rose-500'

function boundsOf(codes: readonly string[]): Bounds | null {
  return unionBounds(codes.map(countryBounds).filter((b): b is Bounds => b !== null))
}

interface FindRound {
  readonly target: Country
  readonly picked: string | null
  readonly revealed: boolean
}

function chip(on: boolean) {
  return `shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition active:scale-95 ${
    on
      ? 'bg-indigo-600 text-white ring-indigo-600'
      : 'bg-white text-slate-700 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700'
  }`
}

function segment(on: boolean) {
  return `rounded-xl px-3 py-1.5 text-sm font-bold transition ${on ? 'bg-white shadow dark:bg-slate-950' : 'text-slate-600 dark:text-slate-400'}`
}

export function MapScreen({ highlight, onClearHighlight }: { readonly highlight: MapHighlight | null; readonly onClearHighlight: () => void }) {
  const flagStats = useAppState((s) => s.flagStats)
  const [mode, setMode] = useState<Mode>('explore')
  const [colorBy, setColorBy] = useState<ColorBy>('continent')
  const [showFlags, setShowFlags] = useState(true)
  const [region, setRegion] = useState<Continent | 'all'>('all')
  // A single country (from the Atlas) is simply selected; several (from History) are highlighted.
  const single = highlight && highlight.codes.length === 1 ? (highlight.codes[0] ?? null) : null
  const group = highlight && highlight.codes.length > 1 ? highlight : null
  const [selected, setSelected] = useState<string | null>(single)
  const [query, setQuery] = useState('')
  const [focus, setFocus] = useState<MapFocus | null>(() => {
    const b = highlight ? boundsOf(highlight.codes) : null
    return { bounds: b ?? HOME_BOUNDS, nonce: highlight?.key ?? 0 }
  })

  // Find-it practice
  const [round, setRound] = useState<FindRound | null>(null)
  const [score, setScore] = useState({ correct: 0, total: 0, streak: 0 })

  const highlightSet = useMemo(() => new Set(group?.codes ?? []), [group])

  const focusOn = (bounds: Bounds | null) => {
    if (bounds) setFocus({ bounds, nonce: Date.now() })
  }

  const select = (code: string | null) => {
    setSelected(code)
    if (code) focusOn(countryBounds(code))
  }

  const pool = useMemo(() => COUNTRIES.filter((c) => region === 'all' || c.continent === region), [region])

  const nextRound = (from: readonly Country[] = pool) => {
    const options = from.filter((c) => c.code !== round?.target.code)
    const target = shuffle(options.length > 0 ? options : from)[0]
    if (!target) return
    setRound({ target, picked: null, revealed: false })
    setSelected(null)
    focusOn(region === 'all' ? WORLD_BOUNDS : REGION_BOUNDS[region])
  }

  const startFind = () => {
    setMode('find')
    setScore({ correct: 0, total: 0, streak: 0 })
    nextRound()
  }

  const onTap = (code: string | null) => {
    if (mode === 'explore') {
      setSelected(code)
      return
    }
    if (!round || round.picked || !code) return
    const correct = code === round.target.code
    play(correct ? 'correct' : 'wrong')
    setRound({ ...round, picked: code, revealed: true })
    setScore((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1, streak: correct ? s.streak + 1 : 0 }))
    if (!correct) focusOn(boundsOf([round.target.code, code]))
  }

  const markerFillFor = useCallback(
    (code: string): string => {
      const continent = COUNTRY_BY_CODE.get(code)?.continent
      if (mode === 'find') {
        if (round?.picked && code === round.target.code) return CORRECT_FILL
        if (round?.picked && code === round.picked) return WRONG_FILL
        if (!continent) return OTHER_FILL
        if (region !== 'all' && continent !== region) return DIM_FILL
        return CONTINENT_FILL[continent]
      }
      if (code === selected) return SELECTED_FILL
      if (highlightSet.size > 0) return highlightSet.has(code) ? HIGHLIGHT_FILL : DIM_FILL
      if (!continent) return OTHER_FILL
      if (colorBy === 'mastery') return MASTERY_FILL[mastery(flagStats[code])]
      return CONTINENT_FILL[continent]
    },
    [mode, round, region, selected, highlightSet, colorBy, flagStats],
  )

  const fillFor = useCallback(
    (shape: MapShape): string => (shape.code ? markerFillFor(shape.code) : highlightSet.size > 0 && mode === 'explore' ? DIM_FILL : OTHER_FILL),
    [markerFillFor, highlightSet, mode],
  )

  const results = useMemo(() => {
    const q = normalize(query)
    if (!q) return []
    return COUNTRIES.filter(
      (c) => normalize(c.name).includes(q) || normalize(c.capital).includes(q) || (c.aliases ?? []).some((a) => normalize(a).includes(q)),
    ).slice(0, 6)
  }, [query])

  const selectedCountry = selected ? (COUNTRY_BY_CODE.get(selected) ?? null) : null
  const stat = selected ? flagStats[selected] : undefined

  return (
    <div className="space-y-3 pt-2">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-black">World map</h1>
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-200 p-1 dark:bg-slate-800">
          <button type="button" className={segment(mode === 'explore')} onClick={() => { setMode('explore'); setRound(null) }}>
            🧭 Explore
          </button>
          <button type="button" className={segment(mode === 'find')} onClick={startFind}>
            🎯 Find it
          </button>
        </div>
      </div>

      {mode === 'explore' && (
        <div className="relative">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a country or capital…"
            className="w-full rounded-2xl bg-white px-4 py-3 ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-slate-900 dark:ring-slate-800"
          />
          {results.length > 0 && (
            <div className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
              {results.map((c) => (
                <button
                  type="button"
                  key={c.code}
                  onClick={() => {
                    setQuery('')
                    select(c.code)
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <span className="w-8 shrink-0">
                    <Flag code={c.code} alt="" className="rounded shadow-none" />
                  </span>
                  <span className="flex-1 font-semibold">{c.name}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{c.capital}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {(['all', ...CONTINENTS] as const).map((c) => (
          <button
            type="button"
            key={c}
            onClick={() => {
              setRegion(c)
              focusOn(c === 'all' ? WORLD_BOUNDS : REGION_BOUNDS[c])
              if (mode === 'find') {
                setScore({ correct: 0, total: 0, streak: 0 })
                nextRound(COUNTRIES.filter((x) => c === 'all' || x.continent === c))
              }
            }}
            className={chip(region === c)}
          >
            {c === 'all' ? '🌐 World' : c}
          </button>
        ))}
      </div>

      {group && mode === 'explore' && (
        <div className="flex items-center gap-2 rounded-2xl bg-amber-100 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          <span className="flex-1">
            📜 <b>{group.title}</b> · today {group.codes.length} countries
          </span>
          <button type="button" onClick={onClearHighlight} className="rounded-lg bg-white/70 px-2 py-1 text-xs font-bold dark:bg-black/30">
            Clear
          </button>
        </div>
      )}

      {mode === 'find' && round && (
        <Card className="flex items-center gap-3">
          <div className="w-24 shrink-0">
            <Flag code={round.target.code} alt="Which country has this flag?" />
          </div>
          <div className="min-w-0 flex-1">
            {round.picked ? (
              round.picked === round.target.code ? (
                <div className="font-extrabold text-emerald-600 dark:text-emerald-400">✓ {round.target.name}!</div>
              ) : (
                <div className="text-sm">
                  <span className="font-extrabold text-rose-600 dark:text-rose-400">✗ {COUNTRY_BY_CODE.get(round.picked)?.name ?? 'Wrong'}</span>
                  <br />
                  It was <b className="text-emerald-600 dark:text-emerald-400">{round.target.name}</b>
                </div>
              )
            ) : (
              <>
                <div className="font-extrabold">Where is this flag from?</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {round.revealed ? round.target.name : 'Tap the country on the map'}
                </div>
              </>
            )}
            <div className="mt-1 text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
              {score.correct}/{score.total} · 🔥 {score.streak}
            </div>
          </div>
          {round.picked ? (
            <button type="button" onClick={() => nextRound()} className="rounded-xl bg-indigo-600 px-4 py-2 font-bold text-white active:scale-95">
              Next
            </button>
          ) : (
            !round.revealed && (
              <button
                type="button"
                onClick={() => setRound({ ...round, revealed: true })}
                className="rounded-xl bg-slate-200 px-3 py-2 text-sm font-bold dark:bg-slate-800"
              >
                💡 Name
              </button>
            )
          )}
        </Card>
      )}

      <div className="relative">
        <WorldMap
          className="aspect-[4/3] max-h-[58dvh] min-h-72 w-full"
          fillFor={fillFor}
          markerFillFor={markerFillFor}
          showFlags={showFlags && !(mode === 'find' && round !== null && !round.picked)}
          selected={mode === 'explore' ? selected : round?.picked ? round.target.code : null}
          focus={focus}
          onTap={onTap}
        />
        {mode === 'explore' && selectedCountry && (
          <div
            key={selectedCountry.code}
            className="absolute inset-x-2 bottom-2 flex animate-slide-up items-center gap-3 rounded-2xl bg-white/95 p-3 shadow-xl ring-1 ring-slate-200 backdrop-blur dark:bg-slate-900/95 dark:ring-slate-700"
          >
            <div className="w-20 shrink-0">
              <Flag code={selectedCountry.code} alt={selectedCountry.name} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-lg leading-tight font-black">{selectedCountry.name}</div>
              <div className="truncate text-sm text-slate-600 dark:text-slate-300">🏛️ {selectedCountry.capital}</div>
              <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                {selectedCountry.continent} · {stat ? `${stat.correct}/${stat.seen} ${MASTERY_LABEL[mastery(stat)].toLowerCase()}` : 'not seen yet'}
              </div>
            </div>
            <button type="button" aria-label="Close" onClick={() => setSelected(null)} className="self-start px-1 text-slate-400">
              ✕
            </button>
          </div>
        )}
      </div>

      {mode === 'explore' && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-200 p-1 dark:bg-slate-800">
            <button type="button" className={segment(colorBy === 'continent')} onClick={() => setColorBy('continent')}>
              Continents
            </button>
            <button type="button" className={segment(colorBy === 'mastery')} onClick={() => setColorBy('mastery')}>
              My progress
            </button>
          </div>
          <button type="button" onClick={() => setShowFlags((v) => !v)} aria-pressed={showFlags} className={chip(showFlags)}>
            🚩 Flags on map
          </button>
        </div>
      )}

      {mode === 'explore' && (
        <div className="flex flex-wrap gap-x-3 gap-y-1 px-1 text-[11px] text-slate-500 dark:text-slate-400">
          {colorBy === 'continent'
            ? CONTINENTS.map((c) => (
                <span key={c} className="flex items-center gap-1">
                  <span className={`h-2.5 w-2.5 rounded-sm ${CONTINENT_SWATCH[c]}`} /> {c}
                </span>
              ))
            : (Object.keys(MASTERY_SWATCH) as Mastery[]).map((m) => (
                <span key={m} className="flex items-center gap-1">
                  <span className={`h-2.5 w-2.5 rounded-sm ${MASTERY_SWATCH[m]}`} /> {MASTERY_LABEL[m]}
                </span>
              ))}
        </div>
      )}

      {mode === 'explore' && !selectedCountry && (
        <p className="px-1 text-center text-xs text-slate-500 dark:text-slate-400">
          Drag to move, pinch to zoom, tap a country to see its flag. Small countries and islands are shown as dots.
        </p>
      )}
    </div>
  )
}
