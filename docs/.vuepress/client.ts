import { defineClientConfig } from 'vuepress/client'
import { defineAsyncComponent, nextTick } from 'vue'
import { useDarkMode } from 'vuepress-theme-plume/composables'

import ReadingMode from './components/ReadingMode.vue'
import { setupBackToTop } from './utils/back-to-top'
import './styles/palette.css'
import './styles/kedr.css'
import './styles/navbar.css'
import './styles/home-hero.css'

export default defineClientConfig({
  rootComponents: [ReadingMode],
  enhance({ app, router }) {
    let switching = false
    app.provide('toggle-appearance', async (event: MouseEvent) => {
      if (switching) return
      const dark = app.runWithContext(() => useDarkMode())
      const toggle = () => {
        dark.value = !dark.value
        return nextTick()
      }
      if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return toggle()
      }

      const root = document.documentElement
      const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect()
      const x = event.detail ? event.clientX : bounds.left + bounds.width / 2
      const y = event.detail ? event.clientY : bounds.top + bounds.height / 2
      const radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)))
      root.style.setProperty('--cedar-radius', `${radius}px`)
      root.style.setProperty('--cedar-origin', `${x}px ${y}px`)
      root.classList.add('cedar-switching')
      switching = true
      try {
        await document.startViewTransition(toggle).finished
      } finally {
        switching = false
        root.classList.remove('cedar-switching')
        root.style.removeProperty('--cedar-origin')
        root.style.removeProperty('--cedar-radius')
      }
    })
    // Plume 的 home config 会把未知 type 当作全局组件解析，注册后即可作为一个首页块使用。
    // 用 defineAsyncComponent 让这 4 个只在首页用到的组件（含 release/stats JSON）
    // 拆成独立异步 chunk：SSR 仍会完整渲染首页 HTML，文档页不再打包首页组件代码；
    // 以后若更新首页统计/下载数据，也只会影响独立的 HomeStats/HomeDownload chunk，不会碰主包 hash。
    app.component(
      'HomeDownload',
      defineAsyncComponent(() => import('./components/HomeDownload.vue')),
    )
    app.component(
      'HomeFX',
      defineAsyncComponent(() => import('./components/HomeFX.vue')),
    )
    app.component(
      'HomePointerField',
      defineAsyncComponent(() => import('./components/HomePointerField.vue')),
    )
    app.component(
      'HomeStats',
      defineAsyncComponent(() => import('./components/HomeStats.vue')),
    )

    if (router) {
      router.afterEach(() => {
        fixBreadcrumbRDFa()
      })
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('load', fixBreadcrumbRDFa)
      setupBackToTop(router)
    }
  },
})

function fixBreadcrumbRDFa() {
  if (typeof document === 'undefined') return

  const breadcrumbItems = document.querySelectorAll('.vp-breadcrumb li[typeof="ListItem"]')

  breadcrumbItems.forEach((li, index) => {
    const webPageElement = li.querySelector('[typeof="WebPage"]')
    if (webPageElement && !webPageElement.hasAttribute('resource')) {
      const position = index + 1
      let url = 'https://apple-df.github.io/MaaKEDR'

      if (position === 1) {
        url += '/'
      } else {
        const currentPath = window.location.pathname
        const pathSegments = currentPath.split('/').filter(Boolean)
        if (pathSegments.length >= position - 1) {
          url += '/' + pathSegments.slice(0, position - 1).join('/') + '/'
        }
      }

      webPageElement.setAttribute('resource', url)
    }
  })
}
