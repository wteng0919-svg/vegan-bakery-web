<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { AvailabilitySlot, Fulfillment } from '@/types'
import { groupSlotsForView, slotTimeRange, type SlotDayView } from '@/utils/slots'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppSpinner from '@/components/ui/AppSpinner.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'

const props = withDefaults(
  defineProps<{
    slots: AvailabilitySlot[]
    modelValue: string
    fulfillment: Fulfillment
    loading?: boolean
    loadError?: string | null
    error?: string
    disabled?: boolean
    /** 时段被清空或失效时的提示文案（为空则不显示） */
    notice?: string
    /** 可预约/可发货日期窗口（来自 /checkout/options booking.windowDays） */
    windowDays?: number | null
    /** 订单预占时长（来自 /checkout/options booking.reservationMinutes） */
    reservationMinutes?: number | null
  }>(),
  {
    loading: false,
    loadError: null,
    error: '',
    disabled: false,
    notice: '',
    windowDays: null,
    reservationMinutes: null,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  retry: []
}>()

const days = computed(() => groupSlotsForView(props.slots))
const selectedDay = ref('')
const isExpress = computed(() => props.fulfillment === 'express')

const activeDay = computed<SlotDayView | null>(
  () => days.value.find((day) => day.date === selectedDay.value) ?? days.value[0] ?? null,
)

const hasSelection = computed(() => props.slots.some((slot) => slot.id === props.modelValue))

watch(
  [days, () => props.modelValue],
  () => {
    const selected = props.slots.find((slot) => slot.id === props.modelValue)
    if (selected) {
      if (selectedDay.value !== selected.date) selectedDay.value = selected.date
      return
    }
    if (!selectedDay.value || !days.value.some((day) => day.date === selectedDay.value)) {
      selectedDay.value = days.value.find((day) => day.openCount > 0)?.date ?? days.value[0]?.date ?? ''
    }
  },
  { immediate: true },
)

function compactStatus(day: SlotDayView): string {
  if (day.status === 'open') return isExpress.value ? '可发货' : `${day.openCount} 个可约`
  if (day.status === 'full') return '已约满'
  if (day.status === 'expired') return '已过期'
  const reason = day.slots.find((slot) => slot.reason)?.reason ?? ''
  if (reason.includes('需提前')) return '预订期未到'
  if (reason.includes('店休')) return '店休'
  if (reason.includes('周末')) return '周末不发'
  return '不可约'
}

function selectDay(date: string): void {
  if (props.disabled) return
  selectedDay.value = date
}

function selectSlot(slot: AvailabilitySlot): void {
  if (props.disabled || slot.status !== 'open') return
  emit('update:modelValue', slot.id)
}
</script>

<template>
  <div class="slot-picker" :class="{ 'is-loading': loading }" :aria-busy="loading">
    <div v-if="loading" class="slot-loading" role="status">
      <AppSpinner :size="18" label="正在查询可预约时段…" />
      <div class="slot-loading__days" aria-hidden="true">
        <div v-for="n in 7" :key="n" class="skeleton slot-loading__pill" />
      </div>
      <div class="slot-loading__rows" aria-hidden="true">
        <div v-for="n in 3" :key="n" class="skeleton slot-loading__row" />
      </div>
    </div>

    <ErrorState
      v-else-if="loadError"
      compact
      title="时段没有加载出来"
      :message="loadError"
      retry-label="重新查询时段"
      @retry="emit('retry')"
    />

    <EmptyState
      v-else-if="!days.length"
      compact
      icon="calendar"
      title="暂无可查询的时段"
      description="请确认购物袋中有当前通道的商品，或稍后重试。"
    />

    <template v-else>
      <div v-if="notice" class="notice notice--warn slot-picker__stale" role="status">
        <AppIcon name="info" :size="16" class="notice__icon" />
        <span>{{ notice }}</span>
      </div>

      <div class="slot-days" role="group" aria-label="选择日期">
        <button
          v-for="day in days"
          :key="day.date"
          type="button"
          class="day-pill"
          :class="{ 'is-active': activeDay?.date === day.date, 'is-off': day.openCount === 0 }"
          :aria-pressed="activeDay?.date === day.date"
          :disabled="disabled"
          :data-date="day.date"
          @click="selectDay(day.date)"
        >
          <span class="day-pill__week">{{ day.weekdayLabel }}</span>
          <strong class="day-pill__date">{{ day.monthDayLabel }}</strong>
          <span class="day-pill__status" :class="`day-pill__status--${day.status}`">
            {{ compactStatus(day) }}
          </span>
        </button>
      </div>

      <div
        v-if="activeDay"
        class="slot-times"
        role="radiogroup"
        :aria-label="`${activeDay.weekdayLabel} ${activeDay.monthDayLabel} 的${isExpress ? '预计发货日' : '时段'}`"
      >
        <label
          v-for="slot in activeDay.slots"
          :key="slot.id"
          class="slot-option"
          :class="{
            'is-selected': modelValue === slot.id,
            'is-disabled': slot.status !== 'open' || disabled,
            [`is-${slot.status}`]: true,
          }"
        >
          <input
            class="sr-only"
            type="radio"
            name="checkout-slot"
            :value="slot.id"
            :checked="modelValue === slot.id"
            :disabled="slot.status !== 'open' || disabled"
            :data-slot-id="slot.id"
            :data-slot-status="slot.status"
            @change="selectSlot(slot)"
          />
          <span class="slot-option__radio" aria-hidden="true" />
          <span class="slot-option__main">
            <strong class="slot-option__time">
              {{ isExpress ? '全天 · 预计发货' : slotTimeRange(slot) }}
            </strong>
            <small class="slot-option__sub">
              <template v-if="isExpress">所选日期仅为预计发货日，不是到达日期</template>
              <template v-else-if="slot.status === 'open'">
                本时段名额 {{ slot.capacity }} 位
              </template>
              <template v-else>该时段不可选择</template>
            </small>
          </span>
          <span
            class="slot-option__badge"
            :class="[
              `slot-option__badge--${slot.status}`,
              { 'is-low': slot.status === 'open' && slot.remaining <= 1 },
            ]"
          >
            <template v-if="slot.status === 'open'">余 {{ slot.remaining }} 位</template>
            <template v-else>{{ slot.reason || '不可预约' }}</template>
          </span>
        </label>
      </div>

      <p v-if="!hasSelection && !error && !disabled" class="slot-picker__hint">
        <AppIcon name="calendar" :size="15" />
        <span>{{ isExpress ? '请选择一个可发货的日期作为预计发货日' : '请选择一个可预约的时段' }}</span>
      </p>

      <p v-if="error" class="field__error slot-picker__error" role="alert">
        <AppIcon name="circle-alert" :size="15" />
        <span>{{ error }}</span>
      </p>

      <p class="slot-picker__note">
        <AppIcon name="info" :size="15" />
        <span>
          {{
            windowDays
              ? `可查看未来 ${windowDays} 天内的日期与名额。`
              : '可查看当前开放的日期与名额。'
          }}余量与状态来自服务端返回；提交订单后才会预占对应时段与库存{{
            reservationMinutes ? `（预占 ${reservationMinutes} 分钟，以订单预占到期时间为准）` : ''
          }}，超时未支付将自动释放。已满、过期或关闭的时段不可选择。
        </span>
      </p>
    </template>
  </div>
</template>

<style scoped>
.slot-picker {
  min-width: 0;
}
.slot-loading {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.slot-loading__days {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 8px;
}
.slot-loading__pill {
  height: 72px;
  border-radius: 16px;
}
.slot-loading__rows {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.slot-loading__row {
  height: 58px;
  border-radius: 16px;
}
.slot-picker__stale {
  margin-bottom: 12px;
}
.slot-days {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 8px;
}
.day-pill {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  min-height: 76px;
  padding: 8px 4px;
  border-radius: 16px;
  border: 1.5px solid var(--color-line-strong);
  background: var(--color-surface-strong);
  color: var(--color-cocoa-700);
  line-height: 1.3;
  transition:
    border-color 0.16s ease,
    background-color 0.16s ease,
    box-shadow 0.16s ease;
}
.day-pill:hover:not(:disabled) {
  border-color: var(--color-cocoa-300);
  background: var(--color-wheat-wash);
}
.day-pill.is-active {
  border-color: var(--color-cocoa);
  background: var(--color-wheat-pale);
  box-shadow: inset 0 0 0 1px var(--color-cocoa);
}
.day-pill.is-off:not(.is-active) {
  background: #f6eee4;
  border-style: dashed;
  border-color: var(--color-line-strong);
}
.day-pill:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.day-pill__week {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--color-text-soft);
}
.day-pill__date {
  font-family: var(--font-latin);
  font-size: 15px;
  font-weight: 800;
  color: var(--color-cocoa-ink);
  font-variant-numeric: tabular-nums;
}
.day-pill__status {
  font-size: 10.5px;
  font-weight: 800;
  line-height: 1.35;
  text-align: center;
  white-space: nowrap;
}
.day-pill__status--open {
  color: var(--color-green-deep);
}
.day-pill__status--full {
  color: var(--color-danger-deep);
}
.day-pill__status--expired,
.day-pill__status--closed {
  color: #7a6654;
}
.slot-times {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.slot-option {
  position: relative;
  display: flex;
  align-items: center;
  gap: 9px;
  flex-wrap: wrap;
  min-height: 62px;
  padding: 10px 12px;
  border-radius: 16px;
  border: 1.5px solid var(--color-line-strong);
  background: var(--color-surface-strong);
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    background-color 0.16s ease,
    box-shadow 0.16s ease;
}
.slot-option:hover:not(.is-disabled) {
  border-color: var(--color-cocoa-300);
  background: var(--color-wheat-wash);
}
.slot-option.is-selected {
  border-color: var(--color-cocoa);
  background: var(--color-wheat-wash);
  box-shadow: inset 0 0 0 1px var(--color-cocoa);
}
.slot-option.is-disabled {
  cursor: not-allowed;
  background: #f6eee4;
  border-style: dashed;
  border-color: var(--color-line-strong);
}
.slot-option.is-disabled .slot-option__time {
  color: #7a6654;
}
.slot-option.is-full .slot-option__badge,
.slot-option.is-expired .slot-option__badge,
.slot-option.is-closed .slot-option__badge {
  background: #eadfd2;
  color: #6a5746;
}
.slot-option:has(input:focus-visible) {
  outline: 3px solid var(--color-cocoa);
  outline-offset: 2px;
}
.slot-option__radio {
  position: relative;
  flex: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 2px solid var(--color-field-border);
  background: var(--color-surface);
}
.slot-option.is-selected .slot-option__radio {
  border-color: var(--color-cocoa);
}
.slot-option.is-selected .slot-option__radio::after {
  content: '';
  position: absolute;
  inset: 3px;
  border-radius: 50%;
  background: var(--color-cocoa);
}
.slot-option.is-disabled .slot-option__radio {
  background: #eadfd2;
}
.slot-option__main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1 1 120px;
  min-width: 0;
}
.slot-option__time {
  font-family: var(--font-latin);
  font-size: 15px;
  font-weight: 800;
  line-height: 1.35;
  color: var(--color-cocoa-ink);
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.slot-option__sub {
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--color-text-soft);
  font-weight: 500;
  overflow-wrap: anywhere;
}
.slot-option__badge {
  flex: none;
  margin-left: auto;
  padding: 4px 9px;
  border-radius: var(--radius-pill);
  background: var(--color-success-bg);
  color: var(--color-green-ink);
  font-size: 12px;
  font-weight: 800;
  line-height: 1.4;
  white-space: nowrap;
  max-width: 100%;
}
.slot-option__badge.is-low {
  background: var(--color-wheat-pale);
  color: var(--color-cocoa-700);
}
.slot-picker__hint {
  margin-top: 11px;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.6;
  color: var(--color-cocoa-700);
}
.slot-picker__hint .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-wheat-strong);
}
.slot-picker__error {
  margin-top: 10px;
  padding: 9px 11px;
  border-radius: 12px;
  background: #fff4ee;
  border: 1px solid var(--color-danger-line);
}
.slot-picker__note {
  margin-top: 11px;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 12px;
  line-height: 1.65;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.slot-picker__note .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-cocoa);
}

@media (max-width: 820px) {
  .slot-days,
  .slot-loading__days {
    display: flex;
    overflow-x: auto;
    gap: 7px;
    margin-inline: -4px;
    padding: 2px 4px 8px;
    scroll-snap-type: x proximity;
    -webkit-overflow-scrolling: touch;
  }
  .day-pill,
  .slot-loading__pill {
    flex: 0 0 88px;
    min-width: 88px;
    scroll-snap-align: start;
  }
  .slot-loading__pill {
    height: 76px;
  }
}

@media (max-width: 620px) {
  .slot-times {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
