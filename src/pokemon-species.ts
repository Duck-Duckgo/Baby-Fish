import type { FishPose, Species, SwimStyle, Zone } from './species.ts'

type Ctx = CanvasRenderingContext2D
type Palette = [string, string, string, string]
type PokemonKind =
  | 'carp'
  | 'serpent'
  | 'goldfish'
  | 'seahorse'
  | 'star'
  | 'duck'
  | 'tadpole'
  | 'slow'
  | 'crab'
  | 'shell'
  | 'jelly'
  | 'lapras'
  | 'vaporeon'
  | 'ammonite'
  | 'kabuto'
  | 'angler'
  | 'marill'
  | 'wooper'
  | 'puffer'
  | 'coral'
  | 'remoraid'
  | 'octillery'
  | 'mantine'
  | 'mudkip'
  | 'lotad'
  | 'gull'
  | 'shark'
  | 'whale'

const TAU = Math.PI * 2

const HALF_HEIGHT: Record<PokemonKind, number> = {
  carp: 0.4,
  serpent: 0.4,
  goldfish: 0.43,
  seahorse: 0.47,
  star: 0.43,
  duck: 0.43,
  tadpole: 0.4,
  slow: 0.4,
  crab: 0.4,
  shell: 0.4,
  jelly: 0.5,
  lapras: 0.5,
  vaporeon: 0.43,
  ammonite: 0.43,
  kabuto: 0.38,
  angler: 0.43,
  marill: 0.43,
  wooper: 0.43,
  puffer: 0.43,
  coral: 0.46,
  remoraid: 0.27,
  octillery: 0.44,
  mantine: 0.4,
  mudkip: 0.44,
  lotad: 0.46,
  gull: 0.37,
  shark: 0.3,
  whale: 0.44,
}

function paint(ctx: Ctx, color: string, p: FishPose, outline = '#17364a') {
  ctx.fillStyle = color
  ctx.fill()
  ctx.strokeStyle = outline
  ctx.lineWidth = 1.15 * p.px
  ctx.stroke()
}

function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, p: FishPose, rotation = 0) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, rotation, 0, TAU)
  paint(ctx, color, p)
}

function circle(ctx: Ctx, x: number, y: number, r: number, color: string, p: FishPose) {
  oval(ctx, x, y, r, r, color, p)
}

function poly(ctx: Ctx, points: number[], color: string, p: FishPose) {
  ctx.beginPath()
  ctx.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.closePath()
  paint(ctx, color, p)
}

function line(ctx: Ctx, points: number[], color: string, width: number, p: FishPose) {
  ctx.beginPath()
  ctx.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.strokeStyle = color
  ctx.lineWidth = width * p.px
  ctx.stroke()
}

function eye(ctx: Ctx, x: number, y: number, r: number, p: FishPose, iris = '#132437') {
  circle(ctx, x, y, r, '#ffffff', p)
  circle(ctx, x + r * 0.18, y, r * 0.58, iris, p)
  circle(ctx, x + r * 0.35, y - r * 0.3, r * 0.19, '#ffffff', p)
}

function shine(ctx: Ctx, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, -0.35, 0, TAU)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.27)'
  ctx.fill()
}

function fin(ctx: Ctx, x: number, y: number, size: number, angle: number, color: string, p: FishPose) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  poly(ctx, [0, 0, -size * 0.85, -size * 0.55, -size * 0.65, size * 0.45], color, p)
  ctx.restore()
}

function tail(ctx: Ctx, x: number, size: number, wag: number, color: string, p: FishPose) {
  ctx.save()
  ctx.translate(x, 0)
  ctx.rotate(wag * 0.35)
  poly(ctx, [0.03, -0.04, -size, -size * 0.75, -size * 0.75, 0, -size, size * 0.75, 0.03, 0.04], color, p)
  ctx.restore()
}

function fishBody(ctx: Ctx, color: string, belly: string, p: FishPose, slim = false) {
  ctx.beginPath()
  ctx.moveTo(-0.28, 0)
  ctx.bezierCurveTo(-0.12, slim ? -0.11 : -0.24, 0.28, slim ? -0.14 : -0.27, 0.45, -0.02)
  ctx.bezierCurveTo(0.46, slim ? 0.14 : 0.25, -0.1, slim ? 0.13 : 0.25, -0.28, 0)
  ctx.closePath()
  paint(ctx, color, p)
  ctx.beginPath()
  ctx.moveTo(-0.16, 0.055)
  ctx.bezierCurveTo(0.04, slim ? 0.11 : 0.23, 0.34, slim ? 0.1 : 0.19, 0.43, 0)
  ctx.bezierCurveTo(0.25, 0.06, 0.04, 0.07, -0.16, 0.055)
  paint(ctx, belly, p, belly)
}

function drawCarp(ctx: Ctx, p: FishPose, c: Palette) {
  tail(ctx, -0.27, 0.3, p.wag, c[2], p)
  fin(ctx, 0.02, -0.18, 0.26, -0.25, c[2], p)
  fishBody(ctx, c[0], c[1], p)
  poly(ctx, [0.05, -0.19, 0.12, -0.31, 0.19, -0.19], c[2], p)
  oval(ctx, 0.29, 0.045, 0.095, 0.055, c[1], p)
  eye(ctx, 0.31, -0.09, 0.053, p)
  line(ctx, [0.41, 0.04, 0.53, 0.08], c[2], 1.5, p)
  line(ctx, [0.39, 0.075, 0.49, 0.16], c[2], 1.5, p)
  line(ctx, [-0.13, -0.12, -0.13, 0.15], c[2], 2.2, p)
}

function drawSerpent(ctx: Ctx, p: FishPose, c: Palette) {
  const w = Math.sin(p.phase) * 0.035
  tail(ctx, -0.36, 0.23, p.wag, c[0], p)
  ctx.beginPath()
  ctx.moveTo(-0.38, -0.055)
  ctx.bezierCurveTo(-0.2, -0.25 + w, 0.1, -0.21, 0.28, -0.13)
  ctx.quadraticCurveTo(0.48, -0.16, 0.47, 0.03)
  ctx.quadraticCurveTo(0.4, 0.17, 0.22, 0.12)
  ctx.bezierCurveTo(0.02, 0.06, -0.14, 0.2 + w, -0.36, 0.09)
  ctx.closePath()
  paint(ctx, c[0], p)
  for (let x = -0.25; x < 0.25; x += 0.12) {
    oval(ctx, x, 0.045 + Math.sin(x * 13) * 0.025, 0.07, 0.075, c[1], p, -0.15)
  }
  poly(ctx, [-0.3, -0.12, -0.26, -0.3, -0.13, -0.18, -0.05, -0.31, 0.06, -0.18], c[2], p)
  poly(ctx, [0.2, -0.14, 0.16, -0.32, 0.28, -0.25, 0.34, -0.34, 0.39, -0.14], c[1], p)
  poly(ctx, [0.28, -0.13, 0.27, 0.02, 0.43, 0.03, 0.47, -0.06], c[1], p)
  eye(ctx, 0.36, -0.1, 0.047, p, '#b91c1c')
  line(ctx, [0.39, 0.045, 0.52, 0.075], '#f8fafc', 1.7, p)
}

function drawGoldfish(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  tail(ctx, -0.25, 0.32, p.wag, c[2], p)
  fin(ctx, -0.03, -0.2, 0.23, -0.3 + p.wag * 0.1, c[2], p)
  fishBody(ctx, c[0], c[1], p)
  poly(ctx, [0.12, -0.2, 0.19, -0.34, 0.25, -0.18], c[2], p)
  if (v > 0) poly(ctx, [0.26, -0.2, 0.34, -0.39, 0.37, -0.17], '#fff7d6', p)
  oval(ctx, 0.05, 0.03, 0.13, 0.14, c[2], p, -0.25)
  eye(ctx, 0.33, -0.08, 0.048, p)
}

function drawSeahorse(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  ctx.save()
  ctx.translate(-0.04, 0.01)
  ctx.rotate(-0.12)
  ctx.beginPath()
  ctx.moveTo(-0.05, 0.08)
  ctx.bezierCurveTo(-0.25, 0.2, -0.26, 0.42, -0.08, 0.4)
  ctx.bezierCurveTo(0.1, 0.39, 0.07, 0.23, -0.06, 0.29)
  ctx.strokeStyle = c[0]
  ctx.lineWidth = 0.085
  ctx.stroke()
  oval(ctx, 0.02, 0.02, 0.18, 0.24, c[0], p, -0.18)
  oval(ctx, 0.12, -0.21, 0.16, 0.14, c[0], p)
  poly(ctx, [0.2, -0.25, 0.47, -0.2, 0.46, -0.12, 0.18, -0.13], c[0], p)
  oval(ctx, 0.08, 0.07, 0.09, 0.14, c[1], p, -0.15)
  fin(ctx, -0.1, -0.03, 0.2, 2.8 + p.wag * 0.15, c[2], p)
  poly(ctx, [0.02, -0.31, 0.02, -0.43, 0.12, -0.34, 0.18, -0.43, 0.24, -0.3], c[2], p)
  eye(ctx, 0.16, -0.24, 0.041, p)
  if (v > 0) {
    for (const y of [-0.08, 0.04, 0.15]) poly(ctx, [-0.1, y, -0.24, y - 0.04, -0.13, y + 0.05], c[2], p)
  }
  if (v > 1) line(ctx, [0.23, -0.17, 0.43, -0.16], c[1], 2.2, p)
  ctx.restore()
}

function starPath(ctx: Ctx, x: number, y: number, outer: number, inner: number, rotation = -Math.PI / 2) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = rotation + i * Math.PI / 5
    const px = x + Math.cos(a) * r
    const py = y + Math.sin(a) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
}

function drawStar(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  ctx.save()
  ctx.rotate(Math.sin(p.phase) * 0.08)
  if (v > 0) {
    ctx.save()
    ctx.rotate(0.35)
    starPath(ctx, -0.04, 0, 0.39, 0.17)
    paint(ctx, c[0], p)
    ctx.restore()
  }
  starPath(ctx, 0, 0, v > 0 ? 0.36 : 0.4, 0.17)
  paint(ctx, c[0], p)
  circle(ctx, 0, 0, 0.13, c[1], p)
  circle(ctx, 0, 0, v > 0 ? 0.085 : 0.065, c[2], p)
  shine(ctx, -0.035, -0.04, 0.035, 0.025)
  ctx.restore()
}

function drawDuck(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  tail(ctx, -0.28, 0.18, p.wag, c[0], p)
  oval(ctx, -0.04, 0.06, 0.29, 0.25, c[0], p)
  oval(ctx, 0.22, -0.15, 0.21, 0.2, c[0], p)
  fin(ctx, -0.01, 0.03, 0.22, 0.35 + p.wag * 0.15, c[0], p)
  oval(ctx, 0.39, -0.08, 0.15, 0.065, c[2], p)
  eye(ctx, 0.26, -0.19, 0.042, p, v > 0 ? '#2563eb' : '#172554')
  if (v === 0) {
    line(ctx, [0.13, -0.32, 0.1, -0.43, 0.17, -0.36, 0.2, -0.44], c[3], 2, p)
  } else {
    circle(ctx, 0.25, -0.32, 0.047, '#ef4444', p)
    poly(ctx, [0.1, -0.3, 0.03, -0.4, 0.17, -0.34], c[0], p)
  }
}

function drawTadpole(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  if (v === 0) {
    ctx.save()
    ctx.translate(-0.24, 0.05)
    ctx.rotate(p.wag * 0.25)
    poly(ctx, [0, -0.05, -0.3, -0.17, -0.24, 0.02, -0.31, 0.15, 0.02, 0.06], c[0], p)
    ctx.restore()
  } else {
    oval(ctx, -0.2, 0.24, 0.15, 0.07, c[0], p)
    oval(ctx, 0.2, 0.24, 0.15, 0.07, c[0], p)
  }
  oval(ctx, 0, 0, v === 0 ? 0.3 : 0.33, v === 0 ? 0.29 : 0.3, c[0], p)
  oval(ctx, 0.08, 0.055, 0.22, 0.19, c[1], p)
  ctx.beginPath()
  ctx.arc(0.08, 0.055, 0.12, -0.5, Math.PI * 1.75)
  ctx.arc(0.08, 0.055, 0.055, Math.PI * 1.75, -0.5, true)
  ctx.strokeStyle = c[3]
  ctx.lineWidth = 1.5 * p.px
  ctx.stroke()
  eye(ctx, 0.2, -0.15, 0.047, p)
  if (v > 0) {
    oval(ctx, 0.28, 0.12, 0.11, 0.07, v > 1 ? c[1] : c[0], p, -0.25)
  }
  if (v > 1) poly(ctx, [-0.12, -0.25, 0, -0.38, 0.12, -0.25], c[2], p)
}

function drawSlow(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  ctx.save()
  ctx.translate(-0.29, 0.05)
  ctx.rotate(p.wag * 0.18)
  oval(ctx, -0.09, 0, 0.18, 0.13, c[0], p)
  if (v > 0) {
    oval(ctx, -0.12, 0, 0.19, 0.17, '#94a3b8', p)
    for (const y of [-0.12, 0, 0.12]) poly(ctx, [-0.2, y, -0.34, y - 0.03, -0.23, y + 0.05], '#e2e8f0', p)
    eye(ctx, -0.12, -0.04, 0.03, p)
  }
  ctx.restore()
  oval(ctx, -0.02, 0.06, 0.3, 0.23, c[0], p)
  oval(ctx, 0.25, -0.09, 0.2, 0.18, c[0], p)
  oval(ctx, 0.37, -0.025, 0.13, 0.09, c[1], p)
  eye(ctx, 0.26, -0.14, 0.039, p)
  circle(ctx, 0.12, -0.24, 0.035, c[0], p)
  fin(ctx, -0.01, 0.18, 0.14, 0.15, c[0], p)
}

function drawCrab(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  for (const side of [-1, 1]) {
    line(ctx, [-0.08, side * 0.12, -0.25, side * 0.25, -0.36, side * 0.28], c[3], 2, p)
    line(ctx, [0.08, side * 0.13, 0.02, side * 0.3, -0.07, side * 0.34], c[3], 2, p)
  }
  oval(ctx, 0, 0.04, 0.28, 0.2, c[0], p)
  oval(ctx, 0.08, 0.12, 0.16, 0.08, c[1], p)
  for (const side of [-1, 1]) {
    const big = v > 0 && side < 0 ? 1.35 : 1
    ctx.save()
    ctx.translate(0.23, side * 0.22)
    ctx.rotate(side * (0.15 + p.wag * 0.08))
    oval(ctx, 0, 0, 0.16 * big, 0.12 * big, c[0], p)
    poly(ctx, [0.06, -0.02, 0.22 * big, -0.12 * big, 0.16 * big, 0.025, 0.06, 0.04], c[0], p)
    ctx.restore()
  }
  line(ctx, [0.12, -0.09, 0.18, -0.23], c[3], 2, p)
  line(ctx, [0.26, -0.07, 0.32, -0.19], c[3], 2, p)
  eye(ctx, 0.18, -0.23, 0.04, p)
  eye(ctx, 0.32, -0.19, 0.04, p)
}

function drawShell(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  if (v === 0) {
    ctx.save()
    ctx.rotate(-0.12)
    ctx.beginPath()
    ctx.moveTo(-0.35, 0.2)
    ctx.quadraticCurveTo(-0.45, -0.28, 0.02, -0.35)
    ctx.quadraticCurveTo(0.4, -0.24, 0.36, 0.2)
    ctx.closePath()
    paint(ctx, c[0], p)
    oval(ctx, 0.08, 0.1, 0.3, 0.2, c[3], p)
    oval(ctx, 0.17, 0.12, 0.18, 0.12, c[1], p)
    oval(ctx, 0.28, 0.18, 0.1, 0.055, '#fb7185', p)
    eye(ctx, 0.2, 0.04, 0.04, p)
    for (const x of [-0.24, -0.08, 0.08]) line(ctx, [x, -0.24, x + 0.06, -0.05], c[2], 1.2, p)
    ctx.restore()
  } else {
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12
      poly(ctx, [Math.cos(a) * 0.26, Math.sin(a) * 0.26, Math.cos(a - 0.08) * 0.46, Math.sin(a - 0.08) * 0.46, Math.cos(a + 0.12) * 0.28, Math.sin(a + 0.12) * 0.28], c[0], p)
    }
    circle(ctx, 0, 0, 0.32, c[0], p)
    oval(ctx, 0.09, 0, 0.23, 0.25, c[3], p)
    eye(ctx, 0.16, -0.07, 0.047, p)
    poly(ctx, [0.23, 0.06, 0.38, 0.02, 0.28, 0.12], '#f8fafc', p)
  }
}

function drawJelly(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  for (let i = 0; i < (v > 0 ? 8 : 5); i++) {
    const x = -0.23 + i * 0.065
    const sway = Math.sin(p.phase * 1.4 + i) * 0.07
    ctx.beginPath()
    ctx.moveTo(x, 0.02)
    ctx.bezierCurveTo(x + sway, 0.15, x - sway, 0.27, x + sway * 0.5, 0.4)
    ctx.strokeStyle = c[0]
    ctx.lineWidth = (v > 0 ? 2.2 : 1.7) * p.px
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(-0.34, 0.02)
  ctx.bezierCurveTo(-0.34, -0.38, 0.33, -0.4, 0.35, 0.02)
  ctx.quadraticCurveTo(0, 0.13, -0.34, 0.02)
  paint(ctx, c[0], p)
  circle(ctx, -0.13, -0.18, 0.07, c[2], p)
  circle(ctx, 0.15, -0.18, 0.07, c[2], p)
  if (v > 0) circle(ctx, 0.01, -0.29, 0.06, c[2], p)
  eye(ctx, 0.08, -0.025, 0.035, p)
  shine(ctx, -0.11, -0.28, 0.11, 0.035)
}

function drawLapras(ctx: Ctx, p: FishPose, c: Palette) {
  oval(ctx, -0.07, 0.12, 0.32, 0.18, c[0], p)
  oval(ctx, -0.11, 0.055, 0.24, 0.18, c[2], p)
  for (const x of [-0.24, -0.08, 0.08]) circle(ctx, x, 0.03, 0.025, c[1], p)
  ctx.beginPath()
  ctx.moveTo(0.12, 0.09)
  ctx.bezierCurveTo(0.12, -0.12, 0.12, -0.36, 0.28, -0.36)
  ctx.quadraticCurveTo(0.45, -0.36, 0.43, -0.19)
  ctx.quadraticCurveTo(0.34, -0.08, 0.28, 0.13)
  ctx.closePath()
  paint(ctx, c[0], p)
  poly(ctx, [0.17, -0.31, 0.18, -0.47, 0.27, -0.36], c[2], p)
  poly(ctx, [0.19, -0.07, 0.02, -0.02, 0.14, 0.1], c[0], p)
  eye(ctx, 0.34, -0.28, 0.037, p)
  line(ctx, [0.38, -0.17, 0.47, -0.17], c[3], 1.2, p)
}

function drawVaporeon(ctx: Ctx, p: FishPose, c: Palette) {
  tail(ctx, -0.31, 0.27, p.wag, c[0], p)
  oval(ctx, -0.06, 0.04, 0.28, 0.2, c[0], p)
  oval(ctx, 0.24, -0.09, 0.19, 0.18, c[0], p)
  poly(ctx, [0.09, -0.18, 0.07, -0.4, 0.21, -0.25], c[2], p)
  poly(ctx, [0.3, -0.2, 0.41, -0.35, 0.4, -0.13], c[2], p)
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6
    oval(ctx, 0.14 + Math.cos(a) * 0.12, -0.01 + Math.sin(a) * 0.13, 0.09, 0.055, c[1], p, a)
  }
  poly(ctx, [-0.12, -0.13, -0.04, -0.29, 0.03, -0.13], c[2], p)
  eye(ctx, 0.31, -0.12, 0.04, p, '#172554')
  circle(ctx, 0.42, -0.055, 0.025, c[3], p)
}

function drawAmmonite(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  for (let i = 0; i < (v > 0 ? 7 : 5); i++) {
    const y = -0.17 + i * 0.065
    line(ctx, [0.17, y * 0.6, 0.42 + Math.sin(p.phase + i) * 0.025, y], c[0], 3, p)
  }
  circle(ctx, -0.08, 0, 0.31, c[1], p)
  ctx.beginPath()
  ctx.arc(-0.08, 0, 0.21, 0, TAU * 0.88)
  ctx.arc(-0.08, 0, 0.1, TAU * 0.88, 0, true)
  ctx.strokeStyle = c[2]
  ctx.lineWidth = 2 * p.px
  ctx.stroke()
  oval(ctx, 0.18, 0.01, 0.16, 0.2, c[0], p)
  eye(ctx, 0.24, -0.07, 0.047, p)
  if (v > 0) {
    for (let i = 0; i < 7; i++) {
      const a = i * TAU / 7
      poly(ctx, [-0.08 + Math.cos(a) * 0.26, Math.sin(a) * 0.26, -0.08 + Math.cos(a) * 0.43, Math.sin(a) * 0.43, -0.08 + Math.cos(a + 0.18) * 0.27, Math.sin(a + 0.18) * 0.27], c[1], p)
    }
  }
}

function drawKabuto(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  if (v === 0) {
    oval(ctx, -0.02, 0.04, 0.38, 0.22, c[0], p)
    ctx.beginPath()
    ctx.moveTo(-0.35, 0.02)
    ctx.quadraticCurveTo(-0.12, -0.29, 0.25, -0.12)
    ctx.lineTo(0.35, 0.08)
    ctx.closePath()
    paint(ctx, c[1], p)
    eye(ctx, 0.09, -0.09, 0.036, p, '#dc2626')
    eye(ctx, 0.25, -0.035, 0.036, p, '#dc2626')
    for (const x of [-0.22, -0.05, 0.12]) line(ctx, [x, 0.18, x - 0.05, 0.28], c[3], 1.6, p)
  } else {
    oval(ctx, -0.08, 0.08, 0.23, 0.26, c[0], p)
    oval(ctx, 0.16, -0.18, 0.2, 0.16, c[1], p)
    poly(ctx, [0.05, -0.29, 0.11, -0.43, 0.19, -0.3], c[1], p)
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(0.02, side * 0.13)
      ctx.rotate(side * (0.3 + p.wag * 0.1))
      poly(ctx, [0, 0, 0.35, side * 0.08, 0.48, side * -0.12, 0.12, side * -0.06], c[2], p)
      ctx.restore()
    }
    eye(ctx, 0.23, -0.2, 0.042, p, '#dc2626')
  }
}

function drawAngler(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  tail(ctx, -0.29, 0.23, p.wag, c[2], p)
  fishBody(ctx, c[0], c[1], p)
  fin(ctx, -0.02, 0.16, 0.19, 0.1, c[2], p)
  line(ctx, [0.08, -0.2, 0.08, -0.38, 0.23, -0.42], c[3], 1.7, p)
  if (v > 0) line(ctx, [-0.08, -0.18, -0.12, -0.36, -0.02, -0.43], c[3], 1.7, p)
  circle(ctx, 0.24, -0.42, 0.065, c[2], p)
  if (v > 0) circle(ctx, -0.02, -0.43, 0.055, c[2], p)
  shine(ctx, 0.22, -0.445, 0.025, 0.018)
  line(ctx, [-0.17, -0.05, 0.17, -0.05], c[2], 3, p)
  eye(ctx, 0.31, -0.085, 0.049, p)
}

function drawMarill(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  ctx.save()
  ctx.translate(-0.24, 0.03)
  ctx.rotate(p.wag * 0.22)
  line(ctx, [0, 0, -0.18, -0.09, -0.27, 0.05, -0.39, -0.02], c[3], 2.5, p)
  circle(ctx, -0.42, -0.02, 0.09, c[2], p)
  ctx.restore()
  oval(ctx, 0, 0.04, v > 0 ? 0.32 : 0.28, v > 0 ? 0.3 : 0.27, c[0], p)
  oval(ctx, 0.09, 0.1, 0.18, 0.17, c[1], p)
  oval(ctx, 0.05, -0.26, 0.075, 0.16, c[0], p, -0.25)
  oval(ctx, 0.25, -0.22, 0.075, 0.15, c[0], p, 0.3)
  eye(ctx, 0.22, -0.1, 0.038, p)
  circle(ctx, 0.35, -0.025, 0.024, c[3], p)
  if (v > 0) {
    for (const y of [-0.03, 0.06, 0.15]) circle(ctx, -0.15, y, 0.035, c[1], p)
  }
}

function drawWooper(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  tail(ctx, -0.3, 0.22, p.wag, c[0], p)
  oval(ctx, -0.07, 0.08, 0.28, 0.2, c[0], p)
  oval(ctx, 0.22, -0.08, 0.23, 0.18, c[0], p)
  for (const side of [-1, 1]) {
    const y = -0.08 + side * 0.12
    line(ctx, [0.09, y, -0.02, y + side * 0.09], c[2], 2.3, p)
    line(ctx, [-0.01, y + side * 0.07, -0.1, y + side * 0.11], c[2], 2.1, p)
    line(ctx, [-0.01, y + side * 0.07, 0.01, y + side * 0.18], c[2], 2.1, p)
  }
  oval(ctx, 0.26, 0.03, 0.15, 0.07, c[1], p)
  eye(ctx, 0.28, -0.13, 0.032, p)
  if (v > 0) {
    oval(ctx, -0.05, -0.13, 0.11, 0.07, c[2], p)
    fin(ctx, -0.04, 0.19, 0.14, 0.1, c[0], p)
  }
}

function drawPuffer(ctx: Ctx, p: FishPose, c: Palette) {
  for (let i = 0; i < 14; i++) {
    const a = i * TAU / 14
    poly(ctx, [Math.cos(a) * 0.25, Math.sin(a) * 0.25, Math.cos(a) * 0.43, Math.sin(a) * 0.43, Math.cos(a + 0.13) * 0.26, Math.sin(a + 0.13) * 0.26], c[0], p)
  }
  circle(ctx, 0, 0, 0.3, c[0], p)
  oval(ctx, 0.09, 0.1, 0.19, 0.13, c[1], p)
  for (const [x, y] of [[-0.13, -0.1], [0.02, -0.18], [-0.17, 0.08]]) circle(ctx, x, y, 0.027, c[2], p)
  eye(ctx, 0.18, -0.09, 0.055, p)
  oval(ctx, 0.31, 0.045, 0.065, 0.045, c[2], p)
}

function drawCoral(ctx: Ctx, p: FishPose, c: Palette) {
  const sway = Math.sin(p.phase) * 0.025
  ctx.save()
  ctx.rotate(sway)
  for (const [x, y, r] of [[-0.23, -0.11, 0.13], [-0.08, -0.25, 0.14], [0.1, -0.2, 0.14], [0.25, -0.06, 0.12], [-0.18, 0.1, 0.14], [0.04, 0.06, 0.17]]) {
    circle(ctx, x, y, r, c[0], p)
  }
  oval(ctx, 0.07, 0.17, 0.24, 0.16, c[1], p)
  for (const [x, y] of [[-0.22, -0.14], [-0.08, -0.29], [0.1, -0.23], [0.26, -0.09]]) circle(ctx, x, y, 0.035, c[2], p)
  eye(ctx, 0.15, 0.13, 0.04, p)
  line(ctx, [0.25, 0.21, 0.33, 0.18], c[3], 1.4, p)
  ctx.restore()
}

function drawRemoraid(ctx: Ctx, p: FishPose, c: Palette) {
  tail(ctx, -0.33, 0.2, p.wag, c[2], p)
  fishBody(ctx, c[0], c[1], p, true)
  fin(ctx, -0.02, -0.09, 0.19, -0.2, c[2], p)
  line(ctx, [-0.23, -0.02, 0.24, -0.02], c[2], 4, p)
  oval(ctx, 0.4, 0, 0.09, 0.07, c[1], p)
  eye(ctx, 0.29, -0.065, 0.043, p)
}

function drawOctillery(ctx: Ctx, p: FishPose, c: Palette) {
  for (let i = 0; i < 6; i++) {
    const y = -0.12 + i * 0.06
    const sway = Math.sin(p.phase + i) * 0.04
    line(ctx, [-0.13, y * 0.5, -0.36, y + sway, -0.43, y + 0.05], c[0], 4, p)
  }
  oval(ctx, -0.02, 0, 0.28, 0.31, c[0], p)
  oval(ctx, 0.28, 0.04, 0.17, 0.09, c[1], p)
  oval(ctx, 0.39, 0.04, 0.08, 0.065, c[0], p)
  for (const [x, y] of [[-0.15, -0.15], [-0.17, 0.02], [0.03, 0.19]]) circle(ctx, x, y, 0.033, c[2], p)
  eye(ctx, 0.12, -0.12, 0.055, p)
  shine(ctx, -0.08, -0.2, 0.07, 0.03)
}

function drawMantine(ctx: Ctx, p: FishPose, c: Palette) {
  ctx.save()
  ctx.rotate(Math.sin(p.phase) * 0.025)
  poly(ctx, [-0.45, 0.02, -0.18, -0.12, -0.06, -0.35, 0.09, -0.17, 0.42, -0.04, 0.47, 0.04, 0.1, 0.18, -0.17, 0.13], c[0], p)
  poly(ctx, [-0.29, 0.04, 0.05, 0.1, 0.39, 0.02, 0.08, 0.19, -0.12, 0.15], c[1], p)
  poly(ctx, [0.17, -0.12, 0.21, -0.3, 0.29, -0.14], c[0], p)
  line(ctx, [-0.35, 0.03, -0.51, 0.11 + p.wag * 0.03], c[0], 2.3, p)
  eye(ctx, 0.25, -0.055, 0.038, p)
  circle(ctx, -0.08, -0.09, 0.035, c[2], p)
  ctx.restore()
}

function drawMudkip(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  tail(ctx, -0.3, 0.21 + v * 0.025, p.wag, c[0], p)
  oval(ctx, -0.06, 0.07, 0.29, 0.23, c[0], p)
  oval(ctx, 0.22, -0.1, 0.22, 0.19, c[0], p)
  poly(ctx, [0.12, -0.24, 0.14, -0.43, 0.25, -0.27, 0.32, -0.4, 0.35, -0.2], c[2], p)
  fin(ctx, -0.03, 0.05, 0.19, 0.3 + p.wag * 0.1, c[0], p)
  oval(ctx, 0.26, 0.02, 0.14, 0.07, c[1], p)
  eye(ctx, 0.29, -0.13, 0.044, p)
  for (const side of [-1, 1]) {
    const y = -0.08 + side * 0.12
    line(ctx, [0.07, y, -0.04, y + side * 0.08], c[2], 2.5, p)
    if (v > 0) line(ctx, [-0.01, y + side * 0.05, -0.08, y + side * 0.15], c[2], 2, p)
  }
  if (v > 1) poly(ctx, [-0.17, -0.12, -0.19, -0.3, -0.04, -0.16], c[2], p)
}

function drawLotad(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  if (v === 0) tail(ctx, -0.27, 0.18, p.wag, c[0], p)
  oval(ctx, -0.03, 0.08, 0.28, 0.23, c[0], p)
  oval(ctx, 0.23, -0.04, 0.18, 0.16, c[0], p)
  ctx.save()
  ctx.translate(-0.03, -0.19)
  ctx.rotate(-0.08 + p.wag * 0.025)
  ctx.beginPath()
  ctx.moveTo(-0.4, 0)
  ctx.quadraticCurveTo(-0.1, -0.2, 0.36, -0.02)
  ctx.quadraticCurveTo(0.15, 0.14, -0.4, 0)
  paint(ctx, c[2], p)
  line(ctx, [-0.3, -0.01, 0.25, -0.01], c[3], 1.1, p)
  ctx.restore()
  oval(ctx, 0.38, 0.015, 0.1, 0.055, c[1], p)
  eye(ctx, 0.27, -0.075, 0.038, p)
  if (v > 0) {
    oval(ctx, 0.06, 0.12, 0.13, 0.15, c[1], p)
    line(ctx, [-0.08, -0.04, 0.08, -0.12, 0.19, -0.06], c[3], 2, p)
  }
  if (v > 1) {
    poly(ctx, [0.08, -0.17, 0.04, -0.34, 0.16, -0.23], '#facc15', p)
    circle(ctx, -0.15, 0.07, 0.04, '#ef4444', p)
  }
}

function drawGull(ctx: Ctx, p: FishPose, c: Palette) {
  fin(ctx, -0.03, -0.02, 0.42, -1.1 + p.wag * 0.2, c[0], p)
  tail(ctx, -0.31, 0.18, p.wag, c[0], p)
  oval(ctx, -0.04, 0.05, 0.29, 0.16, c[0], p)
  oval(ctx, 0.24, -0.07, 0.17, 0.15, c[0], p)
  poly(ctx, [0.35, -0.09, 0.53, -0.035, 0.35, 0.015], c[2], p)
  poly(ctx, [-0.2, -0.04, -0.08, -0.26, 0.07, -0.1, -0.02, 0.04], c[1], p)
  eye(ctx, 0.28, -0.1, 0.035, p)
}

function drawShark(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  tail(ctx, -0.35, 0.26, p.wag, c[0], p)
  poly(ctx, [-0.12, -0.09, -0.04, -0.34, 0.09, -0.1], c[0], p)
  fishBody(ctx, c[0], c[1], p, true)
  fin(ctx, 0.04, 0.09, 0.22, 0.25, c[0], p)
  if (v > 0) poly(ctx, [-0.09, -0.09, -0.02, -0.16, 0.04, -0.08, 0.14, -0.1, 0.05, -0.01, 0.06, 0.07, -0.02, 0.02, -0.11, 0.06, -0.06, -0.03], c[2], p)
  eye(ctx, 0.31, -0.055, 0.038, p, '#b91c1c')
  ctx.beginPath()
  ctx.moveTo(0.29, 0.035)
  ctx.quadraticCurveTo(0.38, 0.1, 0.45, 0.015)
  ctx.strokeStyle = c[3]
  ctx.lineWidth = 1.4 * p.px
  ctx.stroke()
  for (const x of [0.34, 0.39, 0.43]) poly(ctx, [x, 0.045, x + 0.025, 0.09, x + 0.045, 0.035], '#ffffff', p)
}

function drawWhale(ctx: Ctx, p: FishPose, c: Palette, v: number) {
  tail(ctx, -0.36, v > 0 ? 0.27 : 0.23, p.wag, c[0], p)
  oval(ctx, 0, 0, 0.43, v > 0 ? 0.29 : 0.32, c[0], p)
  ctx.beginPath()
  ctx.moveTo(-0.22, 0.13)
  ctx.quadraticCurveTo(0.16, 0.34, 0.41, 0.08)
  ctx.quadraticCurveTo(0.24, 0.23, -0.22, 0.13)
  paint(ctx, c[1], p, c[1])
  fin(ctx, -0.04, 0.15, 0.21, 0.25 + p.wag * 0.1, c[0], p)
  eye(ctx, 0.28, -0.09, 0.04, p)
  line(ctx, [0.28, 0.035, 0.42, 0.02], c[3], 1.3, p)
  if (v > 0) {
    for (const x of [-0.05, 0.04, 0.13, 0.22]) line(ctx, [x, 0.18, x + 0.02, 0.25], c[2], 1, p)
  } else {
    circle(ctx, -0.03, -0.3, 0.025, c[2], p)
    circle(ctx, -0.03, -0.37, 0.04, 'rgba(255,255,255,0.65)', p)
  }
  shine(ctx, 0.08, -0.2, 0.14, 0.04)
}

function drawPokemon(ctx: Ctx, p: FishPose, kind: PokemonKind, variant: number, c: Palette) {
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  switch (kind) {
    case 'carp': drawCarp(ctx, p, c); break
    case 'serpent': drawSerpent(ctx, p, c); break
    case 'goldfish': drawGoldfish(ctx, p, c, variant); break
    case 'seahorse': drawSeahorse(ctx, p, c, variant); break
    case 'star': drawStar(ctx, p, c, variant); break
    case 'duck': drawDuck(ctx, p, c, variant); break
    case 'tadpole': drawTadpole(ctx, p, c, variant); break
    case 'slow': drawSlow(ctx, p, c, variant); break
    case 'crab': drawCrab(ctx, p, c, variant); break
    case 'shell': drawShell(ctx, p, c, variant); break
    case 'jelly': drawJelly(ctx, p, c, variant); break
    case 'lapras': drawLapras(ctx, p, c); break
    case 'vaporeon': drawVaporeon(ctx, p, c); break
    case 'ammonite': drawAmmonite(ctx, p, c, variant); break
    case 'kabuto': drawKabuto(ctx, p, c, variant); break
    case 'angler': drawAngler(ctx, p, c, variant); break
    case 'marill': drawMarill(ctx, p, c, variant); break
    case 'wooper': drawWooper(ctx, p, c, variant); break
    case 'puffer': drawPuffer(ctx, p, c); break
    case 'coral': drawCoral(ctx, p, c); break
    case 'remoraid': drawRemoraid(ctx, p, c); break
    case 'octillery': drawOctillery(ctx, p, c); break
    case 'mantine': drawMantine(ctx, p, c); break
    case 'mudkip': drawMudkip(ctx, p, c, variant); break
    case 'lotad': drawLotad(ctx, p, c, variant); break
    case 'gull': drawGull(ctx, p, c); break
    case 'shark': drawShark(ctx, p, c, variant); break
    case 'whale': drawWhale(ctx, p, c, variant); break
  }
  ctx.restore()
}

function pokemon(
  id: string,
  name: string,
  fact: string,
  kind: PokemonKind,
  colors: Palette,
  zone: Zone,
  size: [number, number],
  speed: [number, number],
  variant = 0,
  style: SwimStyle = 'cruise',
): Species {
  const upright = kind === 'seahorse' || kind === 'star' || kind === 'jelly' || kind === 'coral' || kind === 'lotad'
  return {
    id: `pokemon-${id}`,
    name,
    fact,
    size,
    speed,
    zone,
    style,
    tailHz: style === 'dart' ? 3.4 : style === 'hover' ? 1.2 : 2,
    mouth: upright ? [0.12, 0.12] : [0.43, 0],
    halfHeight: HALF_HEIGHT[kind],
    chase: style === 'dart' ? 280 : 220,
    upright,
    bob: style === 'hover' ? 0.05 : undefined,
    draw(ctx, pose) {
      drawPokemon(ctx, pose, kind, variant, colors)
    },
  }
}

/** Fifty locally drawn aquatic and water-loving Pokemon; no image assets are required. */
export const POKEMON_SPECIES: readonly Species[] = [
  pokemon('magikarp', '鲤鱼王', '只会扑腾也很努力的小锦鲤', 'carp', ['#f97316', '#fff7ed', '#facc15', '#9a3412'], 'middle', [46, 62], [18, 30]),
  pokemon('gyarados', '暴鲤龙', '蓝色长龙，威风地巡游水中', 'serpent', ['#3b82f6', '#fef3c7', '#bfdbfe', '#1e3a8a'], 'any', [92, 122], [30, 48], 0, 'eel'),
  pokemon('goldeen', '角金鱼', '白裙一样的鳍，头上尖尖角', 'goldfish', ['#f8fafc', '#fee2e2', '#f97316', '#9a3412'], 'upper', [44, 60], [22, 36]),
  pokemon('seaking', '金鱼王', '金色大角，游起来像小旗帜', 'goldfish', ['#fb923c', '#fff7ed', '#fbbf24', '#9a3412'], 'middle', [58, 76], [25, 40], 1),
  pokemon('horsea', '墨海马', '卷卷尾巴，会喷墨的小海马', 'seahorse', ['#60a5fa', '#dbeafe', '#93c5fd', '#1e40af'], 'middle', [36, 50], [12, 22], 0, 'hover'),
  pokemon('seadra', '海刺龙', '背鳍张开，警惕地慢慢游', 'seahorse', ['#818cf8', '#e0e7ff', '#c4b5fd', '#3730a3'], 'middle', [48, 64], [16, 27], 1, 'hover'),
  pokemon('kingdra', '刺龙王', '深海里身姿优雅的长吻龙王', 'seahorse', ['#0ea5e9', '#ecfeff', '#facc15', '#164e63'], 'lower', [66, 86], [24, 40], 2),
  pokemon('staryu', '海星星', '金色星星，中间宝石亮晶晶', 'star', ['#d6a44b', '#fef3c7', '#ef4444', '#78350f'], 'lower', [38, 52], [10, 20], 0, 'hover'),
  pokemon('starmie', '宝石海星', '紫色双层海星，核心会发光', 'star', ['#8b5cf6', '#ddd6fe', '#f43f5e', '#4c1d95'], 'any', [50, 68], [18, 30], 1, 'hover'),
  pokemon('psyduck', '可达鸭', '抱着脑袋发呆，也会努力游泳', 'duck', ['#facc15', '#fef9c3', '#f59e0b', '#713f12'], 'upper', [48, 64], [12, 22], 0, 'hover'),
  pokemon('golduck', '哥达鸭', '红色额珠，水中速度特别快', 'duck', ['#38bdf8', '#e0f2fe', '#fbbf24', '#0c4a6e'], 'any', [62, 82], [32, 52], 1, 'dart'),
  pokemon('poliwag', '蚊香蝌蚪', '肚皮上的蚊香纹跟着尾巴摇', 'tadpole', ['#60a5fa', '#f8fafc', '#bfdbfe', '#1e3a8a'], 'middle', [36, 50], [18, 30]),
  pokemon('poliwhirl', '蚊香君', '长出小手，还是喜欢水中散步', 'tadpole', ['#3b82f6', '#f8fafc', '#93c5fd', '#1e3a8a'], 'middle', [48, 64], [16, 28], 1),
  pokemon('poliwrath', '蚊香泳士', '戴着白手套的游泳健将', 'tadpole', ['#2563eb', '#f8fafc', '#34d399', '#172554'], 'any', [62, 82], [28, 44], 2, 'dart'),
  pokemon('slowpoke', '呆呆兽', '慢悠悠，尾巴掉进水里也不急', 'slow', ['#f9a8d4', '#fce7f3', '#f472b6', '#831843'], 'floor', [54, 74], [8, 15], 0, 'bottom'),
  pokemon('slowbro', '呆壳兽', '尾巴背着贝壳，依然很淡定', 'slow', ['#f472b6', '#fce7f3', '#f9a8d4', '#831843'], 'floor', [68, 90], [10, 18], 1, 'bottom'),
  pokemon('krabby', '大钳蟹', '两只钳子咔哒咔哒打招呼', 'crab', ['#fb7185', '#fed7aa', '#fdba74', '#9f1239'], 'floor', [40, 56], [12, 22], 0, 'bottom'),
  pokemon('kingler', '巨钳蟹', '一边大钳子，走起来很有气势', 'crab', ['#ef4444', '#ffedd5', '#fb923c', '#7f1d1d'], 'floor', [58, 78], [14, 24], 1, 'bottom'),
  pokemon('shellder', '大舌贝', '贝壳一开，露出调皮的小舌头', 'shell', ['#a78bfa', '#ddd6fe', '#c4b5fd', '#312e81'], 'floor', [38, 54], [8, 16], 0, 'bottom'),
  pokemon('cloyster', '刺甲贝', '层层尖刺保护着神秘的核心', 'shell', ['#94a3b8', '#e2e8f0', '#cbd5e1', '#111827'], 'lower', [54, 72], [14, 24], 1, 'hover'),
  pokemon('tentacool', '玛瑙水母', '透明伞盖下飘着细长触手', 'jelly', ['#67e8f9', '#ecfeff', '#ef4444', '#164e63'], 'any', [42, 58], [10, 20], 0, 'hover'),
  pokemon('tentacruel', '毒刺水母', '红宝石般的斑点在水中闪烁', 'jelly', ['#22d3ee', '#ecfeff', '#e11d48', '#164e63'], 'lower', [58, 78], [16, 27], 1, 'hover'),
  pokemon('lapras', '拉普拉斯', '背着小壳，喜欢唱歌的温柔乘客', 'lapras', ['#3b82f6', '#bfdbfe', '#94a3b8', '#1e3a8a'], 'any', [88, 118], [18, 30], 0, 'glide'),
  pokemon('vaporeon', '水伊布', '鱼鳍耳朵和毛茸茸的白色领圈', 'vaporeon', ['#38bdf8', '#f8fafc', '#0ea5e9', '#0c4a6e'], 'any', [58, 78], [25, 42]),
  pokemon('omanyte', '菊石兽', '古老螺旋壳里伸出小触手', 'ammonite', ['#7dd3fc', '#fef3c7', '#38bdf8', '#0c4a6e'], 'lower', [42, 58], [10, 19], 0, 'bottom'),
  pokemon('omastar', '多刺菊石兽', '带刺的化石壳，来自遥远海洋', 'ammonite', ['#38bdf8', '#e2e8f0', '#0ea5e9', '#0c4a6e'], 'floor', [58, 78], [12, 22], 1, 'bottom'),
  pokemon('kabuto', '化石盔', '扁扁的小盔甲，贴在沙上慢慢走', 'kabuto', ['#a16207', '#d6a44b', '#facc15', '#451a03'], 'floor', [38, 54], [8, 16], 0, 'bottom'),
  pokemon('kabutops', '镰刀盔', '两把镰刀形前肢，行动迅速', 'kabuto', ['#78716c', '#a8a29e', '#d6d3d1', '#292524'], 'lower', [62, 84], [28, 46], 1, 'dart'),
  pokemon('chinchou', '灯笼鱼', '两根小灯笼，照亮深蓝海水', 'angler', ['#38bdf8', '#fef3c7', '#facc15', '#0c4a6e'], 'lower', [42, 58], [14, 24], 0, 'hover'),
  pokemon('lanturn', '电灯怪', '双灯一闪，深海也不怕黑', 'angler', ['#2563eb', '#fef3c7', '#fde047', '#172554'], 'lower', [58, 78], [18, 30], 1, 'hover'),
  pokemon('marill', '玛力露', '圆尾巴像一颗蓝色小浮球', 'marill', ['#38bdf8', '#f8fafc', '#60a5fa', '#0c4a6e'], 'upper', [40, 56], [14, 25], 0, 'hover'),
  pokemon('azumarill', '玛力露丽', '长耳朵和大肚皮，浮水高手', 'marill', ['#0ea5e9', '#f8fafc', '#38bdf8', '#0c4a6e'], 'middle', [54, 74], [18, 30], 1, 'hover'),
  pokemon('wooper', '乌波', '粉色外鳃，笑呵呵地漂着', 'wooper', ['#60a5fa', '#dbeafe', '#f9a8d4', '#1e3a8a'], 'floor', [44, 60], [10, 19], 0, 'bottom'),
  pokemon('quagsire', '沼王', '圆圆笑脸，最喜欢软软的河床', 'wooper', ['#3b82f6', '#dbeafe', '#c4b5fd', '#1e3a8a'], 'floor', [60, 82], [12, 22], 1, 'bottom'),
  pokemon('qwilfish', '千针鱼', '气鼓鼓的小刺球，别靠太近', 'puffer', ['#a3e635', '#fef9c3', '#65a30d', '#365314'], 'middle', [42, 58], [14, 25], 0, 'hover'),
  pokemon('corsola', '太阳珊瑚', '粉嫩珊瑚枝，会随着水流摇摆', 'coral', ['#fb7185', '#fecdd3', '#fff7ed', '#9f1239'], 'floor', [40, 56], [7, 14], 0, 'hover'),
  pokemon('remoraid', '铁炮鱼', '身体像小水枪，直线冲刺', 'remoraid', ['#94a3b8', '#e2e8f0', '#475569', '#1e293b'], 'middle', [44, 60], [34, 54], 0, 'dart'),
  pokemon('octillery', '章鱼桶', '圆圆红脑袋，嘴巴像小喷嘴', 'octillery', ['#ef4444', '#fdba74', '#facc15', '#7f1d1d'], 'lower', [48, 66], [16, 28], 0, 'hover'),
  pokemon('mantine', '巨翅飞鱼', '展开双翼，在水里安静滑翔', 'mantine', ['#334155', '#e0f2fe', '#38bdf8', '#0f172a'], 'any', [80, 110], [24, 40], 0, 'glide'),
  pokemon('mudkip', '水跃鱼', '橙色头鳍能感觉水流变化', 'mudkip', ['#38bdf8', '#e0f2fe', '#fb923c', '#0c4a6e'], 'floor', [44, 60], [16, 28], 0, 'bottom'),
  pokemon('marshtomp', '沼跃鱼', '两颊鱼鳍张开，泥水里也灵活', 'mudkip', ['#0ea5e9', '#e0f2fe', '#f97316', '#0c4a6e'], 'floor', [58, 78], [20, 34], 1, 'bottom'),
  pokemon('swampert', '巨沼怪', '强壮的沼泽守护者，划水有力', 'mudkip', ['#0284c7', '#e0f2fe', '#ea580c', '#0c4a6e'], 'lower', [76, 102], [28, 44], 2),
  pokemon('lotad', '莲叶童子', '头顶小莲叶，像一只漂浮小船', 'lotad', ['#4ade80', '#facc15', '#22c55e', '#14532d'], 'surface', [42, 58], [8, 16], 0, 'hover'),
  pokemon('lombre', '莲帽小童', '莲叶帽子下面藏着调皮笑脸', 'lotad', ['#22c55e', '#fbbf24', '#16a34a', '#14532d'], 'upper', [54, 74], [14, 24], 1, 'hover'),
  pokemon('ludicolo', '乐天河童', '听见节奏就会快乐摇摆', 'lotad', ['#16a34a', '#fde047', '#22c55e', '#14532d'], 'middle', [68, 90], [18, 30], 2, 'hover'),
  pokemon('wingull', '长翅鸥', '展开长翅膀，贴着水面滑行', 'gull', ['#f8fafc', '#60a5fa', '#facc15', '#334155'], 'surface', [50, 70], [30, 48], 0, 'glide'),
  pokemon('carvanha', '利牙鱼', '小红肚皮，牙齿尖尖却很精神', 'shark', ['#334155', '#ef4444', '#facc15', '#0f172a'], 'middle', [48, 66], [38, 60], 0, 'dart'),
  pokemon('sharpedo', '巨牙鲨', '像鱼雷一样冲刺的深海猎手', 'shark', ['#1e3a8a', '#e2e8f0', '#facc15', '#0f172a'], 'any', [70, 96], [48, 72], 1, 'dart'),
  pokemon('wailmer', '吼吼鲸', '圆圆蓝鲸鱼，开心时喷小水花', 'whale', ['#60a5fa', '#f8fafc', '#93c5fd', '#1e3a8a'], 'any', [74, 100], [15, 27], 0, 'glide'),
  pokemon('wailord', '吼鲸王', '鱼缸里的温柔巨兽，慢慢游', 'whale', ['#3b82f6', '#f8fafc', '#bfdbfe', '#1e3a8a'], 'any', [110, 145], [18, 30], 1, 'glide'),
]
