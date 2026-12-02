import { POKEMON_SPECIES } from './pokemon-species.ts'

export type Zone = 'surface' | 'upper' | 'middle' | 'lower' | 'floor' | 'any'
export type SwimStyle = 'cruise' | 'glide' | 'hover' | 'dart' | 'eel' | 'bottom'

/** Animation inputs for one frame. Drawing happens in unit space: the fish faces +x and is about 1 unit long. */
export interface FishPose {
  wag: number
  phase: number
  time: number
  speed: number
  puff: number
  /** One screen pixel expressed in unit space, for line widths. */
  px: number
}

export interface Species {
  id: string
  name: string
  fact: string
  /** Body length range in px at the default scale. */
  size: [number, number]
  /** Cruising speed range in px/s at the default scale. */
  speed: [number, number]
  zone: Zone
  style: SwimStyle
  /** Tail beats (or fin strokes) per second at cruising speed. */
  tailHz: number
  /** Mouth position in unit space, used to line the mouth up with food. */
  mouth: [number, number]
  /** Half of the drawn height in units, used to keep the fish inside the tank. */
  halfHeight: number
  /** Distance from the center to the belly in units, for fish that sit on the sand. */
  floor?: number
  /** Only chase food within this many px (at the default scale). */
  chase?: number
  /** Drawn without pitching toward the swimming direction. */
  upright?: boolean
  /** Vertical bobbing amplitude while swimming, in units. */
  bob?: number
  puffs?: boolean
  draw: (ctx: CanvasRenderingContext2D, pose: FishPose) => void
}

type Ctx = CanvasRenderingContext2D
type Fill = string | CanvasGradient
type Stops = [number, string][]
interface Point {
  x: number
  y: number
}
interface Body {
  nose: number
  tail: number
  top: number
  bottom: number
  ped: number
  peak?: number
  snout?: number
  round?: number
}
type TailKind = 'round' | 'forked' | 'lunate' | 'shark'

const TAU = Math.PI * 2

// Gradients are defined in unit space, so one per species can be reused for every fish at any size or position.
const gradients = new Map<string, CanvasGradient>()

function vertical(ctx: Ctx, key: string, top: number, bottom: number, stops: Stops) {
  let gradient = gradients.get(key)
  if (!gradient) {
    gradient = ctx.createLinearGradient(0, top, 0, bottom)
    for (const [offset, color] of stops) gradient.addColorStop(offset, color)
    gradients.set(key, gradient)
  }
  return gradient
}

function radial(ctx: Ctx, key: string, x: number, y: number, r: number, stops: Stops) {
  let gradient = gradients.get(key)
  if (!gradient) {
    gradient = ctx.createRadialGradient(x, y, 0, x, y, r)
    for (const [offset, color] of stops) gradient.addColorStop(offset, color)
    gradients.set(key, gradient)
  }
  return gradient
}

function paint(ctx: Ctx, fill: Fill, stroke?: string, width = 0) {
  ctx.fillStyle = fill
  ctx.fill()
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = width
    ctx.stroke()
  }
}

function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, rotation = 0) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, rotation, 0, TAU)
}

function circle(ctx: Ctx, x: number, y: number, r: number) {
  oval(ctx, x, y, r, r)
}

function poly(ctx: Ctx, points: number[]) {
  ctx.beginPath()
  ctx.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.closePath()
}

function clipped(ctx: Ctx, path: () => void, draw: () => void) {
  ctx.save()
  path()
  ctx.clip()
  draw()
  ctx.restore()
}

function eye(ctx: Ctx, x: number, y: number, r: number, iris = '#10243a') {
  circle(ctx, x, y, r)
  paint(ctx, '#ffffff')
  circle(ctx, x + r * 0.18, y, r * 0.58)
  paint(ctx, iris)
  circle(ctx, x + r * 0.32, y - r * 0.3, r * 0.2)
  paint(ctx, '#ffffff')
}

function dot(ctx: Ctx, x: number, y: number, r: number, color: string) {
  circle(ctx, x, y, r)
  paint(ctx, color)
  circle(ctx, x + r * 0.3, y - r * 0.3, r * 0.32)
  paint(ctx, 'rgba(255, 255, 255, 0.8)')
}

/** A smooth fish outline from the tail joint to the snout. */
function body(ctx: Ctx, b: Body) {
  const peak = b.peak ?? 0.04
  const snout = b.snout ?? 0
  const round = b.round ?? 0.45
  const back = peak - b.tail
  const front = b.nose - peak
  ctx.beginPath()
  ctx.moveTo(b.tail, -b.ped)
  ctx.bezierCurveTo(b.tail + back * 0.5, -b.ped, peak - back * 0.35, -b.top, peak, -b.top)
  ctx.bezierCurveTo(peak + front * 0.55, -b.top, b.nose, snout - b.top * round, b.nose, snout)
  ctx.bezierCurveTo(b.nose, snout + b.bottom * round, peak + front * 0.55, b.bottom, peak, b.bottom)
  ctx.bezierCurveTo(peak - back * 0.35, b.bottom, b.tail + back * 0.5, b.ped, b.tail, b.ped)
  ctx.closePath()
}

function tailFin(ctx: Ctx, x: number, kind: TailKind, s: number, angle: number, fill: Fill, stroke?: string, width = 0) {
  ctx.save()
  ctx.translate(x, 0)
  ctx.rotate(angle)
  ctx.beginPath()
  if (kind === 'round') {
    ctx.moveTo(0.02, -s * 0.22)
    ctx.quadraticCurveTo(-s * 0.45, -s * 0.95, -s, -s * 0.6)
    ctx.quadraticCurveTo(-s * 1.2, 0, -s, s * 0.6)
    ctx.quadraticCurveTo(-s * 0.45, s * 0.95, 0.02, s * 0.22)
  } else if (kind === 'forked') {
    ctx.moveTo(0.02, -s * 0.18)
    ctx.quadraticCurveTo(-s * 0.45, -s * 0.5, -s * 0.95, -s * 0.9)
    ctx.quadraticCurveTo(-s * 0.62, -s * 0.28, -s * 0.52, 0)
    ctx.quadraticCurveTo(-s * 0.62, s * 0.28, -s * 0.95, s * 0.9)
    ctx.quadraticCurveTo(-s * 0.45, s * 0.5, 0.02, s * 0.18)
  } else if (kind === 'lunate') {
    ctx.moveTo(0.02, -s * 0.1)
    ctx.quadraticCurveTo(-s * 0.3, -s * 0.3, -s * 0.8, -s * 1.05)
    ctx.quadraticCurveTo(-s * 0.5, -s * 0.25, -s * 0.42, 0)
    ctx.quadraticCurveTo(-s * 0.5, s * 0.25, -s * 0.8, s * 1.05)
    ctx.quadraticCurveTo(-s * 0.3, s * 0.3, 0.02, s * 0.1)
  } else {
    ctx.moveTo(0.02, -s * 0.1)
    ctx.quadraticCurveTo(-s * 0.4, -s * 0.4, -s, -s * 1.1)
    ctx.quadraticCurveTo(-s * 0.62, -s * 0.3, -s * 0.5, 0)
    ctx.quadraticCurveTo(-s * 0.58, s * 0.22, -s * 0.7, s * 0.6)
    ctx.quadraticCurveTo(-s * 0.28, s * 0.3, 0.02, s * 0.1)
  }
  ctx.closePath()
  paint(ctx, fill, stroke, width)
  ctx.restore()
}

/** A closed outline around a center line, `widths` being the half-width at each point. */
function ribbon(ctx: Ctx, points: Point[], widths: number[]) {
  const left: Point[] = []
  const right: Point[] = []
  for (let i = 0; i < points.length; i++) {
    const a = points[Math.max(0, i - 1)]
    const b = points[Math.min(points.length - 1, i + 1)]
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const nx = -(b.y - a.y) / length
    const ny = (b.x - a.x) / length
    left.push({ x: points[i].x + nx * widths[i], y: points[i].y + ny * widths[i] })
    right.push({ x: points[i].x - nx * widths[i], y: points[i].y - ny * widths[i] })
  }
  ctx.beginPath()
  ctx.moveTo(left[0].x, left[0].y)
  for (const p of left) ctx.lineTo(p.x, p.y)
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y)
  ctx.closePath()
}

const clownBody: Body = { nose: 0.44, tail: -0.27, top: 0.23, bottom: 0.21, ped: 0.08, peak: -0.02, round: 0.5 }
const tangBody: Body = { nose: 0.43, tail: -0.3, top: 0.26, bottom: 0.24, ped: 0.06, peak: 0, snout: -0.01, round: 0.32 }
const angelBody: Body = { nose: 0.32, tail: -0.17, top: 0.27, bottom: 0.27, ped: 0.05, peak: 0.06, round: 0.25 }
const butterflyBody: Body = { nose: 0.4, tail: -0.26, top: 0.27, bottom: 0.25, ped: 0.06, peak: -0.02, snout: -0.02, round: 0.18 }
const triggerBody: Body = { nose: 0.43, tail: -0.26, top: 0.25, bottom: 0.24, ped: 0.07, peak: 0, snout: 0.03, round: 0.2 }
const goldBody: Body = { nose: 0.34, tail: -0.08, top: 0.24, bottom: 0.25, ped: 0.08, peak: 0.08, round: 0.55 }
const bettaBody: Body = { nose: 0.42, tail: -0.06, top: 0.1, bottom: 0.1, ped: 0.07, peak: 0.16, round: 0.4 }
const lionBody: Body = { nose: 0.43, tail: -0.3, top: 0.16, bottom: 0.15, ped: 0.06, peak: 0.06, round: 0.35 }
const wrasseBody: Body = { nose: 0.46, tail: -0.3, top: 0.24, bottom: 0.22, ped: 0.08, peak: 0.06, snout: 0.05, round: 0.35 }
const sharkBody: Body = { nose: 0.5, tail: -0.33, top: 0.12, bottom: 0.11, ped: 0.035, peak: 0.06, snout: -0.015, round: 0.14 }
const hammerBody: Body = { nose: 0.42, tail: -0.33, top: 0.11, bottom: 0.1, ped: 0.035, peak: 0.04, round: 0.3 }
const sailBody: Body = { nose: 0.3, tail: -0.33, top: 0.075, bottom: 0.075, ped: 0.025, peak: 0.02, round: 0.18 }
const flyBody: Body = { nose: 0.44, tail: -0.3, top: 0.085, bottom: 0.085, ped: 0.03, peak: 0.08, round: 0.4 }
const koiBody: Body = { nose: 0.46, tail: -0.3, top: 0.135, bottom: 0.125, ped: 0.05, peak: 0.06, round: 0.5 }
const sturgeonBody: Body = { nose: 0.5, tail: -0.33, top: 0.095, bottom: 0.085, ped: 0.03, peak: 0.12, snout: -0.035, round: 0.1 }
const neonBody: Body = { nose: 0.45, tail: -0.27, top: 0.14, bottom: 0.13, ped: 0.05, peak: 0.04, round: 0.5 }
const catBody: Body = { nose: 0.48, tail: -0.32, top: 0.13, bottom: 0.1, ped: 0.05, peak: 0.2, snout: 0.02, round: 0.35 }

type ReefShape = 'round' | 'tall' | 'disk' | 'long' | 'slim' | 'deep'
type ReefPattern = 'bands' | 'stripes' | 'spots' | 'mask' | 'saddle' | 'lateral' | 'mesh' | 'patch' | 'rings' | 'fade'

const REEF_BODIES: Record<ReefShape, Body> = {
  round: { nose: 0.44, tail: -0.28, top: 0.22, bottom: 0.2, ped: 0.06, peak: 0.02, round: 0.45 },
  tall: { nose: 0.36, tail: -0.22, top: 0.31, bottom: 0.29, ped: 0.05, peak: 0.04, round: 0.28 },
  disk: { nose: 0.38, tail: -0.2, top: 0.28, bottom: 0.28, ped: 0.05, peak: 0.03, round: 0.4 },
  long: { nose: 0.49, tail: -0.34, top: 0.1, bottom: 0.09, ped: 0.025, peak: 0.08, round: 0.18 },
  slim: { nose: 0.46, tail: -0.3, top: 0.14, bottom: 0.12, ped: 0.04, peak: 0.04, round: 0.35 },
  deep: { nose: 0.42, tail: -0.25, top: 0.25, bottom: 0.23, ped: 0.06, peak: 0, snout: -0.02, round: 0.22 },
}

const REEF_HALF_HEIGHT: Record<ReefShape, number> = {
  round: 0.34,
  tall: 0.47,
  disk: 0.43,
  long: 0.18,
  slim: 0.25,
  deep: 0.38,
}

/** A configurable reef-fish painter: every entry has its own silhouette, palette and markings. */
function reefFish(
  id: string,
  name: string,
  fact: string,
  colors: [string, string, string, string],
  pattern: ReefPattern,
  shape: ReefShape,
  zone: Zone,
  size: [number, number],
  speed: [number, number],
  style: SwimStyle = 'cruise',
): Species {
  const b = REEF_BODIES[shape]
  const tail = shape === 'long' || shape === 'slim' || shape === 'deep' ? 'forked' : 'round'
  const tailHz = style === 'dart' ? 3.6 : style === 'hover' ? 1.5 : style === 'bottom' ? 1.1 : 2.2
  return {
    id,
    name,
    fact,
    size,
    speed,
    zone,
    style,
    tailHz,
    mouth: [b.nose, 0.015],
    halfHeight: REEF_HALF_HEIGHT[shape],
    chase: style === 'dart' ? 280 : 220,
    bob: style === 'hover' ? 0.025 : undefined,
    draw(ctx, p) {
      const edge = 0.85 * p.px
      const outline = 'rgba(8, 35, 50, 0.38)'
      const accent = colors[3]

      ctx.save()
      ctx.globalAlpha = 0.82
      ctx.beginPath()
      ctx.moveTo(b.tail * 0.62, -b.top * 0.72)
      ctx.quadraticCurveTo(-0.04, -b.top * 1.62 + p.wag * 0.025, b.nose * 0.42, -b.top * 0.76)
      ctx.closePath()
      paint(ctx, accent, outline, edge)
      ctx.beginPath()
      ctx.moveTo(b.tail * 0.45, b.bottom * 0.7)
      ctx.quadraticCurveTo(-0.02, b.bottom * 1.42 - p.wag * 0.02, b.nose * 0.32, b.bottom * 0.72)
      ctx.closePath()
      paint(ctx, accent, outline, edge)
      ctx.restore()

      tailFin(ctx, b.tail, tail, Math.max(0.13, b.top * 0.85), p.wag * 0.42, accent, outline, edge)
      body(ctx, b)
      paint(
        ctx,
        vertical(ctx, `reef-${id}`, -b.top, b.bottom, [[0, colors[0]], [0.52, colors[1]], [1, colors[2]]]),
        outline,
        edge,
      )

      clipped(ctx, () => body(ctx, b), () => {
        ctx.fillStyle = accent
        ctx.strokeStyle = accent
        if (pattern === 'bands') {
          for (const x of [-0.19, -0.03, 0.14]) {
            ctx.save()
            ctx.translate(x, 0)
            ctx.rotate(0.14)
            ctx.fillRect(-0.026, -0.36, 0.052, 0.72)
            ctx.restore()
          }
        } else if (pattern === 'stripes') {
          ctx.lineWidth = 0.025
          for (const y of [-0.11, -0.035, 0.04, 0.115]) {
            ctx.beginPath()
            ctx.moveTo(-0.34, y)
            ctx.quadraticCurveTo(0.02, y + 0.025, 0.4, y - 0.01)
            ctx.stroke()
          }
        } else if (pattern === 'spots') {
          for (const [x, y, r] of [[-0.18, -0.08, 0.026], [-0.08, 0.07, 0.022], [0.02, -0.11, 0.025], [0.13, 0.06, 0.028], [0.23, -0.04, 0.022], [-0.22, 0.1, 0.018], [0.02, 0.13, 0.018]] as const) {
            circle(ctx, x, y, r)
            ctx.fill()
          }
        } else if (pattern === 'mask') {
          oval(ctx, b.nose * 0.68, -b.top * 0.16, 0.13, b.top * 0.62, -0.2)
          ctx.fill()
          ctx.fillRect(-0.3, -0.025, 0.65, 0.04)
        } else if (pattern === 'saddle') {
          ctx.fillRect(-0.24, -0.36, 0.3, 0.29)
          oval(ctx, 0.22, -0.09, 0.07, 0.055)
          ctx.fill()
        } else if (pattern === 'lateral') {
          ctx.fillRect(-0.36, -0.032, 0.78, 0.064)
          ctx.globalAlpha = 0.45
          ctx.fillRect(-0.32, 0.055, 0.65, 0.018)
          ctx.globalAlpha = 1
        } else if (pattern === 'mesh') {
          ctx.lineWidth = 0.012
          for (let i = -4; i < 5; i++) {
            ctx.beginPath()
            ctx.moveTo(-0.36, i * 0.07 - 0.2)
            ctx.lineTo(0.4, i * 0.07 + 0.16)
            ctx.stroke()
            ctx.beginPath()
            ctx.moveTo(-0.36, i * 0.07 + 0.18)
            ctx.lineTo(0.4, i * 0.07 - 0.18)
            ctx.stroke()
          }
        } else if (pattern === 'patch') {
          oval(ctx, -0.13, -0.07, 0.1, 0.075, 0.3)
          ctx.fill()
          oval(ctx, 0.1, 0.08, 0.12, 0.07, -0.25)
          ctx.fill()
          oval(ctx, 0.25, -0.08, 0.065, 0.05, 0.2)
          ctx.fill()
        } else if (pattern === 'rings') {
          ctx.lineWidth = 0.018
          for (const [x, y, r] of [[-0.15, -0.04, 0.045], [0, 0.07, 0.04], [0.15, -0.07, 0.042], [0.24, 0.06, 0.03]] as const) {
            circle(ctx, x, y, r)
            ctx.stroke()
          }
        } else {
          ctx.fillStyle = vertical(ctx, `reef-fade-${id}`, -b.top, b.bottom, [[0, accent], [0.58, 'rgba(255,255,255,0)']])
          ctx.fillRect(-0.4, -0.35, 0.85, 0.7)
        }

        ctx.fillStyle = 'rgba(255, 255, 255, 0.13)'
        ctx.beginPath()
        ctx.ellipse(0.02, -b.top * 0.62, 0.23, 0.035, -0.06, 0, TAU)
        ctx.fill()
      })

      ctx.save()
      ctx.globalAlpha = 0.72
      oval(ctx, 0.04, b.bottom * 0.24, 0.09, 0.038, 0.55 + p.wag * 0.28)
      paint(ctx, accent, outline, edge)
      ctx.restore()
      eye(ctx, b.nose * 0.72, -b.top * 0.22, Math.min(0.052, Math.max(0.026, b.top * 0.2)))
      ctx.strokeStyle = 'rgba(8, 35, 50, 0.52)'
      ctx.lineWidth = edge
      ctx.beginPath()
      ctx.moveTo(b.nose * 0.91, 0.025)
      ctx.lineTo(b.nose * 0.99, 0.03)
      ctx.stroke()
    },
  }
}

const REEF_SPECIES: readonly Species[] = [
  reefFish('swordtail', '红剑尾鱼', '细长的尾鳍像一把红色小剑', ['#dc2626', '#f97316', '#fed7aa', '#7f1d1d'], 'lateral', 'long', 'middle', [28, 40], [38, 54], 'dart'),
  reefFish('guppy', '孔雀鱼', '尾鳍像一把彩色小扇子', ['#0ea5e9', '#22d3ee', '#fef08a', '#ec4899'], 'patch', 'round', 'upper', [18, 26], [34, 48], 'dart'),
  reefFish('molly', '玛丽鱼', '圆润温顺，喜欢成群散步', ['#334155', '#64748b', '#e2e8f0', '#f97316'], 'fade', 'round', 'middle', [24, 34], [26, 38]),
  reefFish('moonfish', '月光鱼', '腹部像铺了一层月光', ['#f472b6', '#fb7185', '#fff1f2', '#c084fc'], 'fade', 'disk', 'middle', [24, 34], [26, 38]),
  reefFish('tiger-barb', '虎皮鱼', '黑条纹像迷你老虎', ['#fbbf24', '#f59e0b', '#fef3c7', '#1f2937'], 'bands', 'deep', 'middle', [24, 34], [38, 54], 'dart'),
  reefFish('rosy-barb', '玫瑰鲫', '银粉色鳞片会轻轻闪光', ['#fb7185', '#f9a8d4', '#fff1f2', '#be123c'], 'fade', 'slim', 'middle', [30, 42], [34, 48]),
  reefFish('red-cross', '红十字鱼', '尾根有一枚醒目的红十字', ['#60a5fa', '#bfdbfe', '#f8fafc', '#dc2626'], 'patch', 'slim', 'middle', [22, 30], [38, 52], 'dart'),
  reefFish('black-skirt', '黑裙鱼', '宽大的腹鳍像一条黑裙子', ['#1e293b', '#475569', '#cbd5e1', '#111827'], 'bands', 'tall', 'middle', [26, 36], [26, 38]),
  reefFish('rummy-nose', '红鼻剪刀', '红鼻子和黑白尾纹最好认', ['#ef4444', '#e2e8f0', '#f8fafc', '#111827'], 'bands', 'slim', 'middle', [20, 28], [42, 58], 'dart'),
  reefFish('cardinal-tetra', '宝莲灯鱼', '红蓝亮线从眼前一直连到尾尖', ['#0ea5e9', '#3b82f6', '#ef4444', '#22d3ee'], 'lateral', 'slim', 'middle', [16, 23], [44, 58], 'dart'),
  reefFish('green-neon', '红绿灯鱼', '青绿亮线像水中的小霓虹', ['#14b8a6', '#22d3ee', '#fda4af', '#a7f3d0'], 'lateral', 'slim', 'middle', [15, 21], [44, 60], 'dart'),
  reefFish('emperor-tetra', '帝王灯鱼', '紫蓝身体自带高贵气质', ['#4c1d95', '#7c3aed', '#ddd6fe', '#fbbf24'], 'lateral', 'slim', 'middle', [24, 32], [34, 46]),
  reefFish('congo-tetra', '刚果美人', '橙蓝相间的鳞片像丝绸', ['#0e7490', '#22d3ee', '#fde68a', '#f97316'], 'stripes', 'long', 'middle', [32, 46], [36, 50]),
  reefFish('electric-rainbow', '电光美人', '体侧像划过一道蓝色电光', ['#1d4ed8', '#38bdf8', '#e0f2fe', '#facc15'], 'lateral', 'slim', 'upper', [32, 44], [38, 52], 'dart'),
  reefFish('turquoise-rainbow', '石美人', '青绿鳞片像被水磨亮的石头', ['#0f766e', '#2dd4bf', '#ccfbf1', '#f59e0b'], 'mesh', 'deep', 'middle', [34, 48], [30, 44]),
  reefFish('red-rainbow', '苹果美人', '鲜红的身体像一颗小苹果', ['#b91c1c', '#ef4444', '#fecaca', '#7f1d1d'], 'fade', 'deep', 'middle', [30, 42], [30, 42]),
  reefFish('threadfin-rainbow', '燕子美人', '长鱼鳍像燕子展开的翅膀', ['#f97316', '#fbbf24', '#fef3c7', '#1e293b'], 'bands', 'tall', 'upper', [26, 36], [32, 46]),
  reefFish('pearl-gourami', '珍珠马甲', '满身细点像撒了一层珍珠', ['#0f766e', '#14b8a6', '#d1fae5', '#f8fafc'], 'spots', 'tall', 'middle', [34, 46], [20, 30], 'hover'),
  reefFish('blue-gourami', '蓝曼龙', '蓝色身体上有淡淡云纹', ['#1e40af', '#60a5fa', '#dbeafe', '#1e3a8a'], 'patch', 'tall', 'middle', [34, 48], [20, 30], 'hover'),
  reefFish('gold-gourami', '金曼龙', '金色鳞片搭配细小斑点', ['#b45309', '#fbbf24', '#fef3c7', '#78350f'], 'spots', 'tall', 'middle', [34, 48], [20, 30], 'hover'),
  reefFish('kissing-gourami', '接吻鱼', '嘟着嘴，像一直在找同伴亲亲', ['#f472b6', '#f9a8d4', '#fff1f2', '#db2777'], 'fade', 'deep', 'middle', [32, 44], [18, 28], 'hover'),
  reefFish('halfmoon-betta', '半月斗鱼', '展开尾鳍像一弯彩色月亮', ['#312e81', '#6366f1', '#c7d2fe', '#ec4899'], 'fade', 'tall', 'middle', [28, 40], [18, 28], 'hover'),
  reefFish('crowntail-betta', '狮王斗鱼', '鳍条像王冠一样向外伸展', ['#7f1d1d', '#dc2626', '#fecaca', '#fbbf24'], 'stripes', 'tall', 'middle', [28, 40], [18, 28], 'hover'),
  reefFish('oscar', '地图鱼', '橙黑花纹像一张小地图', ['#111827', '#374151', '#d1d5db', '#f97316'], 'patch', 'deep', 'lower', [48, 66], [20, 30]),
  reefFish('red-devil', '菠萝鱼', '橙红身体上长着细碎亮点', ['#c2410c', '#f97316', '#ffedd5', '#fde68a'], 'spots', 'deep', 'lower', [38, 54], [22, 34]),
  reefFish('red-jewel', '红宝石鱼', '红色鳞片间藏着宝石般的亮点', ['#991b1b', '#dc2626', '#fecaca', '#67e8f9'], 'spots', 'round', 'lower', [30, 42], [24, 36]),
  reefFish('blue-jewel', '蓝宝石鱼', '蓝绿亮片像沉在水里的宝石', ['#1e3a8a', '#2563eb', '#bfdbfe', '#67e8f9'], 'spots', 'round', 'lower', [30, 42], [24, 36]),
  reefFish('firemouth', '火口鱼', '喉部鲜红，像含着一团火', ['#475569', '#94a3b8', '#e2e8f0', '#dc2626'], 'fade', 'deep', 'lower', [36, 50], [24, 36]),
  reefFish('discus', '七彩神仙', '圆盘身体布满彩色涟漪', ['#0e7490', '#f97316', '#fde68a', '#164e63'], 'stripes', 'disk', 'middle', [42, 58], [18, 28], 'hover'),
  reefFish('altum-angelfish', '埃及神仙', '高高伸展的鱼鳍像水中风帆', ['#64748b', '#e2e8f0', '#f8fafc', '#1e293b'], 'bands', 'tall', 'middle', [38, 54], [18, 28], 'hover'),
  reefFish('german-ram', '金波子', '金黄身体配一枚黑色眼斑', ['#d97706', '#fbbf24', '#fef3c7', '#1f2937'], 'mask', 'deep', 'lower', [24, 34], [20, 30], 'hover'),
  reefFish('bolivian-ram', '荷兰凤凰', '红蓝鱼鳍配柔和的金色身体', ['#b45309', '#f59e0b', '#fef3c7', '#dc2626'], 'mask', 'tall', 'lower', [26, 36], [20, 30], 'hover'),
  reefFish('cockatoo-cichlid', '阿卡西短鲷', '高高背鳍像凤头鹦鹉的羽冠', ['#d97706', '#fbbf24', '#fef3c7', '#1d4ed8'], 'bands', 'tall', 'lower', [24, 34], [22, 32], 'hover'),
  reefFish('red-tail-shark', '红尾皇冠', '深色身体配一条鲜红尾鳍', ['#111827', '#1f2937', '#64748b', '#dc2626'], 'fade', 'slim', 'floor', [38, 54], [28, 42], 'bottom'),
  reefFish('flowerhorn', '罗汉鱼', '高高额头和玫红花斑很有辨识度', ['#9d174d', '#f472b6', '#fbcfe8', '#1d4ed8'], 'patch', 'deep', 'lower', [42, 58], [20, 30]),
  reefFish('blood-parrot', '血鹦鹉', '圆滚滚的橙红身体像小元宝', ['#c2410c', '#f97316', '#ffedd5', '#fbbf24'], 'fade', 'round', 'middle', [34, 48], [20, 30], 'hover'),
  reefFish('silver-arowana', '银龙鱼', '银色长身像一条游动的缎带', ['#475569', '#cbd5e1', '#f8fafc', '#fbbf24'], 'mesh', 'long', 'upper', [72, 104], [30, 46], 'glide'),
  reefFish('spotted-arowana', '星点龙鱼', '金色鳞片上点缀着星光', ['#78350f', '#d97706', '#fef3c7', '#fff7ed'], 'spots', 'long', 'upper', [68, 96], [28, 42], 'glide'),
  reefFish('dinosaur-bichir', '虎斑恐龙', '古老的外形像迷你水生恐龙', ['#365314', '#4d7c0f', '#d9f99d', '#1a2e05'], 'bands', 'long', 'floor', [64, 92], [18, 28], 'bottom'),
  reefFish('queen-angelfish', '女王神仙', '蓝绿身体像披着女王披风', ['#1e40af', '#0ea5e9', '#a7f3d0', '#facc15'], 'mask', 'disk', 'middle', [42, 58], [24, 36]),
  reefFish('blue-face-angelfish', '蓝面神仙', '蓝色脸庞配黄色尾鳍', ['#1e3a8a', '#3b82f6', '#bfdbfe', '#facc15'], 'mask', 'disk', 'middle', [40, 56], [24, 36]),
  reefFish('emperor-angelfish', '皇帝神仙', '黄蓝条纹像华丽的皇袍', ['#1e3a8a', '#2563eb', '#dbeafe', '#facc15'], 'stripes', 'disk', 'middle', [42, 58], [24, 36]),
  reefFish('flame-angelfish', '火焰神仙', '橙红身体像一团海底火焰', ['#c2410c', '#f97316', '#ffedd5', '#1e3a8a'], 'bands', 'deep', 'lower', [28, 40], [24, 36], 'hover'),
  reefFish('purple-angelfish', '紫神仙', '深紫身体带一圈金黄边缘', ['#4c1d95', '#7c3aed', '#ede9fe', '#facc15'], 'fade', 'disk', 'middle', [34, 48], [22, 34], 'hover'),
  reefFish('powder-blue-tang', '粉蓝吊', '粉蓝身体像柔和的水彩色块', ['#0369a1', '#7dd3fc', '#e0f2fe', '#facc15'], 'mask', 'deep', 'middle', [38, 52], [32, 46]),
  reefFish('yellow-tang', '黄吊', '鲜黄身体像一缕海底阳光', ['#ca8a04', '#facc15', '#fef9c3', '#f59e0b'], 'fade', 'deep', 'middle', [36, 50], [32, 46]),
  reefFish('naso-tang', '天狗吊', '长长额头和鲜艳尾柄很有特点', ['#334155', '#64748b', '#e2e8f0', '#f97316'], 'mask', 'long', 'middle', [48, 68], [30, 44]),
  reefFish('convict-tang', '斑马吊', '细密黑条纹像水中的斑马', ['#64748b', '#e2e8f0', '#f8fafc', '#1f2937'], 'bands', 'deep', 'middle', [34, 48], [32, 46]),
  reefFish('foxface', '狐狸鱼', '尖尖长脸像小狐狸', ['#a16207', '#facc15', '#fef9c3', '#111827'], 'mask', 'deep', 'lower', [34, 48], [24, 36], 'hover'),
  reefFish('raccoon-butterfly', '人字蝶', '黑白眼罩像小浣熊', ['#ca8a04', '#facc15', '#fef9c3', '#1f2937'], 'mask', 'deep', 'middle', [30, 42], [26, 38], 'hover'),
  reefFish('moon-butterfly', '月光蝶', '银白身体像披着柔和月光', ['#475569', '#cbd5e1', '#f8fafc', '#1e293b'], 'bands', 'disk', 'middle', [32, 44], [26, 38], 'hover'),
  reefFish('bannerfish', '黑白关刀', '长长背鳍像一面黑白旗帜', ['#64748b', '#f8fafc', '#ffffff', '#111827'], 'bands', 'tall', 'upper', [36, 52], [26, 38], 'glide'),
  reefFish('golden-butterfly', '黄金蝶', '金黄鳞片配淡蓝细纹', ['#b45309', '#fbbf24', '#fef3c7', '#0ea5e9'], 'mesh', 'deep', 'middle', [30, 42], [26, 38], 'hover'),
  reefFish('firefish', '雷达鱼', '白身红尾，背鳍像小雷达', ['#94a3b8', '#f8fafc', '#fff7ed', '#f97316'], 'fade', 'slim', 'lower', [24, 34], [30, 44], 'hover'),
  reefFish('purple-firefish', '紫雷达', '紫色尾鳍像一朵小火苗', ['#f8fafc', '#ede9fe', '#fdf4ff', '#7c3aed'], 'fade', 'slim', 'lower', [24, 34], [30, 44], 'hover'),
  reefFish('strawberry-basslet', '草莓鱼', '紫红色身体像一颗小草莓', ['#9d174d', '#ec4899', '#fbcfe8', '#6b21a8'], 'spots', 'round', 'lower', [22, 30], [24, 36], 'hover'),
  reefFish('bicolor-basslet', '双色草莓', '一半紫色一半金黄的撞色外衣', ['#6b21a8', '#9333ea', '#facc15', '#f97316'], 'saddle', 'round', 'lower', [24, 34], [24, 36], 'hover'),
  reefFish('royal-gramma', '皇家丝鲈', '紫黄拼接像皇家礼服', ['#4c1d95', '#7c3aed', '#facc15', '#fbbf24'], 'saddle', 'slim', 'lower', [26, 36], [24, 36], 'hover'),
  reefFish('anthias', '紫印鱼', '粉橙身体带着淡紫印记', ['#c2410c', '#fb7185', '#ffe4e6', '#a855f7'], 'patch', 'slim', 'upper', [26, 38], [34, 48]),
  reefFish('yellowtail-damsel', '黄尾蓝魔', '蓝色身体拖着明亮黄尾巴', ['#1d4ed8', '#2563eb', '#93c5fd', '#facc15'], 'fade', 'round', 'middle', [22, 30], [34, 48], 'dart'),
  reefFish('azure-damsel', '青魔', '青蓝身体像一小段清澈海水', ['#0e7490', '#06b6d4', '#a5f3fc', '#22d3ee'], 'fade', 'round', 'middle', [22, 30], [34, 48], 'dart'),
  reefFish('domino-damsel', '三间雀', '黑底白点像多米诺骨牌', ['#111827', '#1f2937', '#64748b', '#f8fafc'], 'spots', 'deep', 'middle', [24, 34], [30, 44], 'dart'),
  reefFish('ocellaris-clown', '公子小丑', '三道白纹是最经典的海底装扮', ['#ea580c', '#f97316', '#fdba74', '#f8fafc'], 'bands', 'round', 'lower', [26, 36], [34, 48]),
  reefFish('tomato-clown', '番茄小丑', '橙红身体像熟透的小番茄', ['#b91c1c', '#ef4444', '#fecaca', '#f8fafc'], 'mask', 'round', 'lower', [28, 38], [32, 46]),
  reefFish('maroon-clown', '透红小丑', '深红身体配金色条纹', ['#7f1d1d', '#b91c1c', '#fca5a5', '#facc15'], 'bands', 'deep', 'lower', [30, 42], [30, 44]),
  reefFish('black-clown', '黑白小丑', '黑白配色像海底的小熊猫', ['#111827', '#1f2937', '#64748b', '#f8fafc'], 'bands', 'round', 'lower', [26, 36], [32, 46]),
]

export const SPECIES: readonly Species[] = [
  {
    id: 'clownfish',
    name: '小丑鱼',
    fact: '住在海葵里，游起来一扭一扭',
    size: [26, 36],
    speed: [40, 55],
    zone: 'lower',
    style: 'cruise',
    tailHz: 3.4,
    mouth: [0.44, 0.03],
    halfHeight: 0.32,
    draw(ctx, p) {
      const ink = '#1d1d1f'
      const fin = '#ff8a24'
      const edge = 1.3 * p.px
      ctx.beginPath()
      ctx.moveTo(-0.24, -0.12)
      ctx.quadraticCurveTo(-0.2, -0.36, -0.04, -0.3)
      ctx.quadraticCurveTo(0.08, -0.38, 0.18, -0.18)
      ctx.closePath()
      paint(ctx, fin, ink, edge)
      ctx.beginPath()
      ctx.moveTo(-0.2, 0.12)
      ctx.quadraticCurveTo(-0.14, 0.34, 0.02, 0.18)
      ctx.closePath()
      paint(ctx, fin, ink, edge)
      tailFin(ctx, -0.26, 'round', 0.25, p.wag * 0.45, fin, ink, edge)
      body(ctx, clownBody)
      paint(ctx, vertical(ctx, 'clownfish', -0.23, 0.21, [[0, '#ff7410'], [1, '#ffab55']]))
      clipped(ctx, () => body(ctx, clownBody), () => {
        ctx.fillStyle = '#ffffff'
        ctx.strokeStyle = ink
        ctx.lineWidth = edge * 1.6
        for (const [x, w] of [[0.21, 0.07], [-0.03, 0.075], [-0.24, 0.045]]) {
          oval(ctx, x, 0, w, 0.3)
          ctx.fill()
          ctx.stroke()
        }
      })
      oval(ctx, 0.06, 0.07, 0.085, 0.045, 0.6 + p.wag * 0.3)
      paint(ctx, fin, ink, edge)
      eye(ctx, 0.31, -0.05, 0.055)
    },
  },
  {
    id: 'blue-tang',
    name: '蓝倒吊',
    fact: '尾柄上藏着锋利的骨刺',
    size: [36, 50],
    speed: [45, 62],
    zone: 'middle',
    style: 'cruise',
    tailHz: 2.4,
    mouth: [0.43, 0],
    halfHeight: 0.38,
    draw(ctx, p) {
      const ink = '#0b1020'
      const blue = '#2563eb'
      const edge = 1.2 * p.px
      ctx.beginPath()
      ctx.moveTo(0.24, -0.2)
      ctx.quadraticCurveTo(0.02, -0.38, -0.3, -0.1)
      ctx.lineTo(-0.26, -0.04)
      ctx.closePath()
      paint(ctx, blue, ink, edge)
      ctx.beginPath()
      ctx.moveTo(0.16, 0.2)
      ctx.quadraticCurveTo(-0.04, 0.36, -0.3, 0.1)
      ctx.lineTo(-0.26, 0.04)
      ctx.closePath()
      paint(ctx, blue, ink, edge)
      tailFin(ctx, -0.3, 'lunate', 0.22, p.wag * 0.35, '#ffd21f', ink, edge)
      body(ctx, tangBody)
      paint(ctx, vertical(ctx, 'blue-tang', -0.26, 0.24, [[0, '#1d4ed8'], [1, '#4f8ff7']]))
      clipped(ctx, () => body(ctx, tangBody), () => {
        ctx.strokeStyle = ink
        ctx.lineWidth = 0.07
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(0.26, -0.12)
        ctx.bezierCurveTo(0.12, -0.25, -0.16, -0.22, -0.32, -0.02)
        ctx.stroke()
        oval(ctx, -0.04, 0.03, 0.15, 0.075, -0.15)
        paint(ctx, ink)
        oval(ctx, -0.03, 0.035, 0.085, 0.035, -0.15)
        paint(ctx, '#3b7cf3')
      })
      oval(ctx, 0.12, 0.08, 0.09, 0.04, 0.5 + p.wag * 0.3)
      paint(ctx, '#ffd21f')
      eye(ctx, 0.3, -0.06, 0.05)
    },
  },
  {
    id: 'angelfish',
    name: '神仙鱼',
    fact: '拖着长长的背鳍和臀鳍',
    size: [42, 56],
    speed: [26, 36],
    zone: 'middle',
    style: 'glide',
    tailHz: 1.4,
    mouth: [0.32, 0],
    halfHeight: 0.85,
    draw(ctx, p) {
      const sway = Math.sin(p.phase * 0.5) * 0.05
      const finFill = 'rgba(226, 232, 240, 0.78)'
      const dorsal = () => {
        ctx.beginPath()
        ctx.moveTo(0.16, -0.22)
        ctx.quadraticCurveTo(-0.02, -0.6, -0.36 + sway, -0.82)
        ctx.quadraticCurveTo(-0.2, -0.42, -0.16, -0.1)
        ctx.closePath()
      }
      const anal = () => {
        ctx.beginPath()
        ctx.moveTo(0.12, 0.22)
        ctx.quadraticCurveTo(-0.02, 0.6, -0.36 - sway, 0.82)
        ctx.quadraticCurveTo(-0.2, 0.42, -0.16, 0.1)
        ctx.closePath()
      }
      for (const fin of [dorsal, anal]) {
        fin()
        paint(ctx, finFill)
        clipped(ctx, fin, () => {
          ctx.fillStyle = 'rgba(17, 24, 39, 0.55)'
          ctx.fillRect(-0.045, -1, 0.09, 2)
        })
      }
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.9)'
      ctx.lineWidth = 1.2 * p.px
      ctx.beginPath()
      ctx.moveTo(0.14, 0.18)
      ctx.quadraticCurveTo(0.1, 0.5, -0.04 - sway, 0.8)
      ctx.stroke()
      tailFin(ctx, -0.17, 'round', 0.22, p.wag * 0.3, finFill)
      body(ctx, angelBody)
      paint(ctx, vertical(ctx, 'angelfish', -0.27, 0.27, [[0, '#f8fafc'], [1, '#cbd5e1']]))
      clipped(ctx, () => body(ctx, angelBody), () => {
        ctx.fillStyle = 'rgba(17, 24, 39, 0.85)'
        for (const [x, w] of [[0.2, 0.03], [0, 0.045], [-0.15, 0.03]]) ctx.fillRect(x - w, -0.4, w * 2, 0.8)
      })
      eye(ctx, 0.21, -0.07, 0.045, '#9b1c1c')
    },
  },
  {
    id: 'butterflyfish',
    name: '蝴蝶鱼',
    fact: '尾巴附近的黑点是假眼睛',
    size: [28, 38],
    speed: [32, 44],
    zone: 'middle',
    style: 'hover',
    tailHz: 2.6,
    mouth: [0.5, -0.01],
    halfHeight: 0.38,
    bob: 0.015,
    draw(ctx, p) {
      const ink = '#111827'
      const edge = 1.1 * p.px
      ctx.beginPath()
      ctx.moveTo(0.18, -0.22)
      ctx.quadraticCurveTo(-0.08, -0.42, -0.3, -0.12)
      ctx.lineTo(-0.25, -0.04)
      ctx.closePath()
      paint(ctx, '#ffd60a', ink, edge)
      ctx.beginPath()
      ctx.moveTo(0.1, 0.22)
      ctx.quadraticCurveTo(-0.1, 0.38, -0.3, 0.12)
      ctx.lineTo(-0.25, 0.04)
      ctx.closePath()
      paint(ctx, '#ffd60a', ink, edge)
      tailFin(ctx, -0.26, 'round', 0.2, p.wag * 0.4, 'rgba(255, 236, 153, 0.85)')
      poly(ctx, [0.34, -0.05, 0.5, -0.025, 0.5, 0.005, 0.34, 0.03])
      paint(ctx, '#f5f5f4')
      body(ctx, butterflyBody)
      paint(ctx, vertical(ctx, 'butterflyfish', -0.27, 0.25, [[0, '#ffe14d'], [1, '#ffc300']]))
      clipped(ctx, () => body(ctx, butterflyBody), () => {
        ctx.fillStyle = '#fafaf9'
        ctx.fillRect(0.21, -0.4, 0.3, 0.8)
        ctx.fillStyle = ink
        ctx.fillRect(0.235, -0.4, 0.06, 0.8)
      })
      circle(ctx, -0.14, -0.12, 0.06)
      paint(ctx, ink, '#ffffff', 2 * p.px)
      oval(ctx, 0.08, 0.08, 0.08, 0.035, 0.5 + p.wag * 0.3)
      paint(ctx, 'rgba(255, 255, 255, 0.8)')
      dot(ctx, 0.265, -0.06, 0.03, '#000000')
    },
  },
  {
    id: 'triggerfish',
    name: '毕加索炮弹鱼',
    fact: '身上的花纹像一幅抽象画',
    size: [32, 44],
    speed: [30, 42],
    zone: 'lower',
    style: 'cruise',
    tailHz: 1.6,
    mouth: [0.44, 0.03],
    halfHeight: 0.38,
    draw(ctx, p) {
      const ripple = Math.sin(p.phase * 1.3) * 0.03
      const finFill = 'rgba(214, 196, 160, 0.9)'
      ctx.beginPath()
      ctx.moveTo(0.02, -0.22)
      ctx.quadraticCurveTo(-0.1, -0.38 + ripple, -0.25, -0.16 - ripple)
      ctx.lineTo(-0.24, -0.07)
      ctx.closePath()
      paint(ctx, finFill)
      ctx.beginPath()
      ctx.moveTo(0.02, 0.22)
      ctx.quadraticCurveTo(-0.1, 0.38 - ripple, -0.25, 0.16 + ripple)
      ctx.lineTo(-0.24, 0.07)
      ctx.closePath()
      paint(ctx, finFill)
      tailFin(ctx, -0.26, 'round', 0.18, p.wag * 0.15, '#cdb991')
      body(ctx, triggerBody)
      paint(ctx, vertical(ctx, 'triggerfish', -0.25, 0.24, [[0, '#d6c39a'], [0.55, '#efe6d2'], [1, '#ffffff']]))
      clipped(ctx, () => body(ctx, triggerBody), () => {
        poly(ctx, [0.2, 0, 0.09, 0.3, -0.02, 0.3, 0.1, -0.02])
        paint(ctx, '#1f2937')
        poly(ctx, [-0.06, -0.06, -0.3, -0.14, -0.3, 0.13, -0.08, 0.15])
        paint(ctx, '#433d35')
        ctx.lineCap = 'round'
        ctx.strokeStyle = '#f5f0e6'
        ctx.lineWidth = 0.018
        ctx.beginPath()
        for (const x of [-0.1, -0.16, -0.22]) {
          ctx.moveTo(x, 0.13)
          ctx.lineTo(x - 0.06, -0.08)
        }
        ctx.stroke()
        ctx.strokeStyle = '#3b82f6'
        ctx.lineWidth = 0.016
        ctx.beginPath()
        ctx.moveTo(0.14, -0.13)
        ctx.lineTo(0.38, -0.06)
        ctx.moveTo(0.16, -0.06)
        ctx.lineTo(0.42, -0.01)
        ctx.moveTo(0.14, 0)
        ctx.lineTo(0.4, 0.05)
        ctx.stroke()
        ctx.strokeStyle = '#f59e0b'
        ctx.lineWidth = 0.02
        ctx.beginPath()
        ctx.moveTo(0.42, 0.06)
        ctx.lineTo(0.12, 0.1)
        ctx.stroke()
      })
      oval(ctx, 0.43, 0.03, 0.03, 0.022)
      paint(ctx, '#f59e0b')
      eye(ctx, 0.12, -0.1, 0.045, '#1d4ed8')
    },
  },
  {
    id: 'goldfish',
    name: '金鱼',
    fact: '双尾像一条飘逸的裙摆',
    size: [34, 46],
    speed: [20, 30],
    zone: 'upper',
    style: 'glide',
    tailHz: 1.5,
    mouth: [0.34, 0.02],
    halfHeight: 0.45,
    draw(ctx, p) {
      const lagNear = Math.sin(p.phase - 0.6) * 0.06
      const lagFar = Math.sin(p.phase - 1.3) * 0.1
      for (const side of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(-0.05, 0)
        ctx.quadraticCurveTo(-0.25, side * 0.36 + lagNear, -0.64, side * 0.34 + lagFar)
        ctx.quadraticCurveTo(-0.5, side * 0.16 + lagFar * 0.6, -0.58, side * 0.04 + lagFar * 0.4)
        ctx.quadraticCurveTo(-0.3, side * 0.06 + lagNear * 0.5, -0.05, 0)
        ctx.closePath()
        paint(ctx, 'rgba(255, 112, 40, 0.72)')
      }
      ctx.beginPath()
      ctx.moveTo(0.18, -0.22)
      ctx.quadraticCurveTo(0.05, -0.5, -0.14 + lagNear, -0.44)
      ctx.quadraticCurveTo(-0.06, -0.28, -0.04, -0.2)
      ctx.closePath()
      paint(ctx, 'rgba(255, 112, 40, 0.8)')
      body(ctx, goldBody)
      paint(ctx, vertical(ctx, 'goldfish', -0.24, 0.25, [[0, '#ff6a14'], [0.6, '#ff9a3c'], [1, '#ffe1b8']]))
      oval(ctx, 0.12, 0.13, 0.07, 0.035, 0.7 + p.wag * 0.3)
      paint(ctx, 'rgba(255, 140, 60, 0.75)')
      eye(ctx, 0.21, -0.05, 0.06)
    },
  },
  {
    id: 'betta',
    name: '斗鱼',
    fact: '大尾巴展开像一把扇子',
    size: [32, 42],
    speed: [16, 26],
    zone: 'upper',
    style: 'hover',
    tailHz: 1.2,
    mouth: [0.42, 0],
    halfHeight: 0.45,
    bob: 0.02,
    draw(ctx, p) {
      const fins = radial(ctx, 'betta-fins', -0.04, 0, 0.62, [[0, '#e11d48'], [0.55, '#be123c'], [1, '#4c1d95']])
      const wave = Math.sin(p.phase * 0.9) * 0.04
      ctx.beginPath()
      ctx.moveTo(-0.02, -0.07)
      const steps = 10
      for (let i = 0; i <= steps; i++) {
        const a = Math.PI + 1.05 - (2.1 * i) / steps
        const r = 0.55 + Math.sin(p.phase * 0.9 - i * 0.8) * 0.035
        ctx.lineTo(-0.04 + Math.cos(a) * r, Math.sin(a) * r * 0.82)
      }
      ctx.lineTo(-0.02, 0.07)
      ctx.closePath()
      paint(ctx, fins)
      ctx.beginPath()
      ctx.moveTo(0.2, -0.09)
      ctx.quadraticCurveTo(0, -0.3, -0.3, -0.38 + wave)
      ctx.quadraticCurveTo(-0.12, -0.16, -0.04, -0.07)
      ctx.closePath()
      paint(ctx, fins)
      ctx.beginPath()
      ctx.moveTo(0.24, 0.08)
      ctx.quadraticCurveTo(0, 0.34, -0.34, 0.42 - wave)
      ctx.quadraticCurveTo(-0.12, 0.18, -0.04, 0.07)
      ctx.closePath()
      paint(ctx, fins)
      body(ctx, bettaBody)
      paint(ctx, vertical(ctx, 'betta', -0.1, 0.1, [[0, '#9f1239'], [0.5, '#e11d48'], [1, '#f43f5e']]))
      clipped(ctx, () => body(ctx, bettaBody), () => {
        oval(ctx, 0.12, -0.04, 0.2, 0.05)
        paint(ctx, 'rgba(99, 102, 241, 0.35)')
      })
      eye(ctx, 0.32, -0.02, 0.035)
    },
  },
  {
    id: 'lionfish',
    name: '狮子鱼',
    fact: '鳍棘有毒，看看就好',
    size: [40, 54],
    speed: [16, 26],
    zone: 'lower',
    style: 'hover',
    tailHz: 1.1,
    mouth: [0.43, 0.02],
    halfHeight: 0.6,
    bob: 0.012,
    draw(ctx, p) {
      const fan = Math.sin(p.phase * 0.5) * 0.1
      for (let i = 0; i < 6; i++) {
        ctx.save()
        ctx.translate(0.08, 0.06)
        ctx.rotate(1.75 + i * 0.2 + fan)
        oval(ctx, 0.24, 0, 0.25, 0.028)
        paint(ctx, 'rgba(255, 237, 213, 0.6)', 'rgba(185, 28, 28, 0.65)', p.px)
        ctx.restore()
      }
      poly(ctx, [0.24, -0.13, 0.16, -0.45, -0.28, -0.3, -0.25, -0.1])
      paint(ctx, 'rgba(254, 202, 202, 0.25)')
      ctx.lineCap = 'round'
      ctx.lineWidth = 1.6 * p.px
      for (let i = 0; i < 11; i++) {
        const x = 0.22 - i * 0.042
        const h = 0.44 - Math.abs(i - 3) * 0.03
        ctx.strokeStyle = i % 2 === 0 ? '#fff1f2' : '#b91c1c'
        ctx.beginPath()
        ctx.moveTo(x, -0.12)
        ctx.lineTo(x - 0.08, -0.12 - h)
        ctx.stroke()
      }
      tailFin(ctx, -0.3, 'round', 0.2, p.wag * 0.3, 'rgba(254, 226, 226, 0.75)', '#b91c1c', p.px)
      body(ctx, lionBody)
      paint(ctx, vertical(ctx, 'lionfish', -0.16, 0.15, [[0, '#c2410c'], [1, '#fde2d0']]))
      clipped(ctx, () => body(ctx, lionBody), () => {
        ctx.fillStyle = '#7f1d1d'
        for (let x = 0.36; x > -0.32; x -= 0.075) {
          ctx.save()
          ctx.translate(x, 0)
          ctx.rotate(0.15)
          ctx.fillRect(-0.016, -0.3, 0.032, 0.6)
          ctx.restore()
        }
      })
      ctx.strokeStyle = '#fde2d0'
      ctx.lineWidth = 1.4 * p.px
      ctx.beginPath()
      ctx.moveTo(0.3, -0.1)
      ctx.lineTo(0.33, -0.2)
      ctx.stroke()
      eye(ctx, 0.3, -0.05, 0.045, '#7f1d1d')
    },
  },
  {
    id: 'sunfish',
    name: '翻车鱼',
    fact: '没有尾巴，靠背鳍和臀鳍划水',
    size: [72, 100],
    speed: [14, 22],
    zone: 'middle',
    style: 'glide',
    tailHz: 0.6,
    mouth: [0.43, 0.03],
    halfHeight: 0.75,
    draw(ctx, p) {
      const flap = Math.sin(p.phase) * 0.35
      for (const side of [-1, 1]) {
        ctx.save()
        ctx.translate(-0.12, side * 0.26)
        ctx.rotate(side * flap)
        ctx.beginPath()
        ctx.moveTo(0.09, -side * 0.02)
        ctx.quadraticCurveTo(0.05, side * 0.3, -0.07, side * 0.5)
        ctx.quadraticCurveTo(-0.13, side * 0.22, -0.11, -side * 0.02)
        ctx.closePath()
        paint(ctx, '#7b8a99')
        ctx.restore()
      }
      ctx.fillStyle = '#8796a5'
      oval(ctx, -0.3, 0, 0.09, 0.27)
      ctx.fill()
      for (let i = 0; i < 5; i++) {
        circle(ctx, -0.37, -0.2 + i * 0.1, 0.045)
        ctx.fill()
      }
      const disc = () => oval(ctx, 0.05, 0, 0.38, 0.32)
      disc()
      paint(ctx, vertical(ctx, 'sunfish', -0.32, 0.32, [[0, '#8e9caa'], [0.6, '#c3ccd5'], [1, '#e6ebef']]))
      clipped(ctx, disc, () => {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.18)'
        for (const [x, y, r] of [[-0.1, -0.12, 0.06], [0.08, 0.1, 0.05], [-0.18, 0.12, 0.04], [0.16, -0.18, 0.04]]) {
          circle(ctx, x, y, r)
          ctx.fill()
        }
      })
      circle(ctx, 0.42, 0.03, 0.022)
      paint(ctx, '#5b6773')
      circle(ctx, 0.42, 0.03, 0.011)
      paint(ctx, '#2d3640')
      oval(ctx, 0.16, 0.02, 0.06, 0.03, 0.3 + p.wag * 0.2)
      paint(ctx, '#7b8a99')
      eye(ctx, 0.28, -0.08, 0.04)
    },
  },
  {
    id: 'boxfish',
    name: '箱鲀',
    fact: '全身裹着硬壳，像个小盒子',
    size: [26, 36],
    speed: [18, 26],
    zone: 'middle',
    style: 'hover',
    tailHz: 3.2,
    mouth: [0.37, 0.06],
    halfHeight: 0.3,
    bob: 0.02,
    draw(ctx, p) {
      const buzz = Math.sin(p.phase * 2.5) * 0.3
      const shell = () => {
        ctx.beginPath()
        ctx.roundRect(-0.28, -0.2, 0.62, 0.4, 0.12)
      }
      tailFin(ctx, -0.27, 'round', 0.2, p.wag * 0.25, '#facc15', '#a16207', p.px)
      for (const side of [-1, 1]) {
        ctx.save()
        ctx.translate(-0.16, side * 0.18)
        ctx.rotate(side * (0.6 - buzz))
        oval(ctx, -0.05, 0, 0.06, 0.03)
        paint(ctx, 'rgba(250, 204, 21, 0.85)')
        ctx.restore()
      }
      shell()
      paint(ctx, vertical(ctx, 'boxfish', -0.2, 0.2, [[0, '#fde047'], [1, '#f5b700']]))
      clipped(ctx, shell, () => {
        ctx.fillStyle = '#1f2937'
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 5; col++) {
            circle(ctx, -0.22 + col * 0.13 + (row % 2) * 0.065, -0.12 + row * 0.12, 0.026)
            ctx.fill()
          }
        }
      })
      oval(ctx, 0.35, 0.06, 0.03, 0.025)
      paint(ctx, '#f59e0b')
      ctx.save()
      ctx.translate(0.06, 0.05)
      ctx.rotate(1 + buzz)
      oval(ctx, -0.05, 0, 0.06, 0.025)
      paint(ctx, 'rgba(255, 255, 255, 0.65)')
      ctx.restore()
      eye(ctx, 0.2, -0.07, 0.05)
    },
  },
  {
    id: 'pufferfish',
    name: '河豚',
    fact: '一紧张就鼓成刺球',
    size: [30, 42],
    speed: [20, 30],
    zone: 'middle',
    style: 'hover',
    tailHz: 2.6,
    mouth: [0.36, 0.04],
    halfHeight: 0.42,
    bob: 0.02,
    puffs: true,
    draw(ctx, p) {
      const cx = 0.03
      const rx = 0.3 * (1 + p.puff * 0.22)
      const ry = 0.23 * (1 + p.puff * 0.6)
      const shape = () => oval(ctx, cx, 0, rx, ry)
      tailFin(ctx, cx - rx + 0.03, 'round', 0.17, p.wag * 0.45, '#c9a66b')
      oval(ctx, cx - rx * 0.45, -ry * 0.92, 0.05, 0.03, 0.5)
      paint(ctx, '#c9a66b')
      oval(ctx, cx - rx * 0.45, ry * 0.92, 0.05, 0.03, -0.5)
      paint(ctx, '#c9a66b')
      if (p.puff > 0.05) {
        ctx.strokeStyle = '#7c5c2e'
        ctx.lineWidth = 1.2 * p.px
        ctx.beginPath()
        for (let i = 0; i < 22; i++) {
          const c = Math.cos((i / 22) * TAU)
          const s = Math.sin((i / 22) * TAU)
          ctx.moveTo(cx + c * rx * 0.96, s * ry * 0.96)
          ctx.lineTo(cx + c * (rx + 0.07 * p.puff), s * (ry + 0.07 * p.puff))
        }
        ctx.stroke()
      }
      shape()
      paint(ctx, vertical(ctx, 'pufferfish', -0.37, 0.37, [[0, '#a88650'], [0.5, '#d9c08f'], [0.56, '#f6f0e2'], [1, '#fbf8f1']]))
      clipped(ctx, shape, () => {
        ctx.fillStyle = 'rgba(92, 64, 28, 0.75)'
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 5; col++) {
            circle(ctx, cx - rx * 0.6 + col * rx * 0.3 + (row % 2) * rx * 0.15, -ry * 0.62 + row * ry * 0.24, 0.022)
            ctx.fill()
          }
        }
      })
      oval(ctx, cx + rx * 0.35, ry * 0.2, 0.06, 0.035, 0.7 + p.wag * 0.4)
      paint(ctx, '#e8d5a8')
      oval(ctx, cx + rx - 0.005, 0.04, 0.028, 0.024)
      paint(ctx, '#7c5c2e')
      eye(ctx, cx + rx * 0.55, -ry * 0.35, 0.06, '#365314')
    },
  },
  {
    id: 'humphead-wrasse',
    name: '苏眉',
    fact: '额头上鼓着一个大包',
    size: [58, 78],
    speed: [24, 34],
    zone: 'middle',
    style: 'cruise',
    tailHz: 1.1,
    mouth: [0.48, 0.06],
    halfHeight: 0.38,
    draw(ctx, p) {
      const dark = '#1f7a6d'
      ctx.beginPath()
      ctx.moveTo(0.24, -0.2)
      ctx.quadraticCurveTo(-0.05, -0.34, -0.3, -0.12)
      ctx.lineTo(-0.28, -0.06)
      ctx.closePath()
      paint(ctx, dark)
      ctx.beginPath()
      ctx.moveTo(0.06, 0.2)
      ctx.quadraticCurveTo(-0.1, 0.32, -0.3, 0.12)
      ctx.lineTo(-0.28, 0.06)
      ctx.closePath()
      paint(ctx, dark)
      tailFin(ctx, -0.3, 'round', 0.24, p.wag * 0.3, dark)
      const skin = vertical(ctx, 'humphead-wrasse', -0.3, 0.22, [[0, '#23867a'], [1, '#93d6cb']])
      body(ctx, wrasseBody)
      paint(ctx, skin)
      oval(ctx, 0.27, -0.17, 0.14, 0.11, -0.3)
      paint(ctx, skin)
      clipped(ctx, () => body(ctx, wrasseBody), () => {
        ctx.strokeStyle = 'rgba(12, 74, 66, 0.35)'
        ctx.lineWidth = p.px
        ctx.beginPath()
        for (let i = 0; i < 6; i++) {
          for (let j = 0; j < 3; j++) {
            const x = 0.1 - i * 0.07
            const y = -0.12 + j * 0.09
            ctx.moveTo(x + 0.025, y)
            ctx.arc(x, y, 0.025, 0, Math.PI)
          }
        }
        ctx.stroke()
      })
      ctx.strokeStyle = 'rgba(12, 74, 66, 0.6)'
      ctx.lineWidth = 1.1 * p.px
      ctx.beginPath()
      for (let i = 0; i < 4; i++) {
        const y = -0.1 + i * 0.045
        ctx.moveTo(0.4, y)
        ctx.bezierCurveTo(0.34, y - 0.04, 0.3, y + 0.04, 0.22, y)
      }
      ctx.stroke()
      oval(ctx, 0.46, 0.06, 0.05, 0.035)
      paint(ctx, '#b7e6dc')
      eye(ctx, 0.34, -0.06, 0.035, '#0f766e')
    },
  },
  {
    id: 'shark',
    name: '鲨鱼',
    fact: '尾鳍上叶比下叶长',
    size: [84, 112],
    speed: [32, 44],
    zone: 'middle',
    style: 'cruise',
    tailHz: 0.9,
    mouth: [0.4, 0.06],
    halfHeight: 0.36,
    draw(ctx, p) {
      const grey = '#768392'
      ctx.beginPath()
      ctx.moveTo(0.1, -0.1)
      ctx.quadraticCurveTo(0, -0.18, -0.07, -0.34)
      ctx.quadraticCurveTo(-0.07, -0.18, -0.13, -0.1)
      ctx.closePath()
      paint(ctx, grey)
      poly(ctx, [-0.19, -0.06, -0.24, -0.12, -0.26, -0.05])
      paint(ctx, grey)
      poly(ctx, [-0.17, 0.06, -0.22, 0.11, -0.24, 0.05])
      paint(ctx, grey)
      tailFin(ctx, -0.33, 'shark', 0.3, p.wag * 0.35, grey)
      body(ctx, sharkBody)
      paint(ctx, vertical(ctx, 'shark', -0.12, 0.11, [[0, '#66737f'], [0.5, '#8c98a4'], [0.56, '#e5eaee'], [1, '#f3f6f8']]))
      ctx.strokeStyle = 'rgba(40, 48, 58, 0.5)'
      ctx.lineWidth = 1.1 * p.px
      ctx.beginPath()
      for (let i = 0; i < 5; i++) {
        const x = 0.24 - i * 0.028
        ctx.moveTo(x, -0.05)
        ctx.quadraticCurveTo(x - 0.015, 0, x, 0.05)
      }
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0.15, 0.06)
      ctx.quadraticCurveTo(0.06, 0.2, -0.04, 0.28)
      ctx.quadraticCurveTo(0.04, 0.12, 0.05, 0.07)
      ctx.closePath()
      paint(ctx, grey)
      ctx.strokeStyle = 'rgba(40, 48, 58, 0.6)'
      ctx.lineWidth = 1.2 * p.px
      ctx.beginPath()
      ctx.moveTo(0.43, 0.045)
      ctx.quadraticCurveTo(0.37, 0.075, 0.31, 0.058)
      ctx.stroke()
      dot(ctx, 0.38, -0.035, 0.02, '#111827')
    },
  },
  {
    id: 'hammerhead',
    name: '锤头鲨',
    fact: '眼睛长在锤子的两头',
    size: [88, 116],
    speed: [30, 42],
    zone: 'lower',
    style: 'cruise',
    tailHz: 0.85,
    mouth: [0.42, 0.07],
    halfHeight: 0.38,
    draw(ctx, p) {
      const skin = '#8a8778'
      ctx.beginPath()
      ctx.moveTo(0.08, -0.09)
      ctx.quadraticCurveTo(0, -0.22, -0.1, -0.38)
      ctx.quadraticCurveTo(-0.06, -0.2, -0.13, -0.09)
      ctx.closePath()
      paint(ctx, skin)
      poly(ctx, [-0.2, -0.05, -0.24, -0.1, -0.26, -0.04])
      paint(ctx, skin)
      tailFin(ctx, -0.33, 'shark', 0.3, p.wag * 0.35, skin)
      const hide = vertical(ctx, 'hammerhead', -0.2, 0.16, [[0, '#7a776a'], [0.5, '#9a978a'], [0.58, '#ecebe3'], [1, '#f6f5ef']])
      body(ctx, hammerBody)
      paint(ctx, hide)
      ctx.beginPath()
      ctx.roundRect(0.4, -0.2, 0.085, 0.36, 0.04)
      paint(ctx, hide)
      ctx.strokeStyle = 'rgba(50, 48, 40, 0.5)'
      ctx.lineWidth = 1.1 * p.px
      ctx.beginPath()
      for (let i = 0; i < 5; i++) {
        const x = 0.22 - i * 0.028
        ctx.moveTo(x, -0.045)
        ctx.quadraticCurveTo(x - 0.014, 0, x, 0.045)
      }
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0.14, 0.055)
      ctx.quadraticCurveTo(0.06, 0.19, -0.04, 0.26)
      ctx.quadraticCurveTo(0.04, 0.11, 0.05, 0.065)
      ctx.closePath()
      paint(ctx, skin)
      dot(ctx, 0.455, -0.175, 0.018, '#111827')
      dot(ctx, 0.455, 0.135, 0.018, '#111827')
    },
  },
  {
    id: 'sailfish',
    name: '旗鱼',
    fact: '海里游得最快的鱼之一',
    size: [86, 112],
    speed: [55, 72],
    zone: 'upper',
    style: 'cruise',
    tailHz: 1.8,
    mouth: [0.3, 0.02],
    halfHeight: 0.38,
    draw(ctx, p) {
      const fold = 1 - Math.min(0.55, Math.max(0, p.speed - 1.1) * 0.6)
      const sail = () => {
        ctx.beginPath()
        ctx.moveTo(0.24, -0.06)
        ctx.lineTo(0.2, -0.34 * fold)
        for (let i = 1; i <= 6; i++) ctx.lineTo(0.2 - i * 0.065, (-0.34 + i * 0.026 + (i % 2) * 0.02) * fold)
        ctx.lineTo(-0.2, -0.05)
        ctx.closePath()
      }
      sail()
      paint(ctx, 'rgba(30, 64, 175, 0.82)')
      clipped(ctx, sail, () => {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.45)'
        for (let i = 0; i < 12; i++) {
          circle(ctx, 0.17 - (i % 6) * 0.065, -0.12 - Math.floor(i / 6) * 0.1, 0.014)
          ctx.fill()
        }
      })
      poly(ctx, [0.27, -0.02, 0.52, 0.004, 0.27, 0.022])
      paint(ctx, '#1e3a8a')
      tailFin(ctx, -0.33, 'lunate', 0.24, p.wag * 0.3, '#1e3a8a')
      body(ctx, sailBody)
      paint(ctx, vertical(ctx, 'sailfish', -0.075, 0.075, [[0, '#1e3a8a'], [0.45, '#3b82f6'], [0.6, '#e0f2fe'], [1, '#f8fafc']]))
      clipped(ctx, () => body(ctx, sailBody), () => {
        ctx.fillStyle = 'rgba(147, 197, 253, 0.75)'
        for (let i = 0; i < 9; i++) ctx.fillRect(0.16 - i * 0.055, -0.07, 0.012, 0.11)
      })
      ctx.strokeStyle = '#1e3a8a'
      ctx.lineWidth = 1.2 * p.px
      ctx.beginPath()
      ctx.moveTo(0.12, 0.06)
      ctx.lineTo(-0.02, 0.17)
      ctx.stroke()
      eye(ctx, 0.23, -0.02, 0.026)
    },
  },
  {
    id: 'flying-fish',
    name: '飞鱼',
    fact: '胸鳍像翅膀，能滑翔出水',
    size: [38, 50],
    speed: [55, 72],
    zone: 'surface',
    style: 'cruise',
    tailHz: 3.2,
    mouth: [0.44, 0.01],
    halfHeight: 0.55,
    draw(ctx, p) {
      const spread = 0.62 + 0.38 * Math.abs(Math.sin(p.phase * 0.18))
      const wing = (sign: number, fill: string) => {
        ctx.beginPath()
        ctx.moveTo(0.14, sign * 0.03)
        ctx.quadraticCurveTo(0.02, sign * 0.32 * spread, -0.28, sign * 0.5 * spread)
        ctx.quadraticCurveTo(-0.48, sign * 0.22 * spread, -0.22, sign * 0.06)
        ctx.quadraticCurveTo(-0.02, sign * 0.1 * spread, 0.04, sign * 0.02)
        ctx.closePath()
        paint(ctx, fill)
        ctx.strokeStyle = 'rgba(30, 58, 138, 0.4)'
        ctx.lineWidth = 1.2 * p.px
        ctx.beginPath()
        for (let i = 1; i <= 4; i++) {
          ctx.moveTo(0.08, sign * 0.03)
          ctx.quadraticCurveTo(-0.04, sign * 0.1 * i * spread, -0.16 - i * 0.05, sign * (0.06 + 0.1 * i) * spread)
        }
        ctx.stroke()
      }
      wing(-1, 'rgba(96, 165, 250, 0.5)')
      ctx.save()
      ctx.translate(-0.3, 0)
      ctx.rotate(p.wag * 0.35)
      ctx.beginPath()
      ctx.moveTo(0.02, -0.03)
      ctx.quadraticCurveTo(-0.08, -0.08, -0.17, -0.15)
      ctx.quadraticCurveTo(-0.12, -0.04, -0.12, 0)
      ctx.quadraticCurveTo(-0.14, 0.06, -0.26, 0.17)
      ctx.quadraticCurveTo(-0.1, 0.1, 0.02, 0.03)
      ctx.closePath()
      paint(ctx, '#1e40af')
      ctx.restore()
      body(ctx, flyBody)
      paint(ctx, vertical(ctx, 'flying-fish', -0.085, 0.085, [[0, '#1e3a8a'], [0.5, '#3b82f6'], [0.58, '#e2e8f0'], [1, '#f8fafc']]))
      wing(1, 'rgba(191, 219, 254, 0.92)')
      eye(ctx, 0.31, -0.02, 0.04)
    },
  },
  {
    id: 'koi',
    name: '锦鲤',
    fact: '嘴边有两对小胡须',
    size: [52, 70],
    speed: [24, 34],
    zone: 'upper',
    style: 'glide',
    tailHz: 1.1,
    mouth: [0.46, 0.02],
    halfHeight: 0.26,
    draw(ctx, p) {
      ctx.beginPath()
      ctx.moveTo(0.14, -0.12)
      ctx.quadraticCurveTo(0, -0.23, -0.2, -0.17)
      ctx.lineTo(-0.2, -0.09)
      ctx.closePath()
      paint(ctx, 'rgba(255, 250, 245, 0.85)')
      tailFin(ctx, -0.3, 'forked', 0.24, p.wag * 0.45, 'rgba(255, 238, 225, 0.85)')
      body(ctx, koiBody)
      paint(ctx, vertical(ctx, 'koi', -0.135, 0.125, [[0, '#ffffff'], [1, '#efe9de']]))
      clipped(ctx, () => body(ctx, koiBody), () => {
        ctx.fillStyle = '#e8482a'
        oval(ctx, 0.24, -0.1, 0.12, 0.09, 0.3)
        ctx.fill()
        oval(ctx, -0.02, -0.12, 0.14, 0.08, -0.2)
        ctx.fill()
        oval(ctx, -0.22, -0.06, 0.08, 0.06)
        ctx.fill()
        ctx.fillStyle = '#111827'
        circle(ctx, 0.07, -0.04, 0.018)
        ctx.fill()
        circle(ctx, -0.13, -0.01, 0.014)
        ctx.fill()
      })
      ctx.strokeStyle = '#e9d5c0'
      ctx.lineWidth = 1.2 * p.px
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(0.44, 0.04)
      ctx.quadraticCurveTo(0.46, 0.09, 0.41, 0.11)
      ctx.moveTo(0.42, 0.05)
      ctx.quadraticCurveTo(0.42, 0.08, 0.38, 0.09)
      ctx.stroke()
      oval(ctx, 0.2, 0.08, 0.07, 0.03, 0.6 + p.wag * 0.3)
      paint(ctx, 'rgba(255, 255, 255, 0.7)')
      eye(ctx, 0.34, -0.035, 0.03)
    },
  },
  {
    id: 'sturgeon',
    name: '鲟鱼',
    fact: '背上有一排排骨板',
    size: [72, 96],
    speed: [20, 30],
    zone: 'floor',
    style: 'cruise',
    tailHz: 0.9,
    mouth: [0.38, 0.07],
    halfHeight: 0.2,
    floor: 0.12,
    chase: 260,
    draw(ctx, p) {
      const skin = '#5b5f4f'
      poly(ctx, [-0.14, -0.07, -0.2, -0.14, -0.24, -0.05])
      paint(ctx, skin)
      tailFin(ctx, -0.33, 'shark', 0.24, p.wag * 0.3, skin)
      body(ctx, sturgeonBody)
      paint(ctx, vertical(ctx, 'sturgeon', -0.095, 0.085, [[0, '#585d4c'], [0.6, '#8a8d78'], [1, '#d6d3bd']]))
      clipped(ctx, () => body(ctx, sturgeonBody), () => {
        ctx.fillStyle = '#efeadc'
        for (const [y, count, s] of [[-0.075, 9, 0.016], [-0.01, 11, 0.013], [0.06, 9, 0.011]]) {
          for (let i = 0; i < count; i++) {
            const x = 0.3 - i * 0.06
            poly(ctx, [x, y - s, x + s, y, x, y + s, x - s, y])
            ctx.fill()
          }
        }
      })
      ctx.strokeStyle = '#d6d3bd'
      ctx.lineWidth = 1.1 * p.px
      ctx.lineCap = 'round'
      ctx.beginPath()
      for (let i = 0; i < 4; i++) {
        const x = 0.35 + i * 0.022
        ctx.moveTo(x, 0.035)
        ctx.lineTo(x - 0.012, 0.08)
      }
      ctx.stroke()
      dot(ctx, 0.38, -0.035, 0.016, '#111827')
    },
  },
  {
    id: 'neon-tetra',
    name: '霓虹灯鱼',
    fact: '身上的蓝线会反光',
    size: [15, 20],
    speed: [44, 58],
    zone: 'middle',
    style: 'dart',
    tailHz: 4.5,
    mouth: [0.45, 0.01],
    halfHeight: 0.25,
    draw(ctx, p) {
      tailFin(ctx, -0.27, 'forked', 0.22, p.wag * 0.45, 'rgba(226, 232, 240, 0.6)')
      body(ctx, neonBody)
      paint(ctx, 'rgba(214, 224, 236, 0.92)')
      clipped(ctx, () => body(ctx, neonBody), () => {
        ctx.fillStyle = '#ef233c'
        ctx.fillRect(-0.3, 0, 0.42, 0.2)
        ctx.fillStyle = '#22d3ee'
        ctx.fillRect(-0.3, -0.065, 0.68, 0.06)
      })
      eye(ctx, 0.3, -0.03, 0.06, '#0f172a')
    },
  },
  {
    id: 'catfish',
    name: '鲶鱼',
    fact: '靠长胡须在水底找吃的',
    size: [52, 70],
    speed: [18, 26],
    zone: 'floor',
    style: 'bottom',
    tailHz: 1.2,
    mouth: [0.48, 0.03],
    halfHeight: 0.22,
    floor: 0.13,
    chase: 260,
    draw(ctx, p) {
      const sway = Math.sin(p.time * 2 + p.phase * 0.1) * 0.03
      poly(ctx, [0.16, -0.12, 0.1, -0.27, 0.02, -0.12])
      paint(ctx, '#3f4a1f')
      oval(ctx, -0.19, -0.075, 0.05, 0.025)
      paint(ctx, '#4b5320')
      tailFin(ctx, -0.32, 'round', 0.2, p.wag * 0.35, '#3f4a1f')
      body(ctx, catBody)
      paint(ctx, vertical(ctx, 'catfish', -0.13, 0.1, [[0, '#3a4220'], [0.6, '#6b7340'], [1, '#c2bf98']]))
      clipped(ctx, () => body(ctx, catBody), () => {
        ctx.fillStyle = 'rgba(30, 36, 14, 0.55)'
        for (const [x, y, r] of [[0.28, -0.07, 0.03], [0.12, -0.05, 0.025], [-0.02, -0.08, 0.03], [-0.15, -0.04, 0.022], [0.2, 0, 0.018], [0.02, -0.01, 0.02]]) {
          circle(ctx, x, y, r)
          ctx.fill()
        }
      })
      ctx.strokeStyle = '#2a3016'
      ctx.lineWidth = 1.4 * p.px
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(0.46, 0)
      ctx.quadraticCurveTo(0.42, 0.12 + sway, 0.2, 0.2 + sway)
      ctx.moveTo(0.47, 0.02)
      ctx.quadraticCurveTo(0.52, 0.15 - sway, 0.36, 0.25 - sway)
      ctx.moveTo(0.42, 0.08)
      ctx.lineTo(0.4, 0.14)
      ctx.moveTo(0.38, 0.085)
      ctx.lineTo(0.36, 0.14)
      ctx.stroke()
      eye(ctx, 0.38, -0.05, 0.024, '#1f2937')
    },
  },
  {
    id: 'eel',
    name: '鳗鱼',
    fact: '身体像缎带一样左右摆动',
    size: [96, 130],
    speed: [24, 34],
    zone: 'lower',
    style: 'eel',
    tailHz: 0.8,
    mouth: [0.5, 0.01],
    halfHeight: 0.14,
    chase: 320,
    draw(ctx, p) {
      const points: Point[] = []
      const widths: number[] = []
      const count = 18
      for (let i = 0; i <= count; i++) {
        const t = i / count
        points.push({ x: 0.5 - t, y: Math.sin(p.phase - t * 6.5) * (0.02 + 0.07 * t) })
        widths.push(t < 0.12 ? 0.05 + t * 0.2 : 0.074 * (1 - t) + 0.008)
      }
      ribbon(ctx, points, widths.map((w, i) => w + (i > 2 ? 0.022 : 0)))
      paint(ctx, 'rgba(132, 204, 22, 0.5)')
      ribbon(ctx, points, widths)
      paint(ctx, vertical(ctx, 'eel', -0.09, 0.09, [[0, '#365314'], [0.5, '#4d7c0f'], [1, '#a3c95a']]))
      ctx.fillStyle = 'rgba(26, 46, 5, 0.45)'
      for (let i = 3; i < count; i += 2) {
        circle(ctx, points[i].x, points[i].y - widths[i] * 0.3, widths[i] * 0.35)
        ctx.fill()
      }
      const headY = points[0].y
      circle(ctx, 0.48, headY, 0.05)
      paint(ctx, '#4d7c0f')
      poly(ctx, [0.53, headY - 0.004, 0.4, headY + 0.024, 0.51, headY + 0.042])
      paint(ctx, '#1a2e05')
      ctx.fillStyle = '#f8fafc'
      for (let i = 0; i < 3; i++) {
        const x = 0.5 - i * 0.03
        poly(ctx, [x, headY + 0.004, x - 0.012, headY + 0.004, x - 0.006, headY + 0.02])
        ctx.fill()
      }
      eye(ctx, 0.45, headY - 0.025, 0.022, '#1a2e05')
    },
  },
  {
    id: 'ray',
    name: '鳐鱼',
    fact: '扇着两片“翅膀”在水里飞',
    size: [72, 96],
    speed: [24, 34],
    zone: 'lower',
    style: 'glide',
    tailHz: 0.55,
    mouth: [0.3, 0],
    halfHeight: 0.45,
    upright: true,
    draw(ctx, p) {
      const flap = Math.cos(p.phase)
      const span = 0.42 * (0.72 + 0.28 * flap)
      const tipX = -0.02 - 0.06 * flap
      ctx.strokeStyle = '#334155'
      ctx.lineWidth = 1.6 * p.px
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(-0.16, 0)
      ctx.quadraticCurveTo(-0.36, Math.sin(p.phase * 0.7) * 0.04, -0.58, Math.sin(p.phase * 0.7 - 1) * 0.06)
      ctx.stroke()
      const wings = () => {
        ctx.beginPath()
        ctx.moveTo(0.3, 0)
        ctx.quadraticCurveTo(0.2, -span * 0.5, tipX, -span)
        ctx.quadraticCurveTo(-0.05, -span * 0.35, -0.18, 0)
        ctx.quadraticCurveTo(-0.05, span * 0.35, tipX, span)
        ctx.quadraticCurveTo(0.2, span * 0.5, 0.3, 0)
        ctx.closePath()
      }
      wings()
      paint(ctx, radial(ctx, 'ray', 0.06, 0, 0.5, [[0, '#4b5b70'], [1, '#1e293b']]))
      clipped(ctx, wings, () => {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.3)'
        oval(ctx, 0.06, -0.15, 0.09, 0.05, -0.5)
        ctx.fill()
        oval(ctx, 0.06, 0.15, 0.09, 0.05, 0.5)
        ctx.fill()
      })
      ctx.fillStyle = '#334155'
      oval(ctx, 0.33, -0.055, 0.05, 0.016, 0.35)
      ctx.fill()
      oval(ctx, 0.33, 0.055, 0.05, 0.016, -0.35)
      ctx.fill()
      dot(ctx, 0.24, -0.085, 0.017, '#0f172a')
      dot(ctx, 0.24, 0.085, 0.017, '#0f172a')
    },
  },
  {
    id: 'flounder',
    name: '比目鱼',
    fact: '两只眼睛长在同一边',
    size: [46, 62],
    speed: [16, 24],
    zone: 'floor',
    style: 'bottom',
    tailHz: 1.2,
    mouth: [0.42, 0.03],
    halfHeight: 0.26,
    floor: 0.2,
    chase: 220,
    upright: true,
    draw(ctx, p) {
      ctx.beginPath()
      const steps = 32
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * TAU
        const wave = Math.sin(a * 7 - p.phase * 2) * 0.012
        const x = Math.cos(a) * (0.47 + wave)
        const y = Math.sin(a) * (0.245 + wave)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.closePath()
      paint(ctx, 'rgba(150, 112, 70, 0.8)')
      tailFin(ctx, -0.44, 'round', 0.14, p.wag * 0.3, '#94693f')
      const flat = () => oval(ctx, 0, 0, 0.42, 0.19)
      flat()
      paint(ctx, radial(ctx, 'flounder', 0, 0, 0.45, [[0, '#c49a63'], [1, '#9c7448']]))
      clipped(ctx, flat, () => {
        for (const [x, y, r, light] of [[0.1, -0.06, 0.04, 1], [-0.12, 0.05, 0.05, 0], [-0.25, -0.05, 0.035, 1], [0, 0.09, 0.03, 0], [0.22, 0.08, 0.03, 1], [-0.05, -0.11, 0.03, 0]]) {
          circle(ctx, x, y, r)
          paint(ctx, light ? 'rgba(236, 214, 170, 0.7)' : 'rgba(110, 76, 40, 0.6)')
        }
      })
      eye(ctx, 0.28, -0.09, 0.035, '#3f2a14')
      eye(ctx, 0.2, -0.13, 0.032, '#3f2a14')
      ctx.strokeStyle = '#5c3f1f'
      ctx.lineWidth = 1.2 * p.px
      ctx.beginPath()
      ctx.moveTo(0.41, 0.02)
      ctx.quadraticCurveTo(0.38, 0.06, 0.34, 0.05)
      ctx.stroke()
    },
  },
  {
    id: 'seahorse',
    name: '海马',
    fact: '竖着身子慢悠悠地游',
    size: [36, 48],
    speed: [10, 16],
    zone: 'middle',
    style: 'hover',
    tailHz: 2,
    mouth: [0.21, -0.35],
    halfHeight: 0.52,
    chase: 240,
    upright: true,
    bob: 0.05,
    draw(ctx, p) {
      const flutter = Math.sin(p.phase * 3) * 0.35
      const spine: Point[] = [
        { x: -0.02, y: -0.3 },
        { x: 0.04, y: -0.18 },
        { x: 0.08, y: -0.05 },
        { x: 0.07, y: 0.08 },
        { x: 0.01, y: 0.19 },
        { x: -0.05, y: 0.28 },
        { x: -0.06, y: 0.36 },
      ]
      const widths = [0.065, 0.085, 0.1, 0.095, 0.075, 0.055, 0.042]
      for (let i = 1; i <= 7; i++) {
        const a = Math.PI + 0.35 - i * 0.62
        const r = 0.065 * (1 - i / 9)
        spine.push({ x: Math.cos(a) * r, y: 0.41 + Math.sin(a) * r })
        widths.push(0.04 * (1 - i / 8) + 0.008)
      }
      ctx.save()
      ctx.translate(-0.05, 0.1)
      ctx.rotate(Math.PI - 0.4 + flutter * 0.3)
      oval(ctx, 0.05, 0, 0.06, 0.028)
      paint(ctx, 'rgba(254, 240, 138, 0.75)')
      ctx.restore()
      const skin = vertical(ctx, 'seahorse', -0.45, 0.47, [[0, '#fcd34d'], [1, '#d97706']])
      ribbon(ctx, spine, widths)
      paint(ctx, skin)
      oval(ctx, 0, -0.34, 0.085, 0.068, -0.35)
      paint(ctx, skin)
      ctx.beginPath()
      ctx.roundRect(0.04, -0.375, 0.16, 0.042, 0.02)
      paint(ctx, skin)
      oval(ctx, 0.2, -0.354, 0.018, 0.026)
      paint(ctx, '#d97706')
      poly(ctx, [-0.05, -0.39, -0.03, -0.46, 0, -0.4])
      paint(ctx, skin)
      ctx.strokeStyle = 'rgba(146, 64, 14, 0.45)'
      ctx.lineWidth = p.px
      ctx.beginPath()
      for (let i = 1; i < 9; i++) {
        const a = spine[i - 1]
        const b = spine[i + 1]
        const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
        const nx = (-(b.y - a.y) / length) * widths[i]
        const ny = ((b.x - a.x) / length) * widths[i]
        ctx.moveTo(spine[i].x - nx, spine[i].y - ny)
        ctx.lineTo(spine[i].x + nx, spine[i].y + ny)
      }
      ctx.stroke()
      eye(ctx, 0.025, -0.35, 0.026)
    },
  },
  {
    id: 'anglerfish',
    name: '鮟鱇',
    fact: '头顶挂着一盏会发光的小灯',
    size: [46, 60],
    speed: [12, 20],
    zone: 'lower',
    style: 'hover',
    tailHz: 1,
    mouth: [0.4, 0.05],
    halfHeight: 0.6,
    floor: 0.3,
    chase: 260,
    bob: 0.012,
    draw(ctx, p) {
      const glow = 0.65 + 0.35 * Math.sin(p.time * 2.4 + p.phase * 0.1)
      tailFin(ctx, -0.3, 'round', 0.18, p.wag * 0.35, '#3b2f3f')
      poly(ctx, [-0.18, -0.16, -0.31, -0.05, -0.31, 0.05, -0.18, 0.17])
      paint(ctx, '#3b2f3f')
      const head = () => oval(ctx, 0.06, 0, 0.34, 0.29)
      head()
      paint(ctx, radial(ctx, 'anglerfish', 0, -0.08, 0.42, [[0, '#5e4b61'], [1, '#2b2230']]))
      clipped(ctx, head, () => {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)'
        for (const [x, y] of [[-0.1, -0.12], [0.05, -0.2], [-0.16, 0.05], [0.12, -0.05], [-0.02, 0.18]]) {
          circle(ctx, x, y, 0.025)
          ctx.fill()
        }
      })
      ctx.beginPath()
      ctx.moveTo(0.4, -0.06)
      ctx.quadraticCurveTo(0.3, 0.24, 0.02, 0.15)
      ctx.quadraticCurveTo(0.24, 0.1, 0.4, -0.06)
      ctx.closePath()
      paint(ctx, '#140b12')
      ctx.fillStyle = '#f1f5f9'
      for (let i = 1; i < 6; i++) {
        const t = i / 6
        const u = 1 - t
        const lowerX = u * u * 0.4 + 2 * u * t * 0.3 + t * t * 0.02
        const lowerY = u * u * -0.06 + 2 * u * t * 0.24 + t * t * 0.15
        poly(ctx, [lowerX - 0.015, lowerY, lowerX + 0.015, lowerY, lowerX, lowerY - 0.045])
        ctx.fill()
        const upperX = u * u * 0.02 + 2 * u * t * 0.24 + t * t * 0.4
        const upperY = u * u * 0.15 + 2 * u * t * 0.1 + t * t * -0.06
        poly(ctx, [upperX - 0.013, upperY, upperX + 0.013, upperY, upperX, upperY + 0.038])
        ctx.fill()
      }
      ctx.strokeStyle = '#4a3a4e'
      ctx.lineWidth = 1.5 * p.px
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(0.16, -0.27)
      ctx.quadraticCurveTo(0.34, -0.62, 0.55, -0.42)
      ctx.stroke()
      ctx.globalAlpha = glow
      circle(ctx, 0.56, -0.41, 0.16)
      paint(ctx, radial(ctx, 'anglerfish-glow', 0.56, -0.41, 0.16, [[0, 'rgba(190, 255, 240, 0.95)'], [1, 'rgba(190, 255, 240, 0)']]))
      ctx.globalAlpha = 1
      circle(ctx, 0.56, -0.41, 0.03)
      paint(ctx, '#ecfeff')
      oval(ctx, 0, 0.12, 0.07, 0.035, 0.6 + p.wag * 0.3)
      paint(ctx, '#4a3a4e')
      eye(ctx, 0.2, -0.13, 0.03, '#a3e635')
    },
  },
  {
    id: 'sea-turtle',
    name: '海龟',
    fact: '慢悠悠地在沙滩附近划水',
    size: [48, 64],
    speed: [14, 22],
    zone: 'floor',
    style: 'bottom',
    tailHz: 1.1,
    mouth: [0.42, 0.02],
    halfHeight: 0.28,
    floor: 0.16,
    chase: 240,
    upright: true,
    draw(ctx, p) {
      const flap = Math.sin(p.phase) * 0.35
      // Flippers
      for (const side of [-1, 1] as const) {
        ctx.save()
        ctx.translate(0.02, side * 0.02)
        ctx.rotate(side * (0.55 + flap * 0.25))
        oval(ctx, -0.02, side * 0.18, 0.16, 0.055)
        paint(ctx, '#3f6b4a', '#1f3a28', 1.1 * p.px)
        ctx.restore()
      }
      // Hind flippers
      for (const side of [-1, 1] as const) {
        ctx.save()
        ctx.translate(-0.22, 0)
        ctx.rotate(side * (0.9 - flap * 0.15))
        oval(ctx, 0, side * 0.08, 0.08, 0.03)
        paint(ctx, '#3f6b4a')
        ctx.restore()
      }
      // Shell
      const shell = () => oval(ctx, -0.02, 0, 0.3, 0.2)
      shell()
      paint(ctx, vertical(ctx, 'sea-turtle', -0.2, 0.2, [[0, '#2f5d3a'], [0.55, '#4f8a55'], [1, '#7bb06a']]))
      clipped(ctx, shell, () => {
        ctx.strokeStyle = 'rgba(20, 50, 28, 0.55)'
        ctx.lineWidth = 1.4 * p.px
        ctx.beginPath()
        ctx.moveTo(-0.02, -0.18)
        ctx.lineTo(-0.02, 0.18)
        ctx.moveTo(-0.22, 0)
        ctx.lineTo(0.2, 0)
        for (const y of [-0.1, 0.1]) {
          ctx.moveTo(-0.18, y)
          ctx.quadraticCurveTo(-0.02, y * 1.15, 0.16, y)
        }
        ctx.stroke()
      })
      // Head
      oval(ctx, 0.34, 0, 0.1, 0.07)
      paint(ctx, '#6f9a5a')
      eye(ctx, 0.38, -0.025, 0.028)
      // Beak tip
      poly(ctx, [0.42, -0.01, 0.5, 0.01, 0.42, 0.03])
      paint(ctx, '#d9e3c8')
    },
  },
  {
    id: 'hawksbill',
    name: '玳瑁',
    fact: '壳上的花纹像碎瓷片',
    size: [42, 56],
    speed: [16, 24],
    zone: 'floor',
    style: 'bottom',
    tailHz: 1.2,
    mouth: [0.44, 0.01],
    halfHeight: 0.26,
    floor: 0.15,
    chase: 230,
    upright: true,
    draw(ctx, p) {
      const flap = Math.sin(p.phase + 0.4) * 0.3
      for (const side of [-1, 1] as const) {
        ctx.save()
        ctx.translate(0.04, 0)
        ctx.rotate(side * (0.5 + flap * 0.2))
        oval(ctx, -0.04, side * 0.16, 0.14, 0.045)
        paint(ctx, '#6b4f2a', '#3b2a14', p.px)
        ctx.restore()
      }
      const shell = () => oval(ctx, -0.04, 0, 0.28, 0.18)
      shell()
      paint(ctx, '#8a6230')
      clipped(ctx, shell, () => {
        ctx.fillStyle = '#c48a3a'
        for (const [x, y, r] of [
          [-0.14, -0.06, 0.07],
          [0.02, -0.08, 0.06],
          [0.12, 0.02, 0.055],
          [-0.08, 0.07, 0.06],
          [0.05, 0.08, 0.05],
          [-0.18, 0.02, 0.05],
        ] as const) {
          circle(ctx, x, y, r)
          ctx.fill()
        }
        ctx.strokeStyle = 'rgba(60, 35, 10, 0.55)'
        ctx.lineWidth = 1.2 * p.px
        ctx.beginPath()
        ctx.moveTo(-0.04, -0.16)
        ctx.lineTo(-0.04, 0.16)
        ctx.moveTo(-0.24, 0)
        ctx.lineTo(0.18, 0)
        ctx.stroke()
      })
      oval(ctx, 0.32, 0, 0.1, 0.065)
      paint(ctx, '#a67b3d')
      // Hooked beak
      poly(ctx, [0.4, -0.02, 0.52, 0.01, 0.4, 0.035, 0.38, 0.01])
      paint(ctx, '#e8d5a8')
      eye(ctx, 0.36, -0.02, 0.025)
    },
  },
  {
    id: 'sea-snake',
    name: '海蛇',
    fact: '身体细长，贴着沙面扭动',
    size: [90, 120],
    speed: [22, 32],
    zone: 'floor',
    style: 'eel',
    tailHz: 1.4,
    mouth: [0.5, 0.0],
    halfHeight: 0.12,
    floor: 0.08,
    chase: 280,
    draw(ctx, p) {
      const spine: Point[] = []
      const widths: number[] = []
      for (let i = 0; i <= 18; i++) {
        const t = i / 18
        spine.push({
          x: 0.48 - t,
          y: Math.sin(p.phase - t * 7) * (0.015 + 0.05 * t),
        })
        widths.push(t < 0.1 ? 0.04 + t * 0.15 : 0.055 * (1 - t) + 0.01)
      }
      ribbon(ctx, spine, widths.map((w, i) => w + (i > 2 ? 0.012 : 0)))
      paint(ctx, 'rgba(40, 90, 120, 0.35)')
      ribbon(ctx, spine, widths)
      paint(ctx, vertical(ctx, 'sea-snake', -0.08, 0.08, [[0, '#0f3d5c'], [0.5, '#1f6f8f'], [1, '#7ec8c3']]))
      clipped(ctx, () => ribbon(ctx, spine, widths), () => {
        ctx.fillStyle = '#f8fafc'
        for (let i = 2; i < 17; i += 2) {
          const pt = spine[i]
          ctx.fillRect(pt.x - 0.018, pt.y - widths[i], 0.036, widths[i] * 2)
        }
      })
      const head = spine[0]
      oval(ctx, head.x + 0.02, head.y, 0.055, 0.04)
      paint(ctx, '#1f6f8f')
      eye(ctx, head.x + 0.03, head.y - 0.015, 0.018)
      // Tiny tongue flick
      ctx.strokeStyle = '#ef4444'
      ctx.lineWidth = 1.2 * p.px
      ctx.beginPath()
      ctx.moveTo(head.x + 0.06, head.y)
      ctx.lineTo(head.x + 0.1, head.y - 0.01 + Math.sin(p.phase * 3) * 0.01)
      ctx.stroke()
    },
  },
  {
    id: 'alligator-turtle',
    name: '鳄龟',
    fact: '大嘴巴，喜欢趴在沙子上',
    size: [50, 68],
    speed: [10, 16],
    zone: 'floor',
    style: 'bottom',
    tailHz: 0.8,
    mouth: [0.46, 0.04],
    halfHeight: 0.3,
    floor: 0.18,
    chase: 200,
    upright: true,
    draw(ctx, p) {
      // Spiky shell
      const shell = () => {
        ctx.beginPath()
        ctx.moveTo(-0.28, 0.02)
        for (let i = 0; i <= 8; i++) {
          const t = i / 8
          const x = -0.28 + t * 0.5
          const y = -0.16 * Math.sin(Math.PI * t) - (i % 2 === 0 ? 0.04 : 0)
          ctx.lineTo(x, y)
        }
        ctx.lineTo(0.22, 0.1)
        ctx.lineTo(-0.28, 0.1)
        ctx.closePath()
      }
      shell()
      paint(ctx, vertical(ctx, 'alligator-turtle', -0.2, 0.12, [[0, '#3f4a2a'], [1, '#6b7340']]), '#2a3318', 1.2 * p.px)
      // Ridges
      ctx.strokeStyle = 'rgba(20, 28, 12, 0.5)'
      ctx.lineWidth = 1.3 * p.px
      for (const x of [-0.14, -0.02, 0.1]) {
        ctx.beginPath()
        ctx.moveTo(x, -0.14)
        ctx.lineTo(x - 0.02, 0.08)
        ctx.stroke()
      }
      // Legs
      for (const [x, y, a] of [
        [0.08, 0.1, 0.4],
        [-0.12, 0.1, 0.6],
        [0.16, 0.08, -0.3],
        [-0.18, 0.08, -0.5],
      ] as const) {
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(a + Math.sin(p.phase) * 0.1)
        oval(ctx, 0, 0, 0.07, 0.03)
        paint(ctx, '#4b5320')
        ctx.restore()
      }
      // Huge head
      oval(ctx, 0.34, 0.02, 0.14, 0.1)
      paint(ctx, '#5a6340')
      // Beak / jaws
      poly(ctx, [0.44, -0.02, 0.58, 0.03, 0.44, 0.08, 0.4, 0.03])
      paint(ctx, '#c4b48a')
      ctx.strokeStyle = '#3b2f14'
      ctx.lineWidth = 1.1 * p.px
      ctx.beginPath()
      ctx.moveTo(0.44, 0.03)
      ctx.lineTo(0.56, 0.03)
      ctx.stroke()
      eye(ctx, 0.36, -0.04, 0.03, '#111827')
      // Tiny dorsal spikes on neck
      ctx.fillStyle = '#2f361c'
      for (const x of [0.26, 0.3, 0.34]) {
        poly(ctx, [x, -0.08, x + 0.015, -0.14, x + 0.03, -0.08])
        ctx.fill()
      }
    },
  },
  {
    id: 'mandarinfish',
    name: '麒麟鱼',
    fact: '蓝橙涡纹，像会游的水彩',
    size: [28, 38],
    speed: [18, 28],
    zone: 'lower',
    style: 'hover',
    tailHz: 2.4,
    mouth: [0.42, 0],
    halfHeight: 0.22,
    chase: 160,
    bob: 0.04,
    draw(ctx, p) {
      const b: Body = { nose: 0.42, tail: -0.22, top: 0.2, bottom: 0.18, ped: 0.06, peak: 0.02, round: 0.45 }
      const edge = 1.1 * p.px
      ctx.beginPath()
      ctx.moveTo(-0.08, -0.18)
      ctx.quadraticCurveTo(0.02, -0.34 + p.wag * 0.08, 0.2, -0.16)
      ctx.closePath()
      paint(ctx, '#22d3ee', '#0ea5e9', edge)
      ctx.beginPath()
      ctx.moveTo(-0.06, 0.16)
      ctx.quadraticCurveTo(0.04, 0.3 + p.wag * 0.06, 0.18, 0.14)
      ctx.closePath()
      paint(ctx, '#fb923c', '#ea580c', edge)
      tailFin(ctx, b.tail, 'round', 0.16, p.wag * 0.35, '#2563eb', '#1e3a8a', edge)
      body(ctx, b)
      paint(ctx, vertical(ctx, 'mandarin', -0.2, 0.2, [[0, '#1d4ed8'], [0.5, '#f97316'], [1, '#16a34a']]), '#0f172a', edge)
      ctx.strokeStyle = '#38bdf8'
      ctx.lineWidth = 1.4 * p.px
      for (const y of [-0.08, 0, 0.08]) {
        ctx.beginPath()
        ctx.moveTo(-0.15, y)
        ctx.bezierCurveTo(0, y - 0.06, 0.12, y + 0.05, 0.28, y)
        ctx.stroke()
      }
      eye(ctx, 0.28, -0.04, 0.035, '#111827')
    },
  },
  {
    id: 'parrotfish',
    name: '鹦鹉鱼',
    fact: '鸟嘴嘴，喜欢啃珊瑚',
    size: [48, 70],
    speed: [26, 40],
    zone: 'middle',
    style: 'cruise',
    tailHz: 1.6,
    mouth: [0.48, 0.02],
    halfHeight: 0.24,
    chase: 220,
    draw(ctx, p) {
      const b: Body = { nose: 0.46, tail: -0.28, top: 0.22, bottom: 0.2, ped: 0.07, peak: 0.04, snout: 0.04, round: 0.35 }
      const edge = 1.2 * p.px
      ctx.beginPath()
      ctx.moveTo(-0.05, -0.18)
      ctx.quadraticCurveTo(0.06, -0.32 + p.wag * 0.05, 0.22, -0.12)
      ctx.closePath()
      paint(ctx, '#2dd4bf', '#0f766e', edge)
      ctx.beginPath()
      ctx.moveTo(0.02, 0.14)
      ctx.quadraticCurveTo(0.1, 0.26, 0.2, 0.12)
      ctx.closePath()
      paint(ctx, '#4ade80', '#166534', edge)
      tailFin(ctx, b.tail, 'forked', 0.2, p.wag * 0.4, '#14b8a6', '#115e59', edge)
      body(ctx, b)
      paint(ctx, vertical(ctx, 'parrot', -0.22, 0.22, [[0, '#67e8f9'], [0.45, '#34d399'], [1, '#a3e635']]), '#115e59', edge)
      poly(ctx, [0.4, -0.04, 0.54, 0.02, 0.4, 0.08, 0.36, 0.02])
      paint(ctx, '#fde68a', '#92400e', 1 * p.px)
      eye(ctx, 0.3, -0.05, 0.04, '#111827')
    },
  },
  {
    id: 'barracuda',
    name: '梭鱼',
    fact: '细长银亮，冲刺很快',
    size: [70, 100],
    speed: [55, 90],
    zone: 'upper',
    style: 'dart',
    tailHz: 2.8,
    mouth: [0.5, 0],
    halfHeight: 0.1,
    chase: 280,
    draw(ctx, p) {
      const b: Body = { nose: 0.5, tail: -0.34, top: 0.08, bottom: 0.07, ped: 0.025, peak: 0.05, snout: -0.02, round: 0.12 }
      const edge = 1.1 * p.px
      ctx.beginPath()
      ctx.moveTo(0.02, -0.07)
      ctx.quadraticCurveTo(0.1, -0.14 + p.wag * 0.04, 0.2, -0.04)
      ctx.closePath()
      paint(ctx, '#94a3b8', '#475569', edge)
      tailFin(ctx, b.tail, 'forked', 0.16, p.wag * 0.5, '#cbd5e1', '#475569', edge)
      body(ctx, b)
      paint(ctx, vertical(ctx, 'barra', -0.1, 0.1, [[0, '#e2e8f0'], [1, '#64748b']]), '#334155', edge)
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)'
      ctx.lineWidth = 1 * p.px
      for (const x of [0.1, 0, -0.1, -0.2]) {
        ctx.beginPath()
        ctx.moveTo(x, -0.06)
        ctx.lineTo(x - 0.02, 0.06)
        ctx.stroke()
      }
      ctx.strokeStyle = '#0f172a'
      ctx.beginPath()
      ctx.moveTo(0.38, 0.01)
      ctx.lineTo(0.5, 0.01)
      ctx.stroke()
      eye(ctx, 0.34, -0.02, 0.028, '#111827')
    },
  },
  {
    id: 'jellyfish',
    name: '水母',
    fact: '伞盖漂漂，触手软软',
    size: [36, 52],
    speed: [8, 16],
    zone: 'any',
    style: 'hover',
    tailHz: 0.9,
    mouth: [0, 0.2],
    halfHeight: 0.45,
    chase: 120,
    upright: true,
    bob: 0.08,
    draw(ctx, p) {
      const pulse = 1 + Math.sin(p.phase) * 0.06
      ctx.save()
      ctx.scale(pulse, 1)
      ctx.beginPath()
      ctx.ellipse(0, -0.12, 0.28, 0.2, 0, Math.PI, TAU)
      ctx.ellipse(0, -0.12, 0.28, 0.08, 0, 0, Math.PI)
      paint(ctx, radial(ctx, 'jelly', 0, -0.16, 0.3, [[0, 'rgba(233,213,255,0.95)'], [1, 'rgba(124,58,237,0.55)']]), 'rgba(76,29,149,0.5)', 1 * p.px)
      ctx.restore()
      ctx.strokeStyle = 'rgba(196, 181, 253, 0.85)'
      ctx.lineWidth = 1.5 * p.px
      ctx.lineCap = 'round'
      for (let i = 0; i < 6; i++) {
        const x = -0.18 + i * 0.07
        const sway = Math.sin(p.phase * 1.5 + i) * 0.06
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.quadraticCurveTo(x + sway, 0.18, x - sway * 0.5, 0.38 + (i % 2) * 0.06)
        ctx.stroke()
      }
    },
  },
  {
    id: 'squid',
    name: '鱿鱼',
    fact: '喷水倒游，触手一把',
    size: [42, 60],
    speed: [35, 60],
    zone: 'middle',
    style: 'dart',
    tailHz: 2.2,
    mouth: [0.42, 0],
    halfHeight: 0.18,
    chase: 240,
    draw(ctx, p) {
      // Mantle
      ctx.beginPath()
      ctx.ellipse(0.05, 0, 0.28, 0.14, 0, 0, TAU)
      paint(ctx, vertical(ctx, 'squid', -0.14, 0.14, [[0, '#fda4af'], [1, '#e11d48']]), '#9f1239', 1.1 * p.px)
      // Fin wings
      ctx.beginPath()
      ctx.ellipse(-0.05, -0.14, 0.16, 0.06, -0.2 + p.wag * 0.1, 0, TAU)
      ctx.ellipse(-0.05, 0.14, 0.16, 0.06, 0.2 - p.wag * 0.1, 0, TAU)
      paint(ctx, '#fb7185')
      // Tentacles
      ctx.strokeStyle = '#be123c'
      ctx.lineWidth = 2 * p.px
      ctx.lineCap = 'round'
      for (let i = 0; i < 5; i++) {
        const y = -0.08 + i * 0.04
        const flick = Math.sin(p.phase * 2 + i) * 0.05
        ctx.beginPath()
        ctx.moveTo(0.28, y)
        ctx.quadraticCurveTo(0.4 + flick, y + flick, 0.5, y + flick * 1.5)
        ctx.stroke()
      }
      eye(ctx, 0.18, -0.03, 0.045, '#111827')
      // Eye highlight ring
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 1.2 * p.px
      ctx.beginPath()
      ctx.arc(0.18, -0.03, 0.05, 0, TAU)
      ctx.stroke()
    },
  },
  ...REEF_SPECIES,
  ...POKEMON_SPECIES,
]
