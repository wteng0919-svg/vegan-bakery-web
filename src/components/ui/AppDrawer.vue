<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import AppIcon from './AppIcon.vue'
import { useOverlay } from '@/composables/useOverlay'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    subtitle?: string
    side?: 'right' | 'left'
    width?: string
    closeLabel?: string
    panelId?: string
  }>(),
  { side: 'right', width: '440px', closeLabel: '关闭', subtitle: '', panelId: '' },
)

const emit = defineEmits<{ close: [] }>()

const panelRef = ref<HTMLElement | null>(null)
const autoId = useId()
const titleId = computed(() => `drawer-title-${autoId}`)
const panelStyle = computed(() => ({ '--drawer-width': props.width }))

useOverlay(
  panelRef,
  () => props.open,
  () => emit('close'),
)
</script>

<template>
  <Teleport to="body">
    <Transition name="overlay">
      <div v-if="open" class="drawer-root">
        <div class="overlay-backdrop" aria-hidden="true" @click="emit('close')" />
        <aside
          :id="panelId || undefined"
          ref="panelRef"
          class="drawer-panel"
          :class="`drawer-panel--${side}`"
          :style="panelStyle"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          tabindex="-1"
        >
          <header class="drawer-head">
            <div class="drawer-heading">
              <h2 :id="titleId" class="drawer-title">{{ title }}</h2>
              <p v-if="subtitle" class="drawer-subtitle">{{ subtitle }}</p>
            </div>
            <button
              type="button"
              class="icon-btn drawer-close"
              :aria-label="closeLabel"
              data-autofocus
              @click="emit('close')"
            >
              <AppIcon name="close" :size="20" />
            </button>
          </header>

          <div class="drawer-body">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="drawer-foot">
            <slot name="footer" />
          </footer>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.drawer-root {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
}
.drawer-panel--right {
  margin-left: auto;
}
.drawer-panel--left {
  margin-right: auto;
}
.drawer-panel {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: min(var(--drawer-width, 440px), 100vw);
  height: 100%;
  max-height: 100dvh;
  background: var(--color-logo-bg);
  color: var(--color-text);
  box-shadow: -24px 0 60px -24px rgba(62, 35, 19, 0.45);
  outline: none;
  overflow: hidden;
}
.drawer-panel--left {
  box-shadow: 24px 0 60px -24px rgba(62, 35, 19, 0.45);
}
.drawer-panel::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 6px;
  background: linear-gradient(90deg, var(--color-wheat), var(--color-wheat-soft) 45%, var(--color-green));
}
.drawer-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding: 24px 22px 16px;
  padding-top: max(24px, env(safe-area-inset-top));
}
.drawer-heading {
  min-width: 0;
}
.drawer-title {
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 800;
  line-height: 1.35;
  color: var(--color-cocoa-ink);
  overflow-wrap: anywhere;
}
.drawer-subtitle {
  margin-top: 4px;
  font-size: 13px;
  color: var(--color-text-soft);
  line-height: 1.5;
}
.drawer-close {
  flex: none;
  background: var(--color-surface);
  border: 1.5px solid var(--color-line);
}
.drawer-close:hover {
  background: var(--color-wheat-pale);
  border-color: var(--color-line-strong);
}
.drawer-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px 22px 20px;
}
.drawer-foot {
  flex: none;
  padding: 16px 22px 20px;
  padding-bottom: max(20px, env(safe-area-inset-bottom));
  background: var(--color-surface);
  border-top: 1px solid var(--color-line);
  box-shadow: 0 -12px 28px -22px rgba(92, 52, 28, 0.35);
}

@media (max-width: 520px) {
  .drawer-head {
    padding-left: 18px;
    padding-right: 18px;
  }
  .drawer-body {
    padding-left: 18px;
    padding-right: 18px;
  }
  .drawer-foot {
    padding-left: 18px;
    padding-right: 18px;
  }
}
</style>
