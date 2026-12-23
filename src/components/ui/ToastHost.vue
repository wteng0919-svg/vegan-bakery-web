<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import AppIcon from './AppIcon.vue'
import { useUiStore } from '@/stores/ui'
import type { ToastTone } from '@/types'
import type { IconName } from './icons'

const ui = useUiStore()
const { toasts } = storeToRefs(ui)

const ICONS: Record<ToastTone, IconName> = {
  success: 'circle-check',
  info: 'info',
  warn: 'alert',
  error: 'circle-alert',
}

const toastCount = computed(() => toasts.value.length)
</script>

<template>
  <Teleport to="body">
    <div
      class="toast-host"
      :class="{ 'is-empty': toastCount === 0 }"
      aria-live="polite"
      aria-atomic="false"
    >
      <TransitionGroup name="toast">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="toast"
          :class="`toast--${toast.tone}`"
          role="status"
        >
          <span class="toast__icon" aria-hidden="true">
            <AppIcon :name="ICONS[toast.tone]" :size="20" />
          </span>
          <p class="toast__message">{{ toast.message }}</p>
          <button
            v-if="toast.actionLabel"
            type="button"
            class="toast__action"
            @click="ui.runToastAction(toast.id)"
          >
            {{ toast.actionLabel }}
          </button>
          <button
            type="button"
            class="toast__close"
            aria-label="关闭提示"
            @click="ui.dismissToast(toast.id)"
          >
            <AppIcon name="close" :size="16" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-host {
  position: fixed;
  left: 50%;
  bottom: max(22px, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  z-index: 1300;
  width: min(560px, calc(100vw - 24px));
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  pointer-events: none;
}
.toast-host.is-empty {
  width: 0;
}
.toast {
  pointer-events: none;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  max-width: 100%;
  padding: 11px 12px 11px 14px;
  border-radius: 18px;
  background: var(--color-cocoa-ink);
  color: #fff9f1;
  box-shadow: 0 18px 36px -16px rgba(42, 22, 10, 0.65);
  border: 1px solid rgba(255, 249, 241, 0.12);
}
.toast__icon {
  flex: none;
  display: inline-flex;
  color: var(--color-wheat-soft);
}
.toast--success .toast__icon {
  color: #c9d49a;
}
.toast--warn .toast__icon {
  color: var(--color-wheat);
}
.toast--error .toast__icon {
  color: #f0a58e;
}
.toast__message {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  color: #fff9f1;
  overflow-wrap: anywhere;
}
.toast__action {
  pointer-events: auto;
  flex: none;
  min-height: 36px;
  padding: 0 12px;
  border-radius: 999px;
  background: var(--color-wheat);
  color: var(--color-cocoa-ink);
  font-size: 13px;
  font-weight: 800;
  white-space: nowrap;
}
.toast__action:hover {
  background: #e8a868;
}
.toast__close {
  pointer-events: auto;
  flex: none;
  width: 34px;
  height: 34px;
  display: inline-grid;
  place-items: center;
  border-radius: 50%;
  color: rgba(255, 249, 241, 0.82);
}
.toast__close:hover {
  background: rgba(255, 249, 241, 0.12);
  color: #fff9f1;
}
.toast :focus-visible {
  outline-color: #f8d8ae;
}
.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.22s ease,
    transform 0.22s ease;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(12px) scale(0.98);
}
</style>
