import type { FlagStat } from './store'

export type Mastery = 'new' | 'learning' | 'known' | 'mastered'

export function mastery(stat: FlagStat | undefined): Mastery {
  if (!stat || stat.seen === 0) return 'new'
  const ratio = stat.correct / stat.seen
  if (stat.correct >= 3 && ratio >= 0.8) return 'mastered'
  if (stat.correct >= 1 && ratio >= 0.5) return 'known'
  return 'learning'
}

export const MASTERY_DOT: Record<Mastery, string> = {
  new: 'bg-slate-300 dark:bg-slate-600',
  learning: 'bg-rose-500',
  known: 'bg-amber-400',
  mastered: 'bg-emerald-500',
}

export const MASTERY_LABEL: Record<Mastery, string> = { new: 'Not seen', learning: 'Learning', known: 'Known', mastered: 'Mastered' }
