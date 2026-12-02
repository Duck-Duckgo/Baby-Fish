export const OFFICIAL_ART_MANIFEST = [
  { id: 'spongebob', name: '海绵宝宝', src: '/characters/spongebob.svg' },
  { id: 'patrick', name: '派大星', src: '/characters/patrick.png' },
  { id: 'squidward', name: '章鱼哥', src: '/characters/squidward.png' },
  { id: 'mr-krabs', name: '蟹老板', src: '/characters/mr-krabs.png' },
  { id: 'pineapple-house', name: '菠萝屋', src: '/characters/pineapple-house.png' },
  { id: 'krusty-krab', name: '蟹堡王', src: '/characters/krusty-krab.png' },
  { id: 'maruko', name: '樱桃小丸子', src: '/characters/maruko.png' },
] as const

export type OfficialArtId = (typeof OFFICIAL_ART_MANIFEST)[number]['id']

const images = new Map<OfficialArtId, HTMLImageElement>()

/** Preload every bundled original image; the aquarium never substitutes redrawn placeholders. */
export async function loadOfficialArt() {
  await Promise.all(OFFICIAL_ART_MANIFEST.map(async (info) => {
    const image = new Image()
    image.decoding = 'async'
    const loaded = new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error(`Unable to load official artwork: ${info.name}`))
    })
    image.src = info.src
    images.set(info.id, image)
    await loaded
    if (image.naturalWidth === 0 || image.naturalHeight === 0) {
      throw new Error(`Empty official artwork: ${info.name}`)
    }
  }))
}

/** Draw with uniform scaling only. The caller may mirror the canvas for travel direction. */
export function drawOfficialArt(
  ctx: CanvasRenderingContext2D,
  id: OfficialArtId,
  baseline: number,
  height: number,
) {
  const image = images.get(id)
  if (!image?.complete || image.naturalWidth === 0 || image.naturalHeight === 0) return
  const width = height * image.naturalWidth / image.naturalHeight
  ctx.drawImage(image, -width / 2, baseline - height, width, height)
}
