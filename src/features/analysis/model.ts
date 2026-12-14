import type { Movie, WatchLog } from '../../types'
import { kaplanMeier, pointAt, type SurvivalCurve } from '../../lib/survival'

const runtimeBuckets = ['Under 100 min', '100–129 min', '130+ min']

function runtimeBucket(minutes: number) {
  if (minutes < 100) return runtimeBuckets[0]
  if (minutes < 130) return runtimeBuckets[1]
  return runtimeBuckets[2]
}

function fit(logs: WatchLog[]) {
  return kaplanMeier(logs.map(({ outcome, movie }) => outcome.kind === 'quit'
    ? { time: outcome.minute, event: true }
    : { time: movie.runtimeMinutes, event: false }))
}

export function analyze(logs: WatchLog[]) {
  const genres = new Map<string, WatchLog[]>()
  const runtimes = new Map(runtimeBuckets.map((name) => [name, [] as WatchLog[]]))
  for (const log of logs) {
    for (const name of new Set(log.movie.genres.map((genre) => genre.name))) {
      const group = genres.get(name) ?? []
      group.push(log)
      genres.set(name, group)
    }
    runtimes.get(runtimeBucket(log.movie.runtimeMinutes))!.push(log)
  }
  const toCurves = (groups: Map<string, WatchLog[]>) => [...groups]
    .filter(([, group]) => group.length)
    .map(([name, group]) => ({ name, curve: fit(group) }))
  return { overall: fit(logs), genres: toCurves(genres), runtimes: toCurves(runtimes) }
}

export type Analysis = ReturnType<typeof analyze>
export type Segment = Analysis['genres'][number]

export function getVerdict(analysis: Analysis, quitCount: number) {
  if (!analysis.overall.size) return 'The data is currently ghosting you.'
  if (!quitCount) return 'You finished everything in the log. The credits are getting suspicious.'
  const quickest = [...analysis.genres]
    .filter(({ curve }) => curve.size >= 4 && curve.median !== null)
    .sort((a, b) => a.curve.median! - b.curve.median! || b.curve.size - a.curve.size)[0]
  const median = analysis.overall.median
  const overall = median === null
    ? 'Median survival hasn’t been reached.'
    : `Median survival: ${median} min.`
  return quickest
    ? `Half your ${quickest.name.toLowerCase()} watches are estimated to tap out by minute ${quickest.curve.median}. ${overall}`
    : `The pause button has seen things. ${overall}`
}

function supportsTime(curve: SurvivalCurve, time: number) {
  return curve.maxTime >= time || pointAt(curve, time).survival === 0
}

export function scoreMovie(movie: Movie, analysis: Analysis) {
  const time = movie.runtimeMinutes
  const overallSurvival = pointAt(analysis.overall, time).survival
  const estimate = (curve: SurvivalCurve) => {
    // Shrink small groups toward the overall estimate.
    if (!supportsTime(curve, time)) return overallSurvival
    const weight = curve.size / (curve.size + 6)
    return weight * pointAt(curve, time).survival + (1 - weight) * overallSurvival
  }
  const genres = analysis.genres.filter(({ name }) => movie.genres.some((genre) => genre.name === name))
  const runtime = analysis.runtimes.find(({ name }) => name === runtimeBucket(time))
  const genreSurvival = genres.length
    ? genres.reduce((sum, { curve }) => sum + estimate(curve), 0) / genres.length
    : overallSurvival
  const runtimeSurvival = runtime ? estimate(runtime.curve) : overallSurvival
  return {
    movie, risk: 1 - (genreSurvival + runtimeSurvival) / 2,
    beyondHistory: !supportsTime(analysis.overall, time),
  }
}
