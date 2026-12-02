import { Suspense, lazy, useEffect, useState } from 'react'
import { ErrorBoundary } from './components/ErrorBoundary'
import { UpdatePrompt } from './components/PwaPrompts'
import { useAppState } from './lib/store'
import type { QuizResult, QuizSetup } from './lib/useQuiz'
import { Awards } from './screens/Awards'
import { History } from './screens/History'
import { Home } from './screens/Home'
import { Learn } from './screens/Learn'
import { Quiz } from './screens/Quiz'
import { Results } from './screens/Results'
import { Settings } from './screens/Settings'
import { Stats } from './screens/Stats'
import type { MapHighlight } from './screens/MapScreen'

// The map and its geography data are big, so they load only when the Map tab is opened.
const MapScreen = lazy(() => import('./screens/MapScreen').then((m) => ({ default: m.MapScreen })))

type Tab = 'play' | 'learn' | 'map' | 'history' | 'stats' | 'settings'

type Screen =
  | { readonly name: 'tab'; readonly tab: Tab }
  | { readonly name: 'quiz'; readonly setup: QuizSetup; readonly run: number }
  | { readonly name: 'results'; readonly setup: QuizSetup; readonly result: QuizResult }

const TABS: readonly { id: Tab; label: string; icon: string }[] = [
  { id: 'play', label: 'Play', icon: '🎮' },
  { id: 'learn', label: 'Atlas', icon: '📖' },
  { id: 'map', label: 'Map', icon: '🗺️' },
  { id: 'history', label: 'History', icon: '📜' },
  { id: 'stats', label: 'Stats', icon: '📊' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
]

function useTheme() {
  const theme = useAppState((s) => s.settings.theme)
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches)
      document.documentElement.classList.toggle('dark', dark)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#020617' : '#4f46e5')
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])
}

function StatsAndAwards() {
  const [view, setView] = useState<'stats' | 'awards'>('stats')
  const segment = (on: boolean) =>
    `rounded-xl py-2 text-sm font-bold transition ${on ? 'bg-white shadow dark:bg-slate-950' : 'text-slate-600 dark:text-slate-400'}`
  return (
    <div className="pt-2">
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-200 p-1 dark:bg-slate-800">
        <button type="button" className={segment(view === 'stats')} onClick={() => setView('stats')}>
          📊 Stats
        </button>
        <button type="button" className={segment(view === 'awards')} onClick={() => setView('awards')}>
          🏅 Awards
        </button>
      </div>
      {view === 'stats' ? <Stats /> : <Awards />}
    </div>
  )
}

function Loading() {
  return <div className="flex h-[60dvh] items-center justify-center text-slate-400">Loading map…</div>
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  )
}

function AppShell() {
  useTheme()
  const [screen, setScreen] = useState<Screen>({ name: 'tab', tab: 'play' })
  const [highlight, setHighlight] = useState<MapHighlight | null>(null)

  const showOnMap = (title: string, codes: readonly string[]) => {
    setHighlight({ title, codes, key: Date.now() })
    setScreen({ name: 'tab', tab: 'map' })
  }

  // Braces matter: newer Chrome (Android first) returns a Promise from scrollTo, and
  // React would then try to call that Promise as the effect's cleanup and crash.
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [screen.name, screen.name === 'tab' ? screen.tab : null])

  const start = (setup: QuizSetup) => setScreen({ name: 'quiz', setup, run: Date.now() })
  const home = () => setScreen({ name: 'tab', tab: 'play' })

  return (
    <div className="mx-auto min-h-dvh max-w-md px-4">
      <UpdatePrompt />
      {screen.name === 'quiz' ? (
        <Quiz
          key={screen.run}
          setup={screen.setup}
          onFinish={(result) => (result.summary.total === 0 ? home() : setScreen({ name: 'results', setup: screen.setup, result }))}
        />
      ) : screen.name === 'results' ? (
        <Results
          result={screen.result}
          onHome={home}
          onPlayAgain={screen.setup.mode === 'daily' || screen.setup.mode === 'review' ? null : () => start(screen.setup)}
        />
      ) : (
        <>
          <main className="pt-[max(0.75rem,env(safe-area-inset-top))] pb-28">
            {screen.tab === 'play' && <Home onStart={start} />}
            {screen.tab === 'learn' && <Learn onShowOnMap={(c) => showOnMap(c.name, [c.code])} />}
            {screen.tab === 'map' && (
              <Suspense fallback={<Loading />}>
                <MapScreen key={highlight?.key ?? 0} highlight={highlight} onClearHighlight={() => setHighlight(null)} />
              </Suspense>
            )}
            {screen.tab === 'history' && <History onShowOnMap={showOnMap} />}
            {screen.tab === 'stats' && <StatsAndAwards />}
            {screen.tab === 'settings' && <Settings />}
          </main>
          <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
            <div className="mx-auto grid max-w-md grid-cols-6">
              {TABS.map((t) => {
                const active = screen.tab === t.id
                return (
                  <button
                    type="button"
                    key={t.id}
                    onClick={() => {
                      // Leaving the map clears a highlight from History, so the map opens plain next time.
                      if (t.id !== 'map') setHighlight(null)
                      setScreen({ name: 'tab', tab: t.id })
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`flex flex-col items-center gap-0.5 py-2 text-[10.5px] font-semibold ${
                      active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <span className={`text-xl transition-transform ${active ? 'scale-110' : 'grayscale-[60%]'}`}>{t.icon}</span>
                    {t.label}
                  </button>
                )
              })}
            </div>
          </nav>
        </>
      )}
    </div>
  )
}

