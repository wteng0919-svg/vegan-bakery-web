<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'

const props = withDefaults(
  defineProps<{
    modelValue: number
    min?: number
    max?: number
    subject?: string
    ariaLabel?: string
    disabled?: boolean
  }>(),
  { min: 1, max: 99, subject: '', ariaLabel: '数量', disabled: false },
)

const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

const canDecrease = computed(() => !props.disabled && props.modelValue > props.min)
const canIncrease = computed(() => !props.disabled && props.modelValue < props.max)
const labelPrefix = computed(() => (props.subject ? `「${props.subject}」` : ''))

function decrease(): void {
  if (!canDecrease.value) return
  emit('update:modelValue', props.modelValue - 1)
}

function increase(): void {
  if (!canIncrease.value) return
  emit('update:modelValue', props.modelValue + 1)
}
</script>

<template>
  <div class="stepper" role="group" :aria-label="`${labelPrefix}${ariaLabel}`">
    <button
      type="button"
      class="stepper__btn"
      :disabled="!canDecrease"
      :aria-label="`减少${labelPrefix}数量`"
      @click="decrease"
    >
      <AppIcon name="minus" :size="16" :stroke-width="2.1" />
    </button>
    <output class="stepper__value" aria-live="polite">{{ modelValue }}</output>
    <button
      type="button"
      class="stepper__btn"
      :disabled="!canIncrease"
      :aria-label="`增加${labelPrefix}数量`"
      @click="increase"
    >
      <AppIcon name="plus" :size="16" :stroke-width="2.1" />
    </button>
  </div>
</template>

<style scoped>
.stepper {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 999px;
  background: var(--color-logo-bg);
  border: 1.5px solid var(--color-line);
}
.stepper__btn {
  width: 38px;
  height: 38px;
  display: inline-grid;
  place-items: center;
  border-radius: 50%;
  color: var(--color-cocoa);
  background: var(--color-surface);
  border: 1px solid transparent;
  transition:
    background 0.18s ease,
    color 0.18s ease,
    opacity 0.18s ease;
}
.stepper__btn:hover:not(:disabled) {
  background: var(--color-wheat-pale);
  border-color: var(--color-line-strong);
}
.stepper__btn:active:not(:disabled) {
  transform: scale(0.95);
}
.stepper__btn:disabled {
  opacity: 0.38;
  cursor: not-allowed;
  background: transparent;
}
.stepper__value {
  min-width: 34px;
  padding: 0 2px;
  text-align: center;
  font-size: 15px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: var(--color-cocoa-ink);
}
@media (pointer: coarse) {
  .stepper__btn {
    width: 44px;
    height: 44px;
  }
}
</style>
