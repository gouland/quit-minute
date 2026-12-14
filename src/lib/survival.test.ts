import { describe, expect, it } from 'vitest'
import { kaplanMeier, pointAt } from './survival'

describe('Kaplan–Meier', () => {
  it('reproduces the Freireich 6-MP example', () => {
    // NUS Chapter 2, Kaplan–Meier, section 2.1.3 (Freireich et al., 1963).
    const events = [6, 6, 6, 7, 10, 13, 16, 22, 23]
    const censored = [6, 9, 10, 11, 17, 19, 20, 25, 32, 32, 34, 35]
    const curve = kaplanMeier([
      ...events.map((time) => ({ time, event: true })),
      ...censored.map((time) => ({ time, event: false })),
    ])
    expect(curve.points.filter((point) => point.events).map((point) => point.atRisk))
      .toEqual([21, 17, 15, 12, 11, 7, 6])
    expect(pointAt(curve, 6).survival).toBeCloseTo(0.85714, 5)
    expect(pointAt(curve, 6).standardError).toBeCloseTo(0.07636, 5)
    expect(pointAt(curve, 10).survival).toBeCloseTo(0.75294, 5)
    expect(pointAt(curve, 16).survival).toBeCloseTo(0.62745, 5)
    expect(pointAt(curve, 16).standardError).toBeCloseTo(0.11405, 5)
    expect(pointAt(curve, 16).lower).toBeCloseTo(0.36751, 5)
    expect(pointAt(curve, 16).upper).toBeCloseTo(0.80491, 5)
    expect(curve.median).toBe(23)
  })

  it('counts tied finishes in the risk set before processing a quit', () => {
    const curve = kaplanMeier([{ time: 5, event: false }, { time: 5, event: true }])
    expect(pointAt(curve, 5)).toMatchObject({ atRisk: 2, events: 1, censored: 1, survival: 0.5 })
    expect(pointAt(curve, 4).survival).toBe(1)
  })

  it('stays at one when every movie finishes, and handles empty history', () => {
    const curve = kaplanMeier([{ time: 95, event: false }, { time: 120, event: false }])
    expect(curve.median).toBeNull()
    expect(pointAt(curve, 120)).toMatchObject({ survival: 1, lower: 1, upper: 1 })
    expect(kaplanMeier([])).toMatchObject({ size: 0, median: null })
  })

  it('handles immediate quits and a terminal step to zero', () => {
    const curve = kaplanMeier([{ time: 0, event: true }])
    expect(curve.median).toBe(0)
    expect(pointAt(curve, 0)).toMatchObject({ survival: 0, lower: 0, upper: 0 })
  })
})
