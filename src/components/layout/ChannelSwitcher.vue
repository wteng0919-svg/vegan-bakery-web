<script setup lang="ts">
import { computed } from 'vue'
import { CHANNEL_ORDER, CHANNELS } from '@/config/commerce'
import { useChannelStore } from '@/stores/channel'
import { useUiStore } from '@/stores/ui'
import type { Channel } from '@/types'
import AppIcon from '@/components/ui/AppIcon.vue'

withDefaults(defineProps<{ variant?: 'header' | 'panel' }>(), { variant: 'header' })

const channelStore = useChannelStore()
const ui = useUiStore()

const options = computed(() => CHANNEL_ORDER.map((id) => CHANNELS[id]))
const activeIndex = computed(() => Math.max(0, CHANNEL_ORDER.indexOf(channelStore.channel)))

function select(next: Channel): void {
  if (next === channelStore.channel) return
  channelStore.setChannel(next)
  ui.notify({
    message: `已切换到「${CHANNELS[next].label}」通道`,
    tone: 'info',
    duration: 2200,
  })
}
</script>

<template>
  <div class="channel-switch" :class="`channel-switch--${variant}`" role="group" aria-label="销售通道">
    <span
      class="channel-switch__thumb"
      :style="{ transform: `translateX(${activeIndex * 100}%)` }"
      aria-hidden="true"
    />
    <button
      v-for="option in options"
      :key="option.id"
      type="button"
      class="channel-switch__btn"
      :class="{ 'is-active': channelStore.channel === option.id }"
      :aria-pressed="channelStore.channel === option.id"
      :data-channel="option.id"
      @click="select(option.id)"
    >
      <AppIcon :name="option.icon" :size="16" />
      <span>{{ option.label }}</span>
    </button>
  </div>
</template>

<style scoped>
.channel-switch {
  position: relative;
  display: inline-grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  width: 100%;
  padding: 4px;
  border-radius: var(--radius-pill);
  background: #f3ddc2;
  border: 1px solid rgba(135, 82, 45, 0.14);
  isolation: isolate;
}
.channel-switch__thumb {
  position: absolute;
  z-index: 0;
  top: 4px;
  bottom: 4px;
  left: 4px;
  width: calc(50% - 4px);
  border-radius: var(--radius-pill);
  background: var(--color-surface-strong);
  box-shadow:
    0 2px 8px rgba(92, 52, 28, 0.16),
    inset 0 0 0 1px rgba(255, 255, 255, 0.6);
  transition: transform 0.32s var(--ease-out);
}
.channel-switch__btn {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 38px;
  padding: 0 12px;
  border-radius: var(--radius-pill);
  color: var(--color-text-soft);
  font-size: 13.5px;
  font-weight: 700;
  white-space: nowrap;
  transition: color 0.2s ease;
}
.channel-switch__btn:hover {
  color: var(--color-cocoa-700);
}
.channel-switch__btn.is-active {
  color: var(--color-cocoa-ink);
  font-weight: 800;
}
.channel-switch__btn:focus-visible {
  outline-offset: 1px;
}
.channel-switch--header {
  width: auto;
  min-width: 218px;
}
.channel-switch--header .channel-switch__btn {
  min-height: 36px;
  padding: 0 12px;
  font-size: 13px;
}
.channel-switch--panel {
  max-width: 340px;
}
.channel-switch--panel .channel-switch__btn {
  min-height: 46px;
  font-size: 15px;
  gap: 7px;
}
</style>
