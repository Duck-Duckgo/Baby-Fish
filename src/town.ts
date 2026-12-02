import { drawOfficialArt, type OfficialArtId } from './official-art.ts'

/** Original SpongeBob character and landmark artwork, bundled locally without redrawing. */
const TAU = Math.PI * 2

export type TownCharacterKind = 'sponge' | 'star' | 'tentacle' | 'crab'
export type TownBuildingKind = 'pineapple' | 'krusty-krab'

export interface TownBuilding {
  kind: TownBuildingKind
  x: number
  scale: number
}

export interface TownCharacter {
  kind: TownCharacterKind
  name: string
  x: number
  y: number
  facing: 1 | -1
  speed: number
  phase: number
  bobPhase: number
  wanderTimer: number
  targetX: number
  scale: number
}

export interface TownState {
  buildings: TownBuilding[]
  characters: TownCharacter[]
}

const NAMES: Record<TownCharacterKind, string> = {
  sponge: '海绵宝宝',
  star: '派大星',
  tentacle: '章鱼哥',
  crab: '蟹老板',
}

const CHARACTER_ART: Record<TownCharacterKind, { id: OfficialArtId; height: number }> = {
  sponge: { id: 'spongebob', height: 66 },
  star: { id: 'patrick', height: 68 },
  tentacle: { id: 'squidward', height: 78 },
  crab: { id: 'mr-krabs', height: 70 },
}

export function createTown(width: number, sandTop: (x: number) => number, scale: number): TownState {
  const s = Math.max(0.7, Math.min(1.35, scale))
  const buildings: TownBuilding[] = [
    { kind: 'pineapple', x: width * 0.16, scale: s * 1.05 },
    { kind: 'krusty-krab', x: width * 0.78, scale: s },
  ]

  const kinds: TownCharacterKind[] = ['sponge', 'star', 'tentacle', 'crab']
  const characters = kinds.map((kind, i): TownCharacter => {
    const x = width * (0.28 + i * 0.14)
    return {
      kind,
      name: NAMES[kind],
      x,
      y: sandTop(x),
      facing: i % 2 === 0 ? 1 : -1,
      speed: (18 + i * 4) * s,
      phase: Math.random() * TAU,
      bobPhase: Math.random() * TAU,
      wanderTimer: 1 + Math.random() * 2,
      targetX: x,
      scale: s * 1.25,
    }
  })

  return { buildings, characters }
}

export function updateTown(
  town: TownState,
  dt: number,
  width: number,
  sandTop: (x: number) => number,
  time: number,
) {
  const margin = Math.max(40, width * 0.08)
  const left = margin
  const right = Math.max(left + 20, width - margin)

  for (const c of town.characters) {
    c.phase += dt * 6
    c.wanderTimer -= dt
    if (c.wanderTimer <= 0 || Math.abs(c.x - c.targetX) < 6) {
      c.targetX = left + Math.random() * (right - left)
      c.wanderTimer = 2.5 + Math.random() * 4
    }

    const dir = Math.sign(c.targetX - c.x) || c.facing
    c.facing = dir < 0 ? -1 : 1
    c.x += dir * c.speed * dt
    c.x = Math.min(right, Math.max(left, c.x))
    c.y = sandTop(c.x) - 2 + Math.sin(time * 2.2 + c.bobPhase) * 1.2
  }
}

export function drawTownBuildings(
  ctx: CanvasRenderingContext2D,
  town: TownState,
  sandTop: (x: number) => number,
) {
  for (const b of town.buildings) {
    const y = sandTop(b.x) + 3
    const pineapple = b.kind === 'pineapple'
    ctx.save()
    ctx.translate(b.x, y)
    ctx.scale(b.scale, b.scale)
    drawOfficialArt(ctx, pineapple ? 'pineapple-house' : 'krusty-krab', 0, pineapple ? 154 : 126)
    ctx.restore()
  }
}

export function drawTownCharacters(ctx: CanvasRenderingContext2D, town: TownState) {
  const ordered = [...town.characters].sort((a, b) => a.y - b.y)
  for (const c of ordered) {
    const art = CHARACTER_ART[c.kind]
    const bounce = Math.abs(Math.sin(c.phase)) * 1.4
    ctx.save()
    ctx.translate(c.x, c.y - bounce)
    ctx.scale(c.facing * c.scale, c.scale)
    drawOfficialArt(ctx, art.id, 3, art.height)
    ctx.restore()
  }
}
