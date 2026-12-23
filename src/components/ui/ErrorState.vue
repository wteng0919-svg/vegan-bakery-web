<script setup lang="ts">
import AppIcon from './AppIcon.vue'

withDefaults(
  defineProps<{
    title?: string
    message?: string
    retryLabel?: string
    compact?: boolean
  }>(),
  {
    title: '加载没有成功',
    message: '可能是演示服务打了个盹，请再试一次。',
    retryLabel: '重新加载',
    compact: false,
  },
)

const emit = defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="error-state" :class="{ 'error-state--compact': compact }" role="alert">
    <span class="error-state__icon" aria-hidden="true"><AppIcon name="circle-alert" :size="26" /></span>
    <div class="error-state__copy">
      <h3 class="error-state__title">{{ title }}</h3>
      <p class="error-state__message">{{ message }}</p>
    </div>
    <button type="button" class="btn btn--outline btn--sm error-state__btn" @click="emit('retry')">
      <AppIcon name="refresh" :size="16" />
      <span>{{ retryLabel }}</span>
    </button>
  </div>
</template>

<style scoped>
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 10px;
  padding: 34px 22px;
  border-radius: 26px;
  background: #fff7f2;
  border: 1.5px solid #ecc8b8;
}
.error-state--compact {
  padding: 20px 16px;
  border-radius: 20px;
}
.error-state__icon {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--color-danger-bg);
  color: var(--color-danger);
}
.error-state__title {
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 800;
  color: var(--color-cocoa-ink);
  overflow-wrap: anywhere;
}
.error-state__message {
  margin-top: 4px;
  font-size: 14px;
  line-height: 1.65;
  color: var(--color-text-soft);
  max-width: 44ch;
  overflow-wrap: anywhere;
}
.error-state__btn {
  margin-top: 4px;
}
</style>
