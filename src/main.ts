import './style.css'
import { loadPokemonSprites } from './pokemon-species.ts'
import { loadOfficialArt } from './official-art.ts'
import {
  Aquarium,
  FOOD_UPGRADE_COST,
  GODZILLA_COST,
  LAZIJI_COST,
  MAX_FISH,
  TREASURE_COST,
  type AquariumStats,
} from './aquarium.ts'

function setAction(button: HTMLButtonElement, label: string, cost?: number) {
  const labelElement = button.querySelector<HTMLElement>('.action-label')
  const costElement = button.querySelector<HTMLElement>('.action-cost')
  if (labelElement) labelElement.textContent = label
  if (costElement) {
    costElement.textContent = cost === undefined ? '' : String(cost)
    costElement.hidden = cost === undefined
  }
  button.setAttribute('aria-label', cost === undefined ? label : `${label}，需要 ${cost} 钻石`)
}

function start() {
  const canvas = document.querySelector<HTMLCanvasElement>('#tank')
  const addButton = document.querySelector<HTMLButtonElement>('#add-fish')
  const diamondCount = document.querySelector<HTMLElement>('#diamond-count')
  const fishStats = document.querySelector<HTMLElement>('#fish-stats')
  const kaijuAction = document.querySelector<HTMLButtonElement>('#kaiju-action')
  const foodUpgrade = document.querySelector<HTMLButtonElement>('#food-upgrade')
  const lazijiBuy = document.querySelector<HTMLButtonElement>('#laziji-buy')
  const treasureBuy = document.querySelector<HTMLButtonElement>('#treasure-buy')
  const godzillaStatus = document.querySelector<HTMLElement>('#godzilla-status')
  const medalBadge = document.querySelector<HTMLElement>('#dongying-medal')
  const treasureModal = document.querySelector<HTMLElement>('#treasure-modal')
  const treasureChest = document.querySelector<HTMLElement>('#treasure-chest')
  const treasureConfirm = document.querySelector<HTMLButtonElement>('#treasure-confirm')
  const resources = document.querySelector<HTMLElement>('.resources')
  const shopToggle = document.querySelector<HTMLButtonElement>('#shop-toggle')
  const feedHint = document.querySelector<HTMLElement>('#feed-hint')
  const toast = document.querySelector<HTMLElement>('#toast')
  if (
    !canvas ||
    !addButton ||
    !diamondCount ||
    !fishStats ||
    !kaijuAction ||
    !foodUpgrade ||
    !lazijiBuy ||
    !treasureBuy ||
    !godzillaStatus ||
    !medalBadge ||
    !treasureModal ||
    !treasureChest ||
    !treasureConfirm ||
    !resources ||
    !shopToggle ||
    !feedHint ||
    !toast
  ) {
    return
  }

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    addButton.disabled = true
    kaijuAction.disabled = true
    foodUpgrade.disabled = true
    lazijiBuy.disabled = true
    treasureBuy.disabled = true
    toast.textContent = '当前浏览器无法绘制鱼缸，请换用新版浏览器打开。'
    toast.classList.add('is-visible')
    return
  }

  let toastTimer: ReturnType<typeof setTimeout> | undefined
  const showToast = (message: string) => {
    if (toastTimer) clearTimeout(toastTimer)
    toast.textContent = message
    toast.classList.add('is-visible')
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600)
  }

  const syncResources = (stats: AquariumStats) => {
    diamondCount.textContent = String(stats.diamonds)
    fishStats.textContent = `${stats.fish} 条鱼 · ${stats.species} 个品种`
    addButton.disabled = stats.fish >= MAX_FISH
    addButton.title = stats.fish >= MAX_FISH ? '鱼缸已经住满啦' : '随机迎接一种新鱼'

    if (stats.hasGodzilla) {
      godzillaStatus.hidden = false
      godzillaStatus.textContent = `Lv.${stats.godzillaLevel} · 可驱赶 ${stats.godzillaCharges} 次`
      if (stats.godzillaMaxed) {
        setAction(kaijuAction, '哥斯拉已满级')
        kaijuAction.disabled = true
        kaijuAction.classList.add('is-owned')
      } else {
        setAction(kaijuAction, '升级哥斯拉', GODZILLA_COST)
        kaijuAction.disabled = stats.diamonds < GODZILLA_COST
        kaijuAction.classList.remove('is-owned')
      }
    } else {
      godzillaStatus.hidden = true
      setAction(kaijuAction, '召唤哥斯拉', GODZILLA_COST)
      kaijuAction.disabled = stats.diamonds < GODZILLA_COST
      kaijuAction.classList.remove('is-owned')
    }

    if (stats.foodUpgraded) {
      setAction(foodUpgrade, '汉堡鱼食已启用')
      foodUpgrade.disabled = true
      foodUpgrade.classList.add('is-owned')
    } else {
      setAction(foodUpgrade, '升级鱼食', FOOD_UPGRADE_COST)
      foodUpgrade.disabled = stats.diamonds < FOOD_UPGRADE_COST
      foodUpgrade.classList.remove('is-owned')
    }

    if (stats.lazijiOwned) {
      setAction(lazijiBuy, stats.marukoBanished ? '坏KiKi已封印' : '辣子鸡已就绪')
      lazijiBuy.disabled = true
      lazijiBuy.classList.add('is-owned')
    } else {
      setAction(lazijiBuy, '购买辣子鸡', LAZIJI_COST)
      lazijiBuy.disabled = stats.diamonds < LAZIJI_COST
      lazijiBuy.classList.remove('is-owned')
    }

    if (stats.medalOwned) {
      setAction(treasureBuy, '大宝藏已开启')
      treasureBuy.disabled = true
      treasureBuy.classList.add('is-owned')
      medalBadge.hidden = false
    } else {
      setAction(treasureBuy, '开启大宝藏', TREASURE_COST)
      treasureBuy.disabled = stats.diamonds < TREASURE_COST
      treasureBuy.classList.remove('is-owned')
      medalBadge.hidden = true
    }
  }

  const aquarium = new Aquarium(ctx, {
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    onStatsChange: syncResources,
  })

  const openTreasureRitual = () => {
    treasureModal.hidden = false
    treasureModal.classList.remove('is-revealed')
    treasureChest.classList.remove('is-open')
    treasureConfirm.focus()
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        treasureChest.classList.add('is-open')
        treasureModal.classList.add('is-revealed')
      })
    })
  }

  const closeTreasureRitual = () => {
    aquarium.claimMedal()
    treasureModal.hidden = true
    treasureModal.classList.remove('is-revealed')
    treasureChest.classList.remove('is-open')
    canvas.focus()
    showToast('东营认可已放进你的收藏')
  }

  let lastFrame = performance.now()
  const frame = (now: number) => {
    const dt = Math.min((now - lastFrame) / 1000, 1 / 20)
    lastFrame = now
    if (document.visibilityState !== 'hidden') {
      aquarium.update(dt)
      aquarium.render()
    }
    requestAnimationFrame(frame)
  }

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    aquarium.resize(width, height)
  }

  const desktopShop = window.matchMedia('(min-width: 701px)')
  const setShopOpen = (open: boolean) => {
    resources.classList.toggle('is-open', open)
    shopToggle.setAttribute('aria-expanded', String(open))
  }
  setShopOpen(desktopShop.matches)
  desktopShop.addEventListener('change', (event) => setShopOpen(event.matches))
  shopToggle.addEventListener('click', () => setShopOpen(!resources.classList.contains('is-open')))

  resize()
  new ResizeObserver(() => resize()).observe(canvas)
  const area = canvas.clientWidth * canvas.clientHeight
  aquarium.populate(Math.min(12, Math.max(6, Math.round(area / 90000))))
  syncResources(aquarium.stats)

  const params = new URLSearchParams(location.search)
  if (import.meta.env.DEV || params.has('monster') || params.has('showcase') || params.has('demo')) {
    ;(window as Window & { __aquarium?: Aquarium }).__aquarium = aquarium
  }
  if (params.has('showcase')) {
    document.querySelectorAll<HTMLElement>('.ui-chrome').forEach((element) => {
      element.style.display = 'none'
    })
    aquarium.showcase()
  }
  if (params.has('monster')) requestAnimationFrame(() => aquarium.spawnMonsterNow())
  if (params.has('demo')) {
    requestAnimationFrame(() => {
      aquarium.seedDemo()
      if (aquarium.buyTreasure()) openTreasureRitual()
      syncResources(aquarium.stats)
    })
  }

  const sprinkleAt = (x: number, y: number) => {
    aquarium.sprinkle(x, y)
    feedHint.classList.add('is-used')
  }

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect()
    sprinkleAt(event.clientX - rect.left, event.clientY - rect.top)
  })
  canvas.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    sprinkleAt(canvas.clientWidth * 0.5, canvas.clientHeight * 0.32)
  })

  addButton.addEventListener('click', () => {
    const kind = aquarium.addFish()
    showToast(kind ? `${kind.name}入住啦，点一点水面喂它吧` : '鱼缸住满啦，先陪陪这些小鱼吧')
  })

  kaijuAction.addEventListener('click', () => {
    const upgrading = aquarium.hasGodzilla
    const success = upgrading ? aquarium.upgradeGodzilla() : aquarium.buyGodzilla()
    if (success) showToast(upgrading ? `哥斯拉升级到 Lv.${aquarium.godzillaLevel}` : '哥斯拉来了，鱼缸有人守护了')
  })

  foodUpgrade.addEventListener('click', () => {
    if (aquarium.buyFoodUpgrade()) showToast('汉堡鱼食已启用，营养变成 5 倍')
  })

  lazijiBuy.addEventListener('click', () => {
    if (aquarium.buyLaziji()) showToast('辣子鸡已备好，坏KiKi不敢再来啦')
  })

  treasureBuy.addEventListener('click', () => {
    if (!aquarium.buyTreasure()) return
    openTreasureRitual()
  })
  treasureConfirm.addEventListener('click', closeTreasureRitual)

  requestAnimationFrame(frame)
}

Promise.all([loadPokemonSprites(), loadOfficialArt()]).then(start).catch((error: unknown) => {
  console.error(error)
  const toast = document.querySelector<HTMLElement>('#toast')
  if (toast) {
    toast.textContent = '官方角色形象未能载入，请刷新后重试。'
    toast.classList.add('is-visible')
  }
})
