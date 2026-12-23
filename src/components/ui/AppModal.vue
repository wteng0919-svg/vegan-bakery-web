<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import AppIcon from './AppIcon.vue'
import AppSpinner from './AppSpinner.vue'
import { useOverlay } from '@/composables/useOverlay'
import type { IconName } from './icons'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    description?: string
    confirmLabel?: string
    cancelLabel?: string
    loadingLabel?: string
    tone?: 'primary' | 'danger' | 'accent'
    icon?: IconName
    loading?: boolean
  }>(),
  {
    description: '',
    confirmLabel: '确认',
    cancelLabel: '再想想',
    loadingLabel: '处理中…',
    tone: 'primary',
    icon: 'info',
    loading: false,
  },
)

const emit = defineEmits<{ confirm: []; cancel: [] }>()

const panelRef = ref<HTMLElement | null>(null)
const autoId = useId()
const titleId = computed(() => `modal-title-${autoId}`)
const descId = computed(() => `modal-desc-${autoId}`)

function requestCancel(): void {
  if (props.loading) return
  emit('cancel')
}

useOverlay(panelRef, () => props.open, requestCancel)

const confirmClass = computed(() => {
  if (props.tone === 'danger') return 'btn--primary-danger'
  if (props.tone === 'accent') return 'btn--wheat'
  return 'btn--primary'
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="modal-root">
        <div class="overlay-backdrop" aria-hidden="true" @click="requestCancel" />
        <div
          ref="panelRef"
          class="modal-panel"
          role="alertdialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          :aria-describedby="descId"
          tabindex="-1"
        >
          <button
            type="button"
            class="icon-btn modal-close"
            aria-label="关闭弹窗"
            :disabled="loading"
            @click="requestCancel"
          >
            <AppIcon name="close" :size="18" />
          </button>

          <div class="modal-icon" :class="`modal-icon--${tone}`" aria-hidden="true">
            <AppIcon :name="icon" :size="24" />
          </div>

          <h2 :id="titleId" class="modal-title">{{ title }}</h2>
          <p v-if="description" :id="descId" class="modal-desc">{{ description }}</p>
          <div v-if="$slots.default" class="modal-extra"><slot /></div>

          <div class="modal-actions">
            <button
              type="button"
              class="btn btn--ghost"
              :disabled="loading"
              data-autofocus
              @click="requestCancel"
            >
              {{ cancelLabel }}
            </button>
            <button
              type="button"
              class="btn"
              :class="confirmClass"
              :disabled="loading"
              :aria-busy="loading"
              @click="emit('confirm')"
            >
              <AppSpinner v-if="loading" :size="16" />
              <span>{{ loading ? loadingLabel : confirmLabel }}</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-root {
  position: fixed;
  inset: 0;
  z-index: 1100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}
.modal-panel {
  position: relative;
  z-index: 1;
  width: min(460px, 100%);
  max-height: calc(100dvh - 32px);
  overflow-y: auto;
  background: var(--color-surface);
  border-radius: 30px;
  padding: 30px 26px 24px;
  text-align: center;
  box-shadow: 0 34px 70px -26px rgba(52, 28, 13, 0.55);
  border: 1px solid rgba(135, 82, 45, 0.12);
  outline: none;
}
.modal-close {
  position: absolute;
  top: 14px;
  right: 14px;
  width: 40px;
  height: 40px;
  background: var(--color-logo-bg);
  border: 1px solid var(--color-line);
}
.modal-icon {
  width: 58px;
  height: 58px;
  margin: 0 auto 14px;
  display: grid;
  place-items: center;
  border-radius: 50%;
}
.modal-icon--primary {
  background: var(--color-wheat-pale);
  color: var(--color-cocoa);
}
.modal-icon--danger {
  background: var(--color-danger-bg);
  color: var(--color-danger);
}
.modal-icon--accent {
  background: var(--color-green-soft);
  color: var(--color-green-deep);
}
.modal-title {
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 800;
  line-height: 1.35;
  color: var(--color-cocoa-ink);
  overflow-wrap: anywhere;
}
.modal-desc {
  margin-top: 10px;
  font-size: 14.5px;
  line-height: 1.75;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.modal-extra {
  margin-top: 14px;
  text-align: left;
}
.modal-actions {
  margin-top: 22px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.modal-actions .btn {
  width: 100%;
  padding-left: 12px;
  padding-right: 12px;
}
@media (max-width: 420px) {
  .modal-panel {
    padding: 28px 18px 20px;
    border-radius: 26px;
  }
}
</style>
