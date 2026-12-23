<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: number
    label?: string
  }>(),
  { size: 18, label: '' },
)
</script>

<template>
  <span class="spinner-wrap" :class="{ 'is-inline': !!label }">
    <span
      class="spinner"
      :style="{ width: `${size}px`, height: `${size}px` }"
      role="status"
      :aria-label="label || '加载中'"
    />
    <span v-if="label" class="spinner-label">{{ label }}</span>
  </span>
</template>

<style scoped>
.spinner-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  vertical-align: middle;
}
.spinner {
  display: inline-block;
  flex: none;
  border-radius: 50%;
  border: 2.5px solid rgba(135, 82, 45, 0.22);
  border-top-color: var(--color-cocoa);
  animation: spin 0.8s linear infinite;
}
.spinner-label {
  font-size: 14px;
  font-weight: 600;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation-duration: 1.6s;
  }
}
</style>
