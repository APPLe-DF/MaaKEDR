import type { ClientConfig } from 'vuepress/client'

type AppRouter = NonNullable<Parameters<NonNullable<ClientConfig['enhance']>>[0]['router']>
type ScrollBehaviorFn = NonNullable<AppRouter['options']['scrollBehavior']>

/** 回顶动画最短/最长时长（ms），长文档最多半秒出头。 */
const MIN_DURATION = 240
const MAX_DURATION = 560
/** 回顶结束后继续保留 auto !important 的时间，确保原生平滑动画彻底停住再交还平滑。 */
const SCROLL_UNLOCK_DELAY_MS = 400
/** 回顶完成后继续忽略迟到同页锚点滚动的时间窗（ms）。 */
const STALE_SCROLL_GUARD_MS = 2200
/**
 * 手指位移超过该像素才视为用户主动滑动屏幕并中止回顶。
 * 点完右下角按钮后拇指抬起或轻擦屏幕（8–16px 左右）在手机上极其常见：
 * 原生 smooth 一旦超 touch slop 就会取消平滑滚动，页面就停在半路。
 */
const TOUCH_TAKEOVER_PX = 18

/**
 * 接管主题右下角「回到顶部」按钮，并加固 vue-router 的 scrollBehavior。
 *
 * 原版问题：
 * 1. 按钮只执行 `window.scrollTo({ top: 0, behavior: 'smooth' })`，原生平滑滚动遇到触控手势、
 *    残余惯性、主线程卡顿或手机地址栏伸缩会被中止，停在半路。
 * 2. 回顶只改滚动位置，不清 URL 上的 #hash，也不更新当前历史条目的 history.state.scroll。
 *    后续系统返回手势、切后台再回来或前进后退会按残留 hash / 旧滚动位置跳回中途。
 * 3. 回顶前刚触发过目录/大纲跳转、或正在加载带 hash 的新页面时，异步完成的 handleScroll 可能在
 *    回顶途中甚至回顶结束后才执行（vue-router 5.1 拿到异步位置后不校验当前路由），把页面拽回中途。
 * 4. 主题 useActiveAnchor 的 updateHash 通过「把 router.options.scrollBehavior 临时设为 undefined
 *    再恢复」来避免滚动；两次防抖写回重叠时会把 undefined 永久写回，导致之后换页根本不滚动。
 */
export function setupBackToTop(router: AppRouter): void {
  if (typeof window === 'undefined') return

  let rafId: number | null = null
  let active = false
  let runId = 0
  let unlockTimer: ReturnType<typeof setTimeout> | null = null
  let guardUntil = 0
  let touchOrigin: { x: number; y: number } | null = null

  /**
   * 需要静默跳过滚动的 fullPath（一次性令牌，带超时兜底）。
   * 来源：主题 updateHash 的临时静默 replace、以及我们自己的清 hash replace。
   * 用字符串匹配可以同时覆盖正常导航（to.fullPath）与重复导航（handleScroll 传入 from.fullPath，两者相等）。
   */
  const silentFullPaths = new Map<string, ReturnType<typeof setTimeout>>()

  const markSilentTarget = (target: Parameters<AppRouter['resolve']>[0]) => {
    const { fullPath } = router.resolve(target)
    const prev = silentFullPaths.get(fullPath)
    if (prev !== undefined) clearTimeout(prev)
    const timer = setTimeout(() => silentFullPaths.delete(fullPath), 1000)
    silentFullPaths.set(fullPath, timer)
  }

  const consumeSilentTarget = (fullPath: string): boolean => {
    const timer = silentFullPaths.get(fullPath)
    if (timer === undefined) return false
    clearTimeout(timer)
    silentFullPaths.delete(fullPath)
    return true
  }

  const lockScrollBehavior = () => {
    if (unlockTimer !== null) {
      clearTimeout(unlockTimer)
      unlockTimer = null
    }
    document.documentElement.style.setProperty('scroll-behavior', 'auto', 'important')
  }

  const unlockScrollBehaviorLater = (delay: number) => {
    if (unlockTimer !== null) clearTimeout(unlockTimer)
    unlockTimer = setTimeout(() => {
      unlockTimer = null
      if (!active) document.documentElement.style.removeProperty('scroll-behavior')
    }, delay)
  }

  const scrollToInstant = (top: number) => {
    lockScrollBehavior()
    window.scrollTo(0, top)
  }

  /** 同步当前历史条目的 saved scroll，避免系统返回手势/历史恢复使用旧的中途坐标。 */
  const syncHistoryScroll = (top: number) => {
    try {
      const state = window.history.state
      if (state && typeof state === 'object') {
        window.history.replaceState({ ...state, scroll: { left: 0, top } }, '')
      }
    } catch {
      // 受限 WebView 下 replaceState 可能抛错，忽略即可
    }
  }

  /** 清掉 URL 与 route 上的 #hash（replace 不新增历史记录，同时保持 router.currentRoute 同步）。 */
  const clearHashViaRouter = (): Promise<unknown> => {
    const current = router.currentRoute.value
    if (!current.hash && !window.location.hash) return Promise.resolve()
    const target = { path: current.path, query: current.query, hash: '' }
    markSilentTarget(target)
    return router.replace({ ...target, state: { scroll: { left: 0, top: 0 } } }).catch(() => undefined)
  }

  const onTouchStart = (event: TouchEvent) => {
    const target = event.target instanceof Element ? event.target : null
    if (target?.closest('.vp-back-to-top')) {
      touchOrigin = null
      return
    }
    const touch = event.touches[0]
    touchOrigin = touch ? { x: touch.clientX, y: touch.clientY } : null
  }

  const onTouchMove = (event: TouchEvent) => {
    if (!touchOrigin) return
    const touch = event.touches[0]
    if (!touch) return
    const dx = touch.clientX - touchOrigin.x
    const dy = touch.clientY - touchOrigin.y
    if (dx * dx + dy * dy >= TOUCH_TAKEOVER_PX * TOUCH_TAKEOVER_PX) {
      touchOrigin = null
      finish('user')
    }
  }

  const onTouchEnd = () => {
    touchOrigin = null
  }

  const onWheel = () => finish('user')

  const onKeyDown = (event: KeyboardEvent) => {
    if (['ArrowDown', 'PageDown', 'End', ' '].includes(event.key)) finish('user')
  }

  const detachInterruptListeners = () => {
    document.removeEventListener('touchstart', onTouchStart, true)
    document.removeEventListener('touchmove', onTouchMove, true)
    document.removeEventListener('touchend', onTouchEnd, true)
    document.removeEventListener('touchcancel', onTouchEnd, true)
    document.removeEventListener('wheel', onWheel, true)
    window.removeEventListener('keydown', onKeyDown, true)
    touchOrigin = null
  }

  /**
   * 结束回顶。
   * - done：已回到顶部，清 hash、同步历史位置并延迟交还平滑滚动。
   * - user：用户主动触摸/滚轮/按键接管，不强拉位置，也不改当前 URL hash。
   * - cancel：切到了别的页面，只清理现场，让新页面正常的定位照常执行。
   */
  function finish(reason: 'done' | 'user' | 'cancel') {
    if (!active) return
    active = false
    runId += 1
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
    detachInterruptListeners()

    if (reason === 'done') {
      guardUntil = performance.now() + STALE_SCROLL_GUARD_MS
      const myRun = runId
      scrollToInstant(0)
      syncHistoryScroll(0)
      clearHashViaRouter().then(() => {
        if (runId !== myRun || active) return
        scrollToInstant(0)
        syncHistoryScroll(0)
        unlockScrollBehaviorLater(SCROLL_UNLOCK_DELAY_MS)
      })
    } else if (reason === 'user') {
      guardUntil = performance.now() + 800
      syncHistoryScroll(window.scrollY)
      unlockScrollBehaviorLater(120)
    } else {
      guardUntil = 0
      unlockScrollBehaviorLater(0)
    }
  }

  const start = () => {
    if (active) finish('cancel')
    runId += 1
    active = true

    // 立刻停掉进行中的原生平滑滚动 / 惯性滚动，并预先清掉 URL 残留锚点，
    // 避免回顶途中浏览器因 hash 定位再次跳回中途小节。
    const startY = window.scrollY || document.documentElement.scrollTop || 0
    scrollToInstant(startY)
    if (window.location.hash || router.currentRoute.value.hash) {
      clearHashViaRouter()
    }

    if (startY <= 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      scrollToInstant(0)
      finish('done')
      return
    }

    const duration = Math.min(MAX_DURATION, Math.max(MIN_DURATION, startY * 0.045))
    let startTime: number | null = null

    document.addEventListener('touchstart', onTouchStart, { capture: true, passive: true })
    document.addEventListener('touchmove', onTouchMove, { capture: true, passive: true })
    document.addEventListener('touchend', onTouchEnd, { capture: true, passive: true })
    document.addEventListener('touchcancel', onTouchEnd, { capture: true, passive: true })
    document.addEventListener('wheel', onWheel, { capture: true, passive: true })
    window.addEventListener('keydown', onKeyDown, true)

    const tick = (now: number) => {
      if (!active) return
      if (startTime === null) startTime = now
      const progress = Math.min(1, (now - startTime) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      const currentY = window.scrollY

      if (progress >= 1 || currentY <= 1) {
        scrollToInstant(0)
        finish('done')
        return
      }

      // 闭环：正常沿轨迹走；若被外部因素推到了更低的预期位置，也以当前位置向顶部收敛
      const targetY = Math.round(startY * (1 - eased))
      scrollToInstant(Math.min(currentY, targetY))
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
  }

  // 捕获阶段拦截主题按钮自身的 window.scrollTo({ behavior: 'smooth' })，对触屏与键盘激活同样生效
  document.addEventListener(
    'click',
    (event) => {
      const target = event.target instanceof Element ? event.target : null
      if (!target) return
      if (target.closest('.vp-back-to-top')) {
        event.preventDefault()
        event.stopPropagation()
        event.stopImmediatePropagation()
        start()
        return
      }
      // 用户明确点击了锚点链接：解除守卫，确保跳转锚点照常生效
      if (target.closest('a[href*="#"]')) guardUntil = 0
    },
    true,
  )

  // 用户主动按浏览器前进/后退（或系统返回手势）时，尊重历史导航，解除迟到滚动守卫
  window.addEventListener(
    'popstate',
    () => {
      guardUntil = 0
      if (active) finish('cancel')
    },
    true,
  )

  // 加固 scrollBehavior。
  // handleScroll 在 finalizeNavigation 里同步执行 `const { scrollBehavior } = options` 读取引用，
  // 到 nextTick 才调用它。因此：
  // - getter 永远返回稳定的非空函数，彻底杜绝并发 updateHash 把 undefined 永久写回导致换页不滚动；
  // - setter 收到 undefined/null 只代表主题进入了「静默写 hash」窗口，用 silentDepth 计数，
  //   在该窗口内调用 router.replace/push 的目标记入一次性静默集合，精确跳过滚动而不误伤用户点锚点。
  let latestScrollBehavior = router.options.scrollBehavior
  let silentDepth = 0

  const stableScrollBehavior: ScrollBehaviorFn = async (to, from, savedPosition) => {
    if (consumeSilentTarget(to.fullPath)) return undefined
    if (active) return undefined

    const isGuardedHash = (targetTo: typeof to, targetFrom: typeof from) =>
      performance.now() < guardUntil && Boolean(targetTo.hash) && targetTo.fullPath !== targetFrom.fullPath

    if (isGuardedHash(to, from)) {
      setTimeout(() => {
        if (!active && performance.now() < guardUntil) clearHashViaRouter()
      }, 0)
      return undefined
    }

    const fn = latestScrollBehavior
    const position =
      fn && fn !== stableScrollBehavior
        ? await fn(to, from, savedPosition)
        : savedPosition || (to.hash ? { el: to.hash, top: 64 } : { top: 0 })

    // 等待期间用户点了回顶（例如等跨页 chunk 加载完才执行到这里），放弃这次过期滚动
    if (active) return undefined
    // 守卫期内迟到的 hash 导航：放弃这次滚动，并清掉被迟到导航写回的 hash
    if (isGuardedHash(to, from)) {
      setTimeout(() => {
        if (!active && performance.now() < guardUntil) clearHashViaRouter()
      }, 0)
      return undefined
    }
    // 已被更新的路由导航取代（vue-router 5.1 未在异步回调里校验 to === currentRoute），放弃过期滚动。
    // 注意：popstate（前进后退）已把 guardUntil 清零，因此不会误伤正常的历史回退。
    if (position && to.fullPath !== router.currentRoute.value.fullPath && performance.now() < guardUntil) {
      return undefined
    }
    return position
  }

  Object.defineProperty(router.options, 'scrollBehavior', {
    configurable: true,
    enumerable: true,
    get: () => stableScrollBehavior,
    set: (value) => {
      if (value === undefined || value === null) {
        silentDepth += 1
        return
      }
      if (silentDepth > 0) silentDepth -= 1
      if (value !== stableScrollBehavior) latestScrollBehavior = value as ScrollBehaviorFn
    },
  })

  for (const method of ['replace', 'push'] as const) {
    const originalMethod = router[method].bind(router) as (...args: unknown[]) => Promise<unknown>
    ;(router as unknown as Record<string, unknown>)[method] = (...args: unknown[]) => {
      const isSilent = silentDepth > 0
      const target = args[0] as Parameters<AppRouter['resolve']>[0]
      if (isSilent) markSilentTarget(target)
      return originalMethod(...args)
    }
  }

  router.afterEach((to, from) => {
    if (to.path !== from.path && active) {
      finish('cancel')
    }
  })
}
