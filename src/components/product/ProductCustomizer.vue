<script setup lang="ts">
import type { CustomizationGroup, CustomizationInput, CustomizationOption, ProductSku } from '@/types'
import { formatPriceDelta } from '@/utils/money'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { IconName } from '@/components/ui/icons'

const props = withDefaults(
  defineProps<{
    sku: ProductSku
    modelValue: CustomizationInput
    disabled?: boolean
  }>(),
  { disabled: false },
)

const emit = defineEmits<{ 'update:modelValue': [value: CustomizationInput] }>()

const GROUP_ICONS: Record<CustomizationGroup, IconName> = {
  cake: 'edit',
  gift: 'gift',
  service: 'box',
  note: 'note',
}

function valueOf(option: CustomizationOption): string {
  const value = props.modelValue[option.id]
  if (typeof value === 'string') return value
  return option.defaultValue ?? ''
}

function fieldId(option: CustomizationOption): string {
  return `custom-${props.sku.id}-${option.id}`
}

function counterId(option: CustomizationOption): string {
  return `custom-counter-${props.sku.id}-${option.id}`
}

function remaining(option: CustomizationOption): number {
  const max = option.maxLength ?? 60
  return Math.max(0, max - valueOf(option).length)
}

function update(optionId: string, value: string): void {
  if (props.disabled) return
  emit('update:modelValue', { ...props.modelValue, [optionId]: value })
}

function onTextInput(option: CustomizationOption, event: Event): void {
  const target = event.target as HTMLInputElement | HTMLTextAreaElement
  const max = option.maxLength ?? 60
  update(option.id, target.value.slice(0, max))
}
</script>

<template>
  <div class="customizer">
    <div class="customizer__head">
      <h2 class="customizer__title">
        <AppIcon name="sparkles" :size="18" />
        <span>定制你的心意</span>
      </h2>
      <p class="customizer__note">文字选填，有价差的选项会即时计入价格</p>
    </div>

    <fieldset
      v-for="option in sku.customizations"
      :key="option.id"
      class="custom-group"
      :disabled="disabled"
    >
      <legend class="custom-group__legend">
        <span class="custom-group__label">
          <AppIcon :name="GROUP_ICONS[option.group]" :size="15" />
          <span>{{ option.label }}</span>
          <span v-if="!option.required" class="custom-group__optional">选填</span>
        </span>
        <small v-if="option.helpText" class="custom-group__help">{{ option.helpText }}</small>
      </legend>

      <div v-if="option.type === 'choice'" class="choice-grid">
        <label
          v-for="choice in option.choices"
          :key="choice.value"
          class="choice-pill"
          :class="{
            'is-selected': valueOf(option) === choice.value,
            'is-disabled': disabled,
          }"
        >
          <input
            class="sr-only"
            type="radio"
            :name="`${sku.id}-${option.id}`"
            :value="choice.value"
            :checked="valueOf(option) === choice.value"
            :disabled="disabled"
            @change="update(option.id, choice.value)"
          />
          <span class="choice-pill__dot" aria-hidden="true" />
          <span class="choice-pill__body">
            <span class="choice-pill__label">{{ choice.label }}</span>
            <span v-if="choice.priceDeltaCents > 0" class="choice-pill__delta">
              {{ formatPriceDelta(choice.priceDeltaCents) }}
            </span>
            <span v-else-if="choice.hint" class="choice-pill__hint">{{ choice.hint }}</span>
          </span>
        </label>
      </div>

      <div v-else class="text-field">
        <input
          v-if="(option.maxLength ?? 60) <= 20"
          :id="fieldId(option)"
          class="input"
          type="text"
          :value="valueOf(option)"
          :maxlength="option.maxLength"
          :placeholder="option.placeholder"
          :disabled="disabled"
          :aria-describedby="counterId(option)"
          autocomplete="off"
          @input="onTextInput(option, $event)"
        />
        <textarea
          v-else
          :id="fieldId(option)"
          class="textarea text-field__area"
          rows="2"
          :value="valueOf(option)"
          :maxlength="option.maxLength"
          :placeholder="option.placeholder"
          :disabled="disabled"
          :aria-describedby="counterId(option)"
          @input="onTextInput(option, $event)"
        />
        <p
          :id="counterId(option)"
          class="text-field__counter"
          :class="{ 'is-low': remaining(option) <= 3 }"
          aria-live="polite"
        >
          还可输入 <strong>{{ remaining(option) }}</strong> 字（最多 {{ option.maxLength }} 字）
        </p>
      </div>
    </fieldset>
  </div>
</template>

<style scoped>
.customizer {
  margin-top: 22px;
  padding-top: 20px;
  border-top: 1px dashed var(--color-line-strong);
}
.customizer__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 12px;
}
.customizer__title {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 800;
  color: var(--color-cocoa-ink);
  line-height: 1.4;
}
.customizer__title .app-icon {
  color: var(--color-wheat-strong);
}
.customizer__note {
  font-size: 12px;
  color: var(--color-text-soft);
}
.custom-group {
  margin-top: 15px;
  min-width: 0;
}
.custom-group__legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 3px 10px;
  width: 100%;
  padding: 0;
  margin-bottom: 8px;
}
.custom-group__label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 14px;
  font-weight: 800;
  color: var(--color-cocoa-700);
  line-height: 1.45;
}
.custom-group__label .app-icon {
  color: var(--color-cocoa);
}
.custom-group__optional {
  margin-left: 2px;
  padding: 1px 6px;
  border-radius: var(--radius-pill);
  background: var(--color-logo-bg);
  border: 1px solid var(--color-line);
  font-size: 10.5px;
  font-weight: 700;
  color: var(--color-text-soft);
}
.custom-group__help {
  font-size: 12px;
  line-height: 1.5;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.choice-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 8px;
}
.choice-pill {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-height: 48px;
  padding: 10px 12px;
  border-radius: 14px;
  border: 1.5px solid var(--color-line-strong);
  background: var(--color-surface-strong);
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    background-color 0.16s ease,
    box-shadow 0.16s ease;
}
.choice-pill:hover:not(.is-disabled) {
  border-color: var(--color-cocoa-300);
  background: var(--color-wheat-wash);
}
.choice-pill.is-selected {
  border-color: var(--color-cocoa);
  background: var(--color-wheat-wash);
  box-shadow: inset 0 0 0 1px var(--color-cocoa);
}
.choice-pill.is-disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.choice-pill:has(input:focus-visible) {
  outline: 3px solid var(--color-cocoa);
  outline-offset: 2px;
}
.choice-pill__dot {
  position: relative;
  flex: none;
  width: 18px;
  height: 18px;
  margin-top: 1px;
  border-radius: 50%;
  border: 2px solid var(--color-field-border);
  background: var(--color-surface);
  transition: border-color 0.16s ease;
}
.choice-pill.is-selected .choice-pill__dot {
  border-color: var(--color-cocoa);
}
.choice-pill.is-selected .choice-pill__dot::after {
  content: '';
  position: absolute;
  inset: 3px;
  border-radius: 50%;
  background: var(--color-cocoa);
}
.choice-pill__body {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  min-width: 0;
}
.choice-pill__label {
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.45;
  color: var(--color-cocoa-ink);
  overflow-wrap: anywhere;
}
.choice-pill__delta {
  padding: 1px 7px;
  border-radius: var(--radius-pill);
  background: var(--color-wheat-pale);
  color: var(--color-cocoa-700);
  font-family: var(--font-latin);
  font-size: 11.5px;
  font-weight: 800;
  line-height: 1.5;
}
.choice-pill__hint {
  font-size: 11.5px;
  color: var(--color-text-soft);
  line-height: 1.4;
}
.text-field__area {
  min-height: 76px;
  resize: vertical;
}
.text-field__counter {
  margin-top: 5px;
  text-align: right;
  font-size: 12px;
  line-height: 1.5;
  color: var(--color-text-soft);
  font-variant-numeric: tabular-nums;
}
.text-field__counter strong {
  color: var(--color-cocoa-700);
  font-weight: 800;
}
.text-field__counter.is-low strong {
  color: var(--color-danger);
}
</style>
