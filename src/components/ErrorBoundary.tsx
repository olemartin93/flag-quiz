import { Component, type ErrorInfo, type ReactNode } from 'react'

interface State {
  readonly error: Error | null
}

/** Shows a way out instead of a blank page if a screen crashes. */
export class ErrorBoundary extends Component<{ readonly children: ReactNode }, State> {
  override state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Flag Quiz crashed', error, info.componentStack)
  }

  override render(): ReactNode {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="text-5xl">🏳️</div>
        <h1 className="text-xl font-black">Something went wrong</h1>
        <p className="max-w-xs text-sm text-slate-500 dark:text-slate-400">Your progress is saved. Reloading usually fixes it.</p>
        <p className="max-w-xs font-mono text-[11px] break-words text-slate-400">{this.state.error.message}</p>
        <button type="button" onClick={() => window.location.reload()} className="rounded-xl bg-indigo-600 px-6 py-3 font-bold text-white">
          Reload
        </button>
      </div>
    )
  }
}
