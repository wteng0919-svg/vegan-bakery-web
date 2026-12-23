import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { ToastMessage, ToastTone } from '@/types'

export interface NotifyOptions {
  message: string
  tone?: ToastTone
  actionLabel?: string
  action?: () => void
  duration?: number
}

/** 全局界面状态：购物袋抽屉、移动菜单、重置确认弹窗与轻提示 */
export const useUiStore = defineStore('ui', () => {
  const toasts = ref<ToastMessage[]>([])
  const cartOpen = ref(false)
  const mobileMenuOpen = ref(false)
  const resetDialogOpen = ref(false)

  let nextToastId = 1
  const timers = new Map<number, number>()

  function dismissToast(id: number): void {
    const timer = timers.get(id)
    if (timer) {
      window.clearTimeout(timer)
      timers.delete(id)
    }
    toasts.value = toasts.value.filter((toast) => toast.id !== id)
  }

  function clearToasts(): void {
    timers.forEach((timer) => window.clearTimeout(timer))
    timers.clear()
    toasts.value = []
  }

  function notify(options: NotifyOptions): number {
    // 相同文案只保留一条，避免连续点击造成提示堆叠
    const duplicate = toasts.value.find((toast) => toast.message === options.message)
    if (duplicate) dismissToast(duplicate.id)

    const id = nextToastId
    nextToastId += 1
    const toast: ToastMessage = {
      id,
      message: options.message,
      tone: options.tone ?? 'info',
      actionLabel: options.actionLabel,
      action: options.action,
    }
    toasts.value = [...toasts.value.slice(-2), toast]
    const duration = options.duration ?? (options.actionLabel ? 4600 : 3200)
    const timer = window.setTimeout(() => dismissToast(id), duration)
    timers.set(id, timer)
    return id
  }

  function runToastAction(id: number): void {
    const toast = toasts.value.find((item) => item.id === id)
    if (!toast) return
    const action = toast.action
    dismissToast(id)
    action?.()
  }

  function openCart(): void {
    clearToasts()
    mobileMenuOpen.value = false
    cartOpen.value = true
  }

  function closeCart(): void {
    cartOpen.value = false
  }

  function openMenu(): void {
    clearToasts()
    cartOpen.value = false
    mobileMenuOpen.value = true
  }

  function closeMenu(): void {
    mobileMenuOpen.value = false
  }

  function openResetDialog(): void {
    clearToasts()
    mobileMenuOpen.value = false
    resetDialogOpen.value = true
  }

  function closeResetDialog(): void {
    resetDialogOpen.value = false
  }

  return {
    toasts,
    cartOpen,
    mobileMenuOpen,
    resetDialogOpen,
    notify,
    dismissToast,
    clearToasts,
    runToastAction,
    openCart,
    closeCart,
    openMenu,
    closeMenu,
    openResetDialog,
    closeResetDialog,
  }
})
