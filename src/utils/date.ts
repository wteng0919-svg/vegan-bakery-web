export const WEEKDAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/** 本地时区 YYYY-MM-DD */
export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function todayKey(now: Date = new Date()): string {
  return toDateKey(now)
}

export function isValidDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_KEY_PATTERN.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d
}

/** 解析为本地零点，避免 UTC 偏移造成日期串位 */
export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDaysKey(key: string, delta: number): string {
  const date = parseDateKey(key)
  date.setDate(date.getDate() + delta)
  return toDateKey(date)
}

export function diffDaysKey(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey).getTime()
  const b = parseDateKey(toKey).getTime()
  return Math.round((b - a) / 86_400_000)
}

/** 0 = 周日 … 6 = 周六 */
export function weekdayIndex(key: string): number {
  return parseDateKey(key).getDay()
}

export function weekdayLabel(key: string): string {
  return WEEKDAY_LABELS[weekdayIndex(key)]
}

export function monthDayLabel(key: string): string {
  const date = parseDateKey(key)
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

export function shortMonthDayLabel(key: string): string {
  const date = parseDateKey(key)
  return `${pad2(date.getMonth() + 1)}/${pad2(date.getDate())}`
}

export function fullDateLabel(key: string): string {
  const date = parseDateKey(key)
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${weekdayLabel(key)}`
}

export function dateWithWeekday(key: string): string {
  return `${monthDayLabel(key)} ${weekdayLabel(key)}`
}

/** 把 ISO 时间显示为本地时间，例如 2026年12月23日 14:05 */
export function formatDateTime(iso: string | undefined, options?: { withYear?: boolean }): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  const withYear = options?.withYear ?? true
  const datePart = `${date.getMonth() + 1}月${date.getDate()}日`
  const timePart = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
  return withYear ? `${date.getFullYear()}年${datePart} ${timePart}` : `${datePart} ${timePart}`
}

export function formatTime(value: Date): string {
  return `${pad2(value.getHours())}:${pad2(value.getMinutes())}`
}

export function formatDateTimeCompact(iso: string | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

export function combineDateAndTime(dateKey: string, time: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number)
  const [hh, mm] = time.split(':').map(Number)
  return new Date(y, m - 1, d, hh || 0, mm || 0, 0, 0)
}
