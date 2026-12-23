/**
 * 人民币展示唯一入口。
 * 所有金额在数据层、存储层、计算层均使用整数「分」，仅在展示时转换。
 */
export function formatMoney(cents: number): string {
  const safe = Math.round(Number.isFinite(cents) ? cents : 0)
  const sign = safe < 0 ? '-' : ''
  const abs = Math.abs(safe)
  const yuan = Math.floor(abs / 100)
  const fen = abs % 100
  const yuanText = yuan.toLocaleString('en-US')
  if (fen === 0) return `${sign}¥${yuanText}`
  return `${sign}¥${yuanText}.${String(fen).padStart(2, '0')}`
}

/** 价差展示：+¥3 / +¥3.50 */
export function formatPriceDelta(cents: number): string {
  if (!cents) return ''
  return `${cents > 0 ? '+' : '-'}${formatMoney(Math.abs(cents))}`
}

/** 优惠展示：-¥20 */
export function formatDiscount(cents: number): string {
  if (!cents) return formatMoney(0)
  return `-${formatMoney(Math.abs(cents))}`
}
