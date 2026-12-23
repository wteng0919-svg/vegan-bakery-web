const PREFIX = 'suyu-nuanbei.demo.v1'

export const STORAGE_KEYS = {
  channel: `${PREFIX}.channel`,
  cart: `${PREFIX}.cart`,
  orders: `${PREFIX}.orders`,
  checkoutDrafts: `${PREFIX}.checkoutDrafts`,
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

/** 仅清除本项目演示数据，不影响同域其他应用 */
export function clearAppStorage(): void {
  Object.values(STORAGE_KEYS).forEach((key) => removeStorage(key))
}
