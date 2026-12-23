import { nextTick, onBeforeUnmount, watch, type Ref } from 'vue'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

/**
 * 弹层（抽屉 / 弹窗）统一行为：
 * - 打开时记录触发元素并保存焦点，锁定页面滚动，给 #app 加 inert
 * - 焦点移入面板；Tab / Shift+Tab 在面板内循环；Esc 关闭
 * - 关闭时移除监听、恢复滚动与焦点
 */
export function useOverlay(
  panelRef: Ref<HTMLElement | null>,
  open: () => boolean,
  onClose: () => void,
) {
  let active = false
  let previousActive: HTMLElement | null = null
  let previousOverflow = ''

  function getFocusable(): HTMLElement[] {
    const panel = panelRef.value
    if (!panel) return []
    return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
      (element) => !element.hasAttribute('disabled') && element.getClientRects().length > 0,
    )
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (!active) return
    const panel = panelRef.value
    if (!panel) return

    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onClose()
      return
    }

    if (event.key !== 'Tab') return
    const focusables = getFocusable()
    if (focusables.length === 0) {
      event.preventDefault()
      panel.focus({ preventScroll: true })
      return
    }
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    const current = document.activeElement as HTMLElement | null

    if (event.shiftKey) {
      if (!current || current === first || !panel.contains(current)) {
        event.preventDefault()
        last.focus({ preventScroll: true })
      }
    } else if (!current || current === last || !panel.contains(current)) {
      event.preventDefault()
      first.focus({ preventScroll: true })
    }
  }

  function activate(): void {
    if (active) return
    active = true
    previousActive = document.activeElement instanceof HTMLElement ? document.activeElement : null
    previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.getElementById('app')?.setAttribute('inert', '')
    document.addEventListener('keydown', handleKeydown, true)

    void nextTick(() => {
      const panel = panelRef.value
      if (!panel || !active) return
      const preferred = panel.querySelector<HTMLElement>('[data-autofocus]')
      const focusables = getFocusable()
      const target = preferred ?? focusables[0] ?? panel
      target.focus({ preventScroll: true })
    })
  }

  function deactivate(): void {
    if (!active) return
    active = false
    document.removeEventListener('keydown', handleKeydown, true)
    document.body.style.overflow = previousOverflow
    const app = document.getElementById('app')
    app?.removeAttribute('inert')
    const target = previousActive
    previousActive = null
    if (target && document.contains(target)) {
      void nextTick(() => {
        target.focus({ preventScroll: true })
      })
    }
  }

  watch(
    open,
    (isOpen) => {
      if (isOpen) activate()
      else deactivate()
    },
    { immediate: true },
  )

  onBeforeUnmount(deactivate)

  return { deactivate }
}
