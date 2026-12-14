export type Observation = { time: number; event: boolean }

export type SurvivalPoint = {
  time: number
  atRisk: number
  events: number
  censored: number
  survival: number
  standardError: number
  lower: number
  upper: number
}

export type SurvivalCurve = {
  points: SurvivalPoint[]
  median: number | null
  maxTime: number
  size: number
}

export function kaplanMeier(observations: readonly Observation[]): SurvivalCurve {
  const counts = new Map<number, { events: number; censored: number }>()
  for (const { time, event } of observations) {
    if (!Number.isFinite(time) || time < 0) throw new RangeError('Invalid observation time.')
    const count = counts.get(time) ?? { events: 0, censored: 0 }
    if (event) count.events += 1
    else count.censored += 1
    counts.set(time, count)
  }

  const size = observations.length
  let atRisk = size
  let survival = 1
  let greenwood = 0
  const points: SurvivalPoint[] = [
    { time: 0, atRisk, events: 0, censored: 0, survival, standardError: 0, lower: 1, upper: 1 },
  ]

  for (const [time, { events, censored }] of [...counts].sort(([a], [b]) => a - b)) {
    survival *= (atRisk - events) / atRisk
    if (events < atRisk) greenwood += events / (atRisk * (atRisk - events))
    const standardError = survival * Math.sqrt(greenwood)
    let lower = survival
    let upper = survival
    if (survival > 0 && survival < 1) {
      // Log-log Greenwood intervals keep both limits in the probability range.
      const logSurvival = Math.log(survival)
      const margin = 1.95996398454 * Math.sqrt(greenwood) / Math.abs(logSurvival)
      lower = Math.exp(logSurvival * Math.exp(margin))
      upper = Math.exp(logSurvival * Math.exp(-margin))
    }
    points.push({ time, atRisk, events, censored, survival, standardError, lower, upper })
    atRisk -= events + censored
  }

  return {
    points,
    median: points.find((point) => point.survival <= 0.5 + Number.EPSILON)?.time ?? null,
    maxTime: points.at(-1)!.time,
    size,
  }
}

export function pointAt(curve: SurvivalCurve, time: number): SurvivalPoint {
  return curve.points.findLast((point) => point.time <= time) ?? curve.points[0]
}
