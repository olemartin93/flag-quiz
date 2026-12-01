import { useMemo, useState } from 'react'
import { Flag } from '../components/Flag'
import { HistoricalFlag } from '../components/HistoricalFlag'
import { Card, Modal } from '../components/ui'
import { COUNTRY_BY_CODE } from '../data/countries'
import { ERAS, HISTORICAL_FLAGS, eraOf, type Era, type HistoricalFlag as HistoricalFlagData } from '../data/historical'
import { play } from '../lib/feedback'
import { shuffle } from '../lib/random'
import { setState, useAppState } from '../lib/store'

const TIMELINE_START = 1500
const TIMELINE_END = new Date().getFullYear()

function years(f: HistoricalFlagData): string {
  return `${f.from}–${f.to}`
}

function Timeline({ flag }: { readonly flag: HistoricalFlagData }) {
  const span = TIMELINE_END - TIMELINE_START
  const left = ((flag.from - TIMELINE_START) / span) * 100
  const width = Math.max(1.5, ((flag.to - flag.from) / span) * 100)
  return (
    <div>
      <div className="relative h-2 rounded-full bg-slate-200 dark:bg-slate-800">
        <div className="absolute inset-y-0 rounded-full bg-gradient-to-r from-amber-500 to-orange-600" style={{ left: `${left}%`, width: `${width}%` }} />
      </div>
      <div className="relative mt-1 h-3 text-[10px] text-slate-400 tabular-nums">
        {[TIMELINE_START, 1600, 1700, 1800, 1900, 2000].map((y) => (
          <span key={y} className="absolute -translate-x-1/2 first:translate-x-0" style={{ left: `${((y - TIMELINE_START) / span) * 100}%` }}>
            {y}
          </span>
        ))}
      </div>
    </div>
  )
}

function Successors({ codes, max = 4 }: { readonly codes: readonly string[]; readonly max?: number }) {
  return (
    <div className="flex items-center gap-1">
      {codes.slice(0, max).map((code) => (
        <div key={code} className="w-6">
          <Flag code={code} alt={COUNTRY_BY_CODE.get(code)?.name ?? code} className="rounded-sm shadow-none" lazy />
        </div>
      ))}
      {codes.length > max && <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">+{codes.length - max}</span>}
    </div>
  )
}

interface QuizRound {
  readonly flag: HistoricalFlagData
  readonly options: readonly HistoricalFlagData[]
  readonly picked: string | null
}

function makeRound(previous: string | null): QuizRound {
  const candidates = HISTORICAL_FLAGS.filter((f) => f.id !== previous)
  const flag = shuffle(candidates)[0] ?? HISTORICAL_FLAGS[0]
  if (!flag) throw new Error('No historical flags')
  // Prefer wrong answers from the same era or continent so it isn't too easy.
  const near = shuffle(HISTORICAL_FLAGS.filter((f) => f.id !== flag.id && (eraOf(f) === eraOf(flag) || f.continent === flag.continent)))
  const rest = shuffle(HISTORICAL_FLAGS.filter((f) => f.id !== flag.id && !near.includes(f)))
  const wrong = [...near.slice(0, 2), ...rest].slice(0, 3)
  return { flag, options: shuffle([flag, ...wrong]), picked: null }
}

function HistoryQuiz() {
  const best = useAppState((s) => s.historyQuizBest)
  const [round, setRound] = useState<QuizRound>(() => makeRound(null))
  const [streak, setStreak] = useState(0)
  const [score, setScore] = useState({ correct: 0, total: 0 })

  const pick = (f: HistoricalFlagData) => {
    if (round.picked) return
    const correct = f.id === round.flag.id
    play(correct ? 'correct' : 'wrong')
    setRound({ ...round, picked: f.id })
    setScore((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }))
    const next = correct ? streak + 1 : 0
    setStreak(next)
    if (next > best) setState((s) => ({ ...s, historyQuizBest: next }))
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm font-semibold text-slate-500 tabular-nums dark:text-slate-400">
        <span>
          {score.correct}/{score.total} correct
        </span>
        <span>
          🔥 {streak} · 🏆 best {best}
        </span>
      </div>
      <Card>
        <div className="mx-auto max-w-xs">
          <HistoricalFlag id={round.flag.id} title="Which historical flag is this?" />
        </div>
        <p className="mt-2 text-center text-sm font-semibold text-slate-500 dark:text-slate-400">Whose flag was this?</p>
      </Card>
      <div className="grid gap-2.5">
        {round.options.map((o) => {
          const isAnswer = o.id === round.flag.id
          const state = !round.picked ? 'idle' : isAnswer ? 'correct' : o.id === round.picked ? 'wrong' : 'dim'
          return (
            <button
              type="button"
              key={o.id}
              disabled={round.picked !== null}
              onClick={() => pick(o)}
              className={`flex min-h-14 items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left font-semibold ring-2 transition ${
                state === 'idle'
                  ? 'bg-white ring-slate-200 active:scale-[0.97] dark:bg-slate-900 dark:ring-slate-700'
                  : state === 'correct'
                    ? 'animate-pop bg-emerald-500 text-white ring-emerald-500'
                    : state === 'wrong'
                      ? 'animate-shake bg-rose-500 text-white ring-rose-500'
                      : 'bg-white opacity-50 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700'
              }`}
            >
              <span>{o.name}</span>
              {round.picked && <span className="text-xs font-bold opacity-80 tabular-nums">{years(o)}</span>}
            </button>
          )
        })}
      </div>
      {round.picked && (
        <Card className="animate-slide-up space-y-3">
          <p className="text-sm leading-relaxed">{round.flag.story}</p>
          <button
            type="button"
            onClick={() => setRound(makeRound(round.flag.id))}
            className="w-full rounded-xl bg-indigo-600 py-3 font-bold text-white active:scale-95"
          >
            Next flag
          </button>
        </Card>
      )}
    </div>
  )
}

export function History({ onShowOnMap }: { readonly onShowOnMap: (title: string, codes: readonly string[]) => void }) {
  const [view, setView] = useState<'timeline' | 'quiz'>('timeline')
  const [era, setEra] = useState<Era | 'all'>('all')
  const [selected, setSelected] = useState<HistoricalFlagData | null>(null)

  const list = useMemo(
    () => [...HISTORICAL_FLAGS.filter((f) => era === 'all' || eraOf(f) === era)].sort((a, b) => a.from - b.from || a.to - b.to),
    [era],
  )

  const segment = (on: boolean) =>
    `rounded-xl px-3 py-1.5 text-sm font-bold transition ${on ? 'bg-white shadow dark:bg-slate-950' : 'text-slate-600 dark:text-slate-400'}`

  return (
    <div className="space-y-3 pt-2">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-black">History</h1>
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-200 p-1 dark:bg-slate-800">
          <button type="button" className={segment(view === 'timeline')} onClick={() => setView('timeline')}>
            📜 Browse
          </button>
          <button type="button" className={segment(view === 'quiz')} onClick={() => setView('quiz')}>
            ❓ Quiz
          </button>
        </div>
      </div>

      {view === 'quiz' ? (
        <HistoryQuiz />
      ) : (
        <>
          <p className="px-1 text-sm text-slate-500 dark:text-slate-400">
            {HISTORICAL_FLAGS.length} flags of countries, empires and unions that no longer exist, or that changed their flag.
          </p>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {(['all', ...ERAS.map((e) => e.id)] as const).map((id) => (
              <button
                type="button"
                key={id}
                onClick={() => setEra(id)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${
                  era === id
                    ? 'bg-indigo-600 text-white ring-indigo-600'
                    : 'bg-white text-slate-700 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700'
                }`}
              >
                {id === 'all' ? 'All eras' : (ERAS.find((e) => e.id === id)?.label ?? id)}
              </button>
            ))}
          </div>

          <div className="grid gap-2.5">
            {list.map((f) => (
              <button
                type="button"
                key={f.id}
                onClick={() => setSelected(f)}
                className="flex items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-sm ring-1 ring-slate-200 transition active:scale-[0.98] dark:bg-slate-900 dark:ring-slate-800"
              >
                <div className="w-20 shrink-0">
                  <HistoricalFlag id={f.id} title={f.name} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">{f.name}</div>
                  <div className="text-xs font-semibold text-amber-700 tabular-nums dark:text-amber-400">{years(f)}</div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>Today:</span>
                    <Successors codes={f.successors} />
                  </div>
                </div>
                <span className="text-slate-400">›</span>
              </button>
            ))}
          </div>
        </>
      )}

      {selected && (
        <Modal onClose={() => setSelected(null)}>
          <div className="max-h-[80dvh] overflow-y-auto">
            <HistoricalFlag id={selected.id} title={selected.name} />
            <h2 className="mt-3 text-2xl font-black">{selected.name}</h2>
            <div className="text-sm font-bold text-amber-700 tabular-nums dark:text-amber-400">
              {years(selected)} · {selected.to - selected.from} years
            </div>
            <div className="mt-3">
              <Timeline flag={selected} />
            </div>
            <p className="mt-3 text-sm leading-relaxed">{selected.story}</p>
            <div className="mt-4 text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">The land today</div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {selected.successors.map((code) => {
                const c = COUNTRY_BY_CODE.get(code)
                return (
                  <div key={code} className="min-w-0">
                    <Flag code={code} alt={c?.name ?? code} lazy />
                    <div className="mt-0.5 truncate text-[11px] font-semibold">{c?.name ?? code}</div>
                  </div>
                )
              })}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onShowOnMap(`${selected.name} (${years(selected)})`, selected.successors)
                  setSelected(null)
                }}
                className="rounded-xl bg-amber-500 py-3 font-bold text-white active:scale-95"
              >
                📍 Show on map
              </button>
              <button type="button" onClick={() => setSelected(null)} className="rounded-xl bg-slate-200 py-3 font-bold dark:bg-slate-800">
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
