import type { Species, SwimStyle, Zone } from './species.ts'

interface PokemonDefinition {
  slug: string
  dex: number
  name: string
  fact: string
  zone: Zone
  size: [number, number]
  speed: [number, number]
  style?: SwimStyle
  halfHeight?: number
}

export interface PokemonSpriteInfo {
  id: string
  dex: number
  name: string
  src: string
}

const sprites = new Map<number, HTMLImageElement>()

// Unmodified official Pokedex artwork, bundled locally for fully static hosting.
// Source: https://assets.pokemon.com/assets/cms2/img/pokedex/full/{dex}.png
const DEFINITIONS: readonly PokemonDefinition[] = [
  { slug: 'magikarp', dex: 129, name: '鲤鱼王', fact: '只会扑腾也很努力的小锦鲤', zone: 'middle', size: [46, 62], speed: [18, 30] },
  { slug: 'gyarados', dex: 130, name: '暴鲤龙', fact: '蓝色长龙，威风地巡游水中', zone: 'any', size: [92, 122], speed: [30, 48], style: 'eel', halfHeight: 0.43 },
  { slug: 'goldeen', dex: 118, name: '角金鱼', fact: '白裙一样的鳍，头上尖尖角', zone: 'upper', size: [44, 60], speed: [22, 36] },
  { slug: 'seaking', dex: 119, name: '金鱼王', fact: '金色大角，游起来像小旗帜', zone: 'middle', size: [58, 76], speed: [25, 40] },
  { slug: 'horsea', dex: 116, name: '墨海马', fact: '卷卷尾巴，会喷墨的小海马', zone: 'middle', size: [36, 50], speed: [12, 22], style: 'hover' },
  { slug: 'seadra', dex: 117, name: '海刺龙', fact: '背鳍张开，警惕地慢慢游', zone: 'middle', size: [48, 64], speed: [16, 27], style: 'hover' },
  { slug: 'kingdra', dex: 230, name: '刺龙王', fact: '深海里身姿优雅的长吻龙王', zone: 'lower', size: [66, 86], speed: [24, 40] },
  { slug: 'staryu', dex: 120, name: '海星星', fact: '金色星星，中间宝石亮晶晶', zone: 'lower', size: [38, 52], speed: [10, 20], style: 'hover' },
  { slug: 'starmie', dex: 121, name: '宝石海星', fact: '紫色双层海星，核心会发光', zone: 'any', size: [50, 68], speed: [18, 30], style: 'hover' },
  { slug: 'psyduck', dex: 54, name: '可达鸭', fact: '抱着脑袋发呆，也会努力游泳', zone: 'upper', size: [48, 64], speed: [12, 22], style: 'hover' },
  { slug: 'golduck', dex: 55, name: '哥达鸭', fact: '红色额珠，水中速度特别快', zone: 'any', size: [62, 82], speed: [32, 52], style: 'dart' },
  { slug: 'poliwag', dex: 60, name: '蚊香蝌蚪', fact: '肚皮上的蚊香纹跟着尾巴摇', zone: 'middle', size: [36, 50], speed: [18, 30] },
  { slug: 'poliwhirl', dex: 61, name: '蚊香君', fact: '长出小手，还是喜欢水中散步', zone: 'middle', size: [48, 64], speed: [16, 28] },
  { slug: 'poliwrath', dex: 62, name: '蚊香泳士', fact: '戴着白手套的游泳健将', zone: 'any', size: [62, 82], speed: [28, 44], style: 'dart' },
  { slug: 'slowpoke', dex: 79, name: '呆呆兽', fact: '慢悠悠，尾巴掉进水里也不急', zone: 'floor', size: [54, 74], speed: [8, 15], style: 'bottom' },
  { slug: 'slowbro', dex: 80, name: '呆壳兽', fact: '尾巴背着贝壳，依然很淡定', zone: 'floor', size: [68, 90], speed: [10, 18], style: 'bottom' },
  { slug: 'krabby', dex: 98, name: '大钳蟹', fact: '两只钳子咔哒咔哒打招呼', zone: 'floor', size: [40, 56], speed: [12, 22], style: 'bottom' },
  { slug: 'kingler', dex: 99, name: '巨钳蟹', fact: '一边大钳子，走起来很有气势', zone: 'floor', size: [58, 78], speed: [14, 24], style: 'bottom' },
  { slug: 'shellder', dex: 90, name: '大舌贝', fact: '贝壳一开，露出调皮的小舌头', zone: 'floor', size: [38, 54], speed: [8, 16], style: 'bottom' },
  { slug: 'cloyster', dex: 91, name: '刺甲贝', fact: '层层尖刺保护着神秘的核心', zone: 'lower', size: [54, 72], speed: [14, 24], style: 'hover' },
  { slug: 'tentacool', dex: 72, name: '玛瑙水母', fact: '透明伞盖下飘着细长触手', zone: 'any', size: [42, 58], speed: [10, 20], style: 'hover' },
  { slug: 'tentacruel', dex: 73, name: '毒刺水母', fact: '红宝石般的斑点在水中闪烁', zone: 'lower', size: [58, 78], speed: [16, 27], style: 'hover' },
  { slug: 'lapras', dex: 131, name: '拉普拉斯', fact: '背着小壳，喜欢唱歌的温柔乘客', zone: 'any', size: [88, 118], speed: [18, 30], style: 'glide' },
  { slug: 'vaporeon', dex: 134, name: '水伊布', fact: '鱼鳍耳朵和毛茸茸的白色领圈', zone: 'any', size: [58, 78], speed: [25, 42] },
  { slug: 'omanyte', dex: 138, name: '菊石兽', fact: '古老螺旋壳里伸出小触手', zone: 'lower', size: [42, 58], speed: [10, 19], style: 'bottom' },
  { slug: 'omastar', dex: 139, name: '多刺菊石兽', fact: '带刺的化石壳，来自遥远海洋', zone: 'floor', size: [58, 78], speed: [12, 22], style: 'bottom' },
  { slug: 'kabuto', dex: 140, name: '化石盔', fact: '扁扁的小盔甲，贴在沙上慢慢走', zone: 'floor', size: [38, 54], speed: [8, 16], style: 'bottom' },
  { slug: 'kabutops', dex: 141, name: '镰刀盔', fact: '两把镰刀形前肢，行动迅速', zone: 'lower', size: [62, 84], speed: [28, 46], style: 'dart' },
  { slug: 'chinchou', dex: 170, name: '灯笼鱼', fact: '两根小灯笼，照亮深蓝海水', zone: 'lower', size: [42, 58], speed: [14, 24], style: 'hover' },
  { slug: 'lanturn', dex: 171, name: '电灯怪', fact: '双灯一闪，深海也不怕黑', zone: 'lower', size: [58, 78], speed: [18, 30], style: 'hover' },
  { slug: 'marill', dex: 183, name: '玛力露', fact: '圆尾巴像一颗蓝色小浮球', zone: 'upper', size: [40, 56], speed: [14, 25], style: 'hover' },
  { slug: 'azumarill', dex: 184, name: '玛力露丽', fact: '长耳朵和大肚皮，浮水高手', zone: 'middle', size: [54, 74], speed: [18, 30], style: 'hover' },
  { slug: 'wooper', dex: 194, name: '乌波', fact: '粉色外鳃，笑呵呵地漂着', zone: 'floor', size: [44, 60], speed: [10, 19], style: 'bottom' },
  { slug: 'quagsire', dex: 195, name: '沼王', fact: '圆圆笑脸，最喜欢软软的河床', zone: 'floor', size: [60, 82], speed: [12, 22], style: 'bottom' },
  { slug: 'qwilfish', dex: 211, name: '千针鱼', fact: '气鼓鼓的小刺球，别靠太近', zone: 'middle', size: [42, 58], speed: [14, 25], style: 'hover' },
  { slug: 'corsola', dex: 222, name: '太阳珊瑚', fact: '粉嫩珊瑚枝，会随着水流摇摆', zone: 'floor', size: [40, 56], speed: [7, 14], style: 'hover' },
  { slug: 'remoraid', dex: 223, name: '铁炮鱼', fact: '身体像小水枪，直线冲刺', zone: 'middle', size: [44, 60], speed: [34, 54], style: 'dart', halfHeight: 0.32 },
  { slug: 'octillery', dex: 224, name: '章鱼桶', fact: '圆圆红脑袋，嘴巴像小喷嘴', zone: 'lower', size: [48, 66], speed: [16, 28], style: 'hover' },
  { slug: 'mantine', dex: 226, name: '巨翅飞鱼', fact: '展开双翼，在水里安静滑翔', zone: 'any', size: [80, 110], speed: [24, 40], style: 'glide', halfHeight: 0.4 },
  { slug: 'mudkip', dex: 258, name: '水跃鱼', fact: '橙色头鳍能感觉水流变化', zone: 'floor', size: [44, 60], speed: [16, 28], style: 'bottom' },
  { slug: 'marshtomp', dex: 259, name: '沼跃鱼', fact: '两颊鱼鳍张开，泥水里也灵活', zone: 'floor', size: [58, 78], speed: [20, 34], style: 'bottom' },
  { slug: 'swampert', dex: 260, name: '巨沼怪', fact: '强壮的沼泽守护者，划水有力', zone: 'lower', size: [76, 102], speed: [28, 44] },
  { slug: 'lotad', dex: 270, name: '莲叶童子', fact: '头顶小莲叶，像一只漂浮小船', zone: 'surface', size: [42, 58], speed: [8, 16], style: 'hover' },
  { slug: 'lombre', dex: 271, name: '莲帽小童', fact: '莲叶帽子下面藏着调皮笑脸', zone: 'upper', size: [54, 74], speed: [14, 24], style: 'hover' },
  { slug: 'ludicolo', dex: 272, name: '乐天河童', fact: '听见节奏就会快乐摇摆', zone: 'middle', size: [68, 90], speed: [18, 30], style: 'hover' },
  { slug: 'wingull', dex: 278, name: '长翅鸥', fact: '展开长翅膀，贴着水面滑行', zone: 'surface', size: [50, 70], speed: [30, 48], style: 'glide', halfHeight: 0.38 },
  { slug: 'carvanha', dex: 318, name: '利牙鱼', fact: '小红肚皮，牙齿尖尖却很精神', zone: 'middle', size: [48, 66], speed: [38, 60], style: 'dart', halfHeight: 0.34 },
  { slug: 'sharpedo', dex: 319, name: '巨牙鲨', fact: '像鱼雷一样冲刺的深海猎手', zone: 'any', size: [70, 96], speed: [48, 72], style: 'dart', halfHeight: 0.34 },
  { slug: 'wailmer', dex: 320, name: '吼吼鲸', fact: '圆圆蓝鲸鱼，开心时喷小水花', zone: 'any', size: [74, 100], speed: [15, 27], style: 'glide' },
  { slug: 'wailord', dex: 321, name: '吼鲸王', fact: '鱼缸里的温柔巨兽，慢慢游', zone: 'any', size: [110, 145], speed: [18, 30], style: 'glide' },
]

export const POKEMON_SPRITE_MANIFEST: readonly PokemonSpriteInfo[] = DEFINITIONS.map((definition) => ({
  id: `pokemon-${definition.slug}`,
  dex: definition.dex,
  name: definition.name,
  src: `/pokemon/${definition.dex}.png`,
}))

/** Load every local official image before starting the aquarium, so no placeholder is ever drawn. */
export async function loadPokemonSprites() {
  await Promise.all(POKEMON_SPRITE_MANIFEST.map(async (info) => {
    const image = new Image()
    image.decoding = 'async'
    image.src = info.src
    sprites.set(info.dex, image)
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error(`Unable to load official artwork for #${info.dex} ${info.name}`))
    })
    if (image.naturalWidth === 0 || image.naturalHeight === 0) {
      throw new Error(`Empty official artwork for #${info.dex} ${info.name}`)
    }
  }))
}

function pokemon(definition: PokemonDefinition): Species {
  const style = definition.style ?? 'cruise'
  const halfHeight = definition.halfHeight ?? 0.46
  return {
    id: `pokemon-${definition.slug}`,
    name: definition.name,
    fact: definition.fact,
    size: definition.size,
    speed: definition.speed,
    zone: definition.zone,
    style,
    tailHz: 0,
    mouth: [0.34, 0],
    halfHeight,
    chase: style === 'dart' ? 280 : 220,
    // Official artwork stays upright and is only scaled uniformly or mirrored for travel direction.
    upright: true,
    bob: style === 'hover' ? 0.025 : style === 'glide' ? 0.015 : undefined,
    draw(ctx) {
      const image = sprites.get(definition.dex)
      if (!image?.complete || image.naturalWidth === 0 || image.naturalHeight === 0) return
      const scale = Math.min(1 / image.naturalWidth, halfHeight * 2 / image.naturalHeight)
      const width = image.naturalWidth * scale
      const height = image.naturalHeight * scale
      ctx.drawImage(image, -width / 2, -height / 2, width, height)
    },
  }
}

export const POKEMON_SPECIES: readonly Species[] = DEFINITIONS.map(pokemon)
