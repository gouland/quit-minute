import type { SurvivalCurve } from '../../lib/survival'

export async function downloadShareCard(curve: SurvivalCurve, verdict: string, demo: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 900
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser could not draw the share card.')

  ctx.fillStyle = '#151219'
  ctx.fillRect(0, 0, 1200, 900)
  ctx.fillStyle = '#c8afff'
  ctx.font = 'bold 28px system-ui, sans-serif'
  ctx.fillText(demo ? 'quit-minute / demo' : 'quit-minute', 75, 67)
  ctx.fillStyle = '#f6f1fa'
  ctx.font = 'bold 61px system-ui, sans-serif'
  ctx.fillText('The quit curve', 75, 147)

  const left = 147
  const right = 1125
  const top = 215
  const bottom = 620
  const maxTime = Math.max(1, Math.ceil(curve.maxTime / 30)) * 30
  const x = (time: number) => left + time / maxTime * (right - left)
  const y = (survival: number) => bottom - survival * (bottom - top)
  ctx.font = '21px system-ui, sans-serif'
  ctx.fillStyle = '#b9afc5'
  ctx.strokeStyle = '#3d3549'
  for (const level of [0, 0.25, 0.5, 0.75, 1]) {
    ctx.fillText(`${level * 100}%`, 75, y(level) + 7)
    ctx.beginPath()
    ctx.moveTo(left, y(level))
    ctx.lineTo(right, y(level))
    ctx.stroke()
  }
  ctx.textAlign = 'center'
  const tickStep = Math.ceil(maxTime / 180) * 30
  for (let minute = 0; minute <= maxTime; minute += tickStep) {
    ctx.fillText(String(minute), x(minute), bottom + 34)
  }
  ctx.fillText('Minutes into the movie', (left + right) / 2, bottom + 71)
  ctx.textAlign = 'left'
  ctx.fillText('95% confidence interval', 875, 184)

  const points = curve.points
  ctx.beginPath()
  ctx.moveTo(left, y(points[0].upper))
  for (let index = 1; index < points.length; index += 1) {
    ctx.lineTo(x(points[index].time), y(points[index - 1].upper))
    ctx.lineTo(x(points[index].time), y(points[index].upper))
  }
  const last = points.at(-1)!
  ctx.lineTo(x(last.time), y(last.lower))
  for (let index = points.length - 1; index > 0; index -= 1) {
    ctx.lineTo(x(points[index].time), y(points[index - 1].lower))
    ctx.lineTo(x(points[index - 1].time), y(points[index - 1].lower))
  }
  ctx.closePath()
  ctx.fillStyle = '#a880ed45'
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(left, y(points[0].survival))
  for (let index = 1; index < points.length; index += 1) {
    ctx.lineTo(x(points[index].time), y(points[index - 1].survival))
    ctx.lineTo(x(points[index].time), y(points[index].survival))
  }
  ctx.strokeStyle = '#c1a4ff'
  ctx.lineWidth = 5
  ctx.stroke()

  ctx.fillStyle = '#c1a4ff'
  ctx.font = 'bold 22px system-ui, sans-serif'
  ctx.fillText('THE VERDICT', 75, 752)
  ctx.fillStyle = '#f6f1fa'
  ctx.font = '32px system-ui, sans-serif'
  let line = ''
  let baseline = 805
  for (const word of verdict.split(' ')) {
    const trial = line ? `${line} ${word}` : word
    if (line && ctx.measureText(trial).width > 1050) {
      ctx.fillText(line, 75, baseline)
      baseline += 42
      line = word
    } else {
      line = trial
    }
  }
  ctx.fillText(line, 75, baseline)

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('The PNG could not be exported. Try again.')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'quit-minute.png'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
