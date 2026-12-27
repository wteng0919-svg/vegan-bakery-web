<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  PLACEHOLDER_PRODUCT_IMAGE,
  resolveImageSource,
  type ResolvedImageKind,
} from '@/utils/assets'

/**
 * 统一商品图片组件：
 * - 真实 imageUrl 优先；仅旧四款 imageKey 回退本地 SVG 插画；其余使用中性占位图
 * - 真实图片加载失败时回退到中性占位图，并记录失败的 URL，避免错误循环与重复请求
 * - width / height / sizes / class / loading / data-* 通过属性透传到 img 元素
 */
const props = withDefaults(
  defineProps<{
    imageUrl?: string | null
    imageKey?: string | null
    alt: string
    loading?: 'lazy' | 'eager'
  }>(),
  {
    imageUrl: null,
    imageKey: null,
    loading: 'lazy',
  },
)

const failedSrc = ref<string | null>(null)

const resolved = computed(() => resolveImageSource({ imageUrl: props.imageUrl, imageKey: props.imageKey }))

const failed = computed(() => !!failedSrc.value && failedSrc.value === resolved.value.url)

const src = computed(() => (failed.value ? PLACEHOLDER_PRODUCT_IMAGE : resolved.value.url))

const kind = computed<ResolvedImageKind>(() => (failed.value ? 'placeholder' : resolved.value.kind))

const finalAlt = computed(() => {
  if (kind.value === 'placeholder') {
    return `${props.alt}（暂无商品图片）`
  }
  return props.alt
})

function onError(): void {
  // 占位图自身失败时不再重试，避免错误循环
  if (resolved.value.url === PLACEHOLDER_PRODUCT_IMAGE) return
  if (failedSrc.value !== resolved.value.url) {
    failedSrc.value = resolved.value.url
  }
}
</script>

<template>
  <img
    :src="src"
    :alt="finalAlt"
    :loading="loading"
    :data-image-kind="kind"
    decoding="async"
    @error="onError"
  />
</template>
