<script setup lang="ts">
import AppIcon from './AppIcon.vue'
import type { IconName } from './icons'

withDefaults(
  defineProps<{
    icon?: IconName
    title: string
    description?: string
    compact?: boolean
  }>(),
  { icon: 'bag', description: '', compact: false },
)
</script>

<template>
  <div class="empty-state" :class="{ 'empty-state--compact': compact }" role="status">
    <div class="empty-state__art" aria-hidden="true">
      <span class="empty-state__sun" />
      <span class="empty-state__icon"><AppIcon :name="icon" :size="30" /></span>
      <svg class="empty-state__hill" viewBox="0 0 180 42" preserveAspectRatio="none">
        <path d="M0 30c34-18 62 4 94 2 32-2 56-18 86-8v18H0Z" fill="#7D7F4E" opacity=".85" />
        <path d="M0 36c42-12 88 6 180-6v12H0Z" fill="#DE9954" opacity=".8" />
      </svg>
    </div>
    <h3 class="empty-state__title">{{ title }}</h3>
    <p v-if="description" class="empty-state__desc">{{ description }}</p>
    <div v-if="$slots.default" class="empty-state__actions">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 40px 22px 36px;
  border-radius: 28px;
  background: rgba(255, 249, 241, 0.72);
  border: 1.5px dashed var(--color-line-strong);
}
.empty-state--compact {
  padding: 26px 16px 24px;
  border-radius: 22px;
}
.empty-state__art {
  position: relative;
  width: 148px;
  height: 104px;
  margin-bottom: 14px;
}
.empty-state__sun {
  position: absolute;
  top: 4px;
  right: 18px;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: var(--color-wheat-soft);
  opacity: 0.75;
}
.empty-state__icon {
  position: absolute;
  left: 50%;
  top: 20px;
  transform: translateX(-50%);
  width: 68px;
  height: 68px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--color-logo-bg);
  color: var(--color-cocoa);
  border: 1.5px solid var(--color-line);
  box-shadow: 0 10px 20px -14px rgba(92, 52, 28, 0.45);
  z-index: 1;
}
.empty-state__hill {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 42px;
  border-radius: 0 0 16px 16px;
}
.empty-state__title {
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 800;
  color: var(--color-cocoa-ink);
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.empty-state__desc {
  margin-top: 6px;
  max-width: 42ch;
  font-size: 14px;
  line-height: 1.7;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.empty-state__actions {
  margin-top: 18px;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}
</style>
