import type { AvailabilitySlot, SlotStatus } from '@/types'
import { shortMonthDayLabel, weekdayLabel } from '@/utils/date'

export interface SlotDayView {
  date: string
  /** 周一 … 周日 */
  weekdayLabel: string
  /** 12/24 */
  monthDayLabel: string
  slots: AvailabilitySlot[]
  openCount: number
  status: SlotStatus
  statusText: string
}

/** 把 availabilityService 返回的平铺时段整理为按天分组的选择器视图 */
export function groupSlotsForView(slots: AvailabilitySlot[]): SlotDayView[] {
  const map = new Map<string, AvailabilitySlot[]>()
  for (const slot of slots) {
    const list = map.get(slot.date)
    if (list) list.push(slot)
    else map.set(slot.date, [slot])
  }

  return Array.from(map.entries()).map(([date, daySlots]) => {
    const openCount = daySlots.filter((slot) => slot.status === 'open').length
    let status: SlotStatus = 'closed'
    if (openCount > 0) status = 'open'
    else if (daySlots.every((slot) => slot.status === 'expired')) status = 'expired'
    else if (daySlots.some((slot) => slot.status === 'full')) status = 'full'

    let statusText = '不可预约'
    if (status === 'open') statusText = `${openCount} 个时段可约`
    else if (status === 'full') statusText = '已约满'
    else if (status === 'expired') statusText = '已过期'
    else {
      const reason = daySlots.find((slot) => slot.reason)?.reason
      statusText = reason ?? '未开放'
    }

    return {
      date,
      weekdayLabel: weekdayLabel(date),
      monthDayLabel: shortMonthDayLabel(date),
      slots: daySlots,
      openCount,
      status,
      statusText,
    }
  })
}

export function slotTimeRange(slot: Pick<AvailabilitySlot, 'start' | 'end' | 'label'>): string {
  if (!slot.start) return slot.label || '全天'
  return `${slot.start}–${slot.end}`
}
