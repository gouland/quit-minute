import { useState } from 'react'
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { pointAt, type SurvivalCurve } from '../../lib/survival'
import type { Analysis } from './model'

const colors = ['#c1a4ff', '#eead84', '#83d4ba', '#f0a5c4', '#95baff', '#e5d383']
const dashes = [undefined, '7 4', '2 4', '10 4', '6 3 2 3', '3 2']
const percent = (value: number) => `${Math.round(value * 100)}%`
const axes = { fontSize: 11, fill: '#a39cac' }
const yTicks = [0, 0.25, 0.5, 0.75, 1]

function timeScale(maxTime: number) {
  const step = maxTime > 180 ? Math.ceil(maxTime / 180) * 30 : 30
  const end = Math.max(step, Math.ceil(maxTime / step) * step)
  return { end, ticks: Array.from({ length: end / step + 1 }, (_, index) => index * step) }
}

export function OverallChart({ curve }: { curve: SurvivalCurve }) {
  const { end, ticks } = timeScale(curve.size ? curve.maxTime : 150)
  const data = curve.size ? curve.points.map((point) => ({
    ...point, band: [point.lower, point.upper],
  })) : []
  return <>
    <div className="chart-legend">
      <span><i className="legend-line" /> Still watching</span>
      <span><i className="legend-band" /> 95% confidence interval</span>
    </div>
    <div className="plot">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 12, right: 17, bottom: 1, left: 1 }} aria-label="Overall Kaplan–Meier survival curve">
          <CartesianGrid vertical={false} stroke="#302b37" strokeDasharray="4 5" />
          <XAxis dataKey="time" type="number" domain={[0, end]} ticks={ticks} tick={axes} tickLine={false} axisLine={false} tickMargin={9} />
          <YAxis width={43} domain={[0, 1]} ticks={yTicks} tickFormatter={percent} tick={axes} tickLine={false} axisLine={false} />
          <Tooltip labelFormatter={(minute) => `Minute ${minute}`} contentStyle={{ background: '#1e1a25', borderColor: '#42364e' }}
            formatter={(value: unknown) => Array.isArray(value)
              ? value.map((bound) => percent(Number(bound))).join('–')
              : percent(Number(value))} />
          {curve.median !== null && <ReferenceLine x={curve.median} stroke="#9e82c6" strokeDasharray="4 5" />}
          <Area type="stepAfter" dataKey="band" name="95% interval" stroke="none" fill="#a880ed" fillOpacity={0.22} isAnimationActive={false} />
          <Line type="stepAfter" dataKey="survival" name="Still watching" stroke={colors[0]} strokeWidth={3} dot={false} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
      {!curve.size && <div className="plot-empty">Your curve starts with one movie.</div>}
    </div>
    <p className="axis-label">Minutes into the movie</p>
    {curve.size > 0 && <details className="chart-data"><summary>View chart data</summary>
      <div className="table-scroll"><table>
        <caption className="sr-only">Overall survival estimates at each observation time</caption>
        <thead><tr><th scope="col">Minute</th><th scope="col">Still watching</th><th scope="col">95% interval</th><th scope="col">At risk</th><th scope="col">Quits</th><th scope="col">Finishes</th></tr></thead>
        <tbody>{curve.points.slice(1).map((point) => <tr key={point.time}>
          <td>{point.time}</td><td>{percent(point.survival)}</td><td>{percent(point.lower)}–{percent(point.upper)}</td>
          <td>{point.atRisk}</td><td>{point.events}</td><td>{point.censored}</td>
        </tr>)}</tbody>
      </table></div>
    </details>}
  </>
}

export function SegmentChart({ analysis }: { analysis: Analysis }) {
  const [group, setGroup] = useState<'genres' | 'runtimes'>('genres')
  const [hidden, setHidden] = useState<string[]>([])
  const segments = [...analysis[group]]
  if (group === 'genres') segments.sort((a, b) => b.curve.size - a.curve.size || a.name.localeCompare(b.name))
  const active = segments.filter(({ name }) => !hidden.includes(name))
  const maxTime = Math.max(0, ...active.map(({ curve }) => curve.maxTime))
  const { end, ticks } = timeScale(maxTime)
  const times = [...new Set(active.flatMap(({ curve }) => curve.points.map(({ time }) => time)))].sort((a, b) => a - b)
  const data = times.map((time, index) => ({
    time,
    ...Object.fromEntries(active.map(({ name, curve }) => [
      name, time > curve.maxTime ? null : index === 0 ? 1 : pointAt(curve, time).survival,
    ])),
  }))
  if (active.some(({ curve }) => curve.points[1]?.time === 0) && data.length) {
    data.splice(1, 0, { time: 0, ...Object.fromEntries(active.map(({ name, curve }) => [name, pointAt(curve, 0).survival])) })
  }

  function switchGroup(next: typeof group) {
    setGroup(next)
    setHidden([])
  }

  return <section className="panel segments" aria-labelledby="segments-title">
    <div className="panel-head">
      <div><h2 id="segments-title">Compare segments</h2><p>See which movies keep you in your seat.</p></div>
      <div className="toggle" aria-label="Group curves by">
        <button type="button" aria-pressed={group === 'genres'} onClick={() => switchGroup('genres')}>Genre</button>
        <button type="button" aria-pressed={group === 'runtimes'} onClick={() => switchGroup('runtimes')}>Runtime</button>
      </div>
    </div>
    {segments.length ? <>
      <div className="segment-legend" aria-label="Curves to display">
        {segments.map(({ name, curve }, index) => <button key={name} type="button"
          aria-pressed={!hidden.includes(name)} onClick={() => setHidden((current) => current.includes(name)
            ? current.filter((key) => key !== name) : [...current, name])}>
          <i style={{ background: colors[index % colors.length] }} />{name} <span>({curve.size})</span>
        </button>)}
      </div>
      {active.length ? <>
        <div className="plot segment-plot">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 12, right: 17, bottom: 1, left: 1 }} aria-label="Survival curves by segment">
              <CartesianGrid vertical={false} stroke="#302b37" strokeDasharray="4 5" />
              <XAxis dataKey="time" type="number" domain={[0, end]} ticks={ticks} tick={axes} tickLine={false} axisLine={false} tickMargin={9} />
              <YAxis width={43} domain={[0, 1]} ticks={yTicks} tickFormatter={percent} tick={axes} tickLine={false} axisLine={false} />
              <Tooltip labelFormatter={(minute) => `Minute ${minute}`} contentStyle={{ background: '#1e1a25', borderColor: '#42364e' }}
                formatter={(value: unknown) => percent(Number(value))} />
              {segments.map(({ name }, index) => !hidden.includes(name) &&
                <Line key={name} dataKey={name} type="stepAfter" stroke={colors[index % colors.length]}
                  strokeDasharray={dashes[index % dashes.length]} strokeWidth={2.5} dot={false} isAnimationActive={false} />)}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <p className="axis-label">Minutes into the movie</p>
        <details className="chart-data"><summary>View segment medians</summary>
          <ul>{active.map(({ name, curve }) => <li key={name}>{name} · {curve.size} logs · {curve.median === null ? 'Median not reached' : `${curve.median} min median`}</li>)}</ul>
        </details>
      </> : <p className="muted">Select a segment to show its curve.</p>}
    </> : <p className="empty-copy">Segments will appear as you log movies.</p>}
  </section>
}
