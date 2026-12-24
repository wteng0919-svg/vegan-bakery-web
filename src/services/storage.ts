/**
 * 本机存储：
 * - 旧演示前缀 suyu-nuanbei.demo.v1 的数据会在启动时清除（含本地订单与预置订单）。
 * - 新版本仅保存通道偏好、购物袋与结算草稿。
 * - 访客令牌独立保存，重置本机购物袋/草稿时不会清除。
 * - 订单只存在服务端，不在本机保存。
 */
const LEGACY_PREFIX = 'suyu-nuanbei.demo.v1'
const PREFIX = 'suyu-nuanbei.app.v2'

export const STORAGE_KEYS = {
  channel: `${PREFIX}.channel`,
  cart: `${PREFIX}.cart`,
  checkoutDrafts: `${PREFIX}.checkoutDrafts`,
  guestSession: 'suyu-nuanbei.auth.v1.guestSession',
} as const

function hasStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

export function readStorage<T>(key: string): T | null {
  if (!hasStorage()) return null
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function writeStorage(key: string, value: unknown): void {
  if (!hasStorage()) return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // 浏览器禁用存储或空间不足时，降级为仅内存状态，不阻塞主流程
  }
}

export function removeStorage(key: string): void {
  if (!hasStorage()) return
  try {
    window.localStorage.removeItem(key)
  } catch {
    // ignore
  }
}

export function hasStorageKey(key: string): boolean {
  if (!hasStorage()) return false
  try {
    return window.localStorage.getItem(key) !== null
  } catch {
    return false
  }
}

/** 清除旧版 suyu-nuanbei.demo.v1 演示数据（含旧订单、旧预置订单与旧版本草稿） */
export function purgeLegacyDemoStorage(): void {
  if (!hasStorage()) return
  try {
    const legacyKeys: string[] = []
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index)
      if (key && (key === LEGACY_PREFIX || key.startsWith(`${LEGACY_PREFIX}.`))) {
        legacyKeys.push(key)
      }
    }
    legacyKeys.forEach((key) => window.localStorage.removeItem(key))
  } catch {
    // ignore
  }
}

/** 仅清除本机购物袋与结算草稿，不清除访客令牌与通道偏好 */
export function clearLocalCartAndDrafts(): void {
  removeStorage(STORAGE_KEYS.cart)
  removeStorage(STORAGE_KEYS.checkoutDrafts)
}
