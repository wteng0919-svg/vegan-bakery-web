<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { BRAND } from '@/config/brand'
import { EXPRESS_SCOPE_TEXT } from '@/config/commerce'
import { catalogService, getErrorMessage } from '@/services'
import { useChannelStore } from '@/stores/channel'
import type { CategoryFilter, CategoryOption } from '@/types'
import AppIcon from '@/components/ui/AppIcon.vue'
import ChannelSwitcher from '@/components/layout/ChannelSwitcher.vue'
import HeroSection from '@/components/home/HeroSection.vue'
import ValueStrip from '@/components/home/ValueStrip.vue'
import ChannelPanel from '@/components/home/ChannelPanel.vue'
import ProductList from '@/components/home/ProductList.vue'
import DeliverySection from '@/components/home/DeliverySection.vue'
import StorySection from '@/components/home/StorySection.vue'

const channelStore = useChannelStore()
const category = ref<CategoryFilter>('all')

/* -------------------------- 后端动态分类 -------------------------- */
const backendCategories = ref<CategoryOption[]>([])
const categoriesLoading = ref(true)
const categoriesError = ref('')
let categoriesSeq = 0

const categoryButtons = computed<CategoryOption[]>(() => [
  { value: 'all', label: '全部', description: '当前通道的全部上架商品' },
  ...backendCategories.value,
])

async function loadCategories(): Promise<void> {
  const seq = (categoriesSeq += 1)
  categoriesLoading.value = true
  categoriesError.value = ''
  try {
    const result = await catalogService.listCategories()
    if (seq !== categoriesSeq) return
    backendCategories.value = result
    // 分类列表成功返回后，如果当前选中分类已不存在则重置为 all
    if (category.value !== 'all' && !result.some((option) => option.value === category.value)) {
      category.value = 'all'
    }
  } catch (err) {
    if (seq !== categoriesSeq) return
    categoriesError.value = getErrorMessage(err, '分类加载失败，请稍后再试')
  } finally {
    if (seq === categoriesSeq) categoriesLoading.value = false
  }
}

onMounted(() => {
  void loadCategories()
})

// 切换通道时回到「全部」，避免停留在另一个通道没有商品的分类里
watch(
  () => channelStore.channel,
  () => {
    category.value = 'all'
  },
)

const sectionSub = computed(() =>
  channelStore.channel === 'express'
    ? `${EXPRESS_SCOPE_TEXT}，可选预计发货日，不承诺固定到达日。`
    : '西安鲜作通道 · 预约自取或同城配送，鲜作按预约时段准备。',
)
</script>

<template>
  <div class="home-page">
    <HeroSection />
    <ValueStrip />

    <section id="products" class="section products-section" aria-labelledby="products-title">
      <div class="container">
        <div class="section-head products-head">
          <div class="products-head__copy">
            <p class="eyebrow">本周烘焙单</p>
            <h2 id="products-title" class="section-title">今天，想吃点什么？</h2>
            <p class="section-sub">{{ sectionSub }}</p>
          </div>
          <div class="products-head__switch">
            <p class="products-head__switch-label">
              <AppIcon name="store" :size="15" />
              <span>切换销售通道</span>
            </p>
            <ChannelSwitcher variant="panel" />
          </div>
        </div>

        <ChannelPanel />

        <div class="products-toolbar">
          <div class="products-filters" role="group" aria-label="商品分类筛选">
            <button
              v-for="option in categoryButtons"
              :key="option.value"
              type="button"
              class="chip"
              :class="{ 'is-active': category === option.value }"
              :aria-pressed="category === option.value"
              :data-category="option.value"
              :title="option.description || undefined"
              @click="category = option.value"
            >
              {{ option.label }}
            </button>
          </div>
          <p class="products-toolbar__note">
            <AppIcon name="info" :size="15" />
            <span>{{ BRAND.demoNotice }}</span>
          </p>
        </div>

        <div v-if="categoriesLoading" class="products-categories-status" role="status">
          <span class="products-categories-status__dot" aria-hidden="true" />
          <span>正在加载商品分类…</span>
        </div>
        <div v-else-if="categoriesError" class="products-categories-status is-error" role="alert">
          <span>分类暂时没有加载出来：{{ categoriesError }}（仍可浏览「全部」商品）</span>
          <button
            type="button"
            class="btn btn--link btn--sm products-categories-status__retry"
            data-testid="categories-retry"
            @click="loadCategories"
          >
            重试
          </button>
        </div>

        <ProductList
          class="products-list"
          :channel="channelStore.channel"
          :category="category"
          @reset-category="category = 'all'"
        />
      </div>
    </section>

    <DeliverySection />
    <StorySection />
  </div>
</template>

<style scoped>
#products {
  scroll-margin-top: 92px;
  padding: 62px 0 30px;
}
.products-head {
  align-items: flex-end;
}
.products-head__copy {
  min-width: 0;
  flex: 1 1 420px;
}
.products-head__switch {
  flex: none;
  width: 340px;
  padding: 10px 12px 12px;
  border-radius: 24px;
  background: rgba(253, 243, 230, 0.72);
  border: 1px solid var(--color-line);
}
.products-head__switch-label {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 7px;
  padding-left: 4px;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: var(--color-text-soft);
}
.products-head__switch-label .app-icon {
  color: var(--color-cocoa);
}
.products-toolbar {
  margin-top: 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px 20px;
  flex-wrap: wrap;
}
.products-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}
.products-filters .chip {
  max-width: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
  text-align: center;
  padding-top: 6px;
  padding-bottom: 6px;
}
.products-toolbar__note {
  display: inline-flex;
  align-items: flex-start;
  gap: 5px;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.products-toolbar__note .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-cocoa);
}
.products-categories-status {
  margin-top: 10px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.products-categories-status.is-error {
  color: var(--color-danger-deep);
}
.products-categories-status__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-wheat-strong);
  animation: categories-pulse 1.1s ease-in-out infinite;
}
.products-categories-status__retry {
  min-height: 30px;
  padding: 0 8px;
}
@keyframes categories-pulse {
  0%,
  100% {
    opacity: 0.35;
  }
  50% {
    opacity: 1;
  }
}
.products-list {
  margin-top: 20px;
}

@media (max-width: 960px) {
  #products {
    scroll-margin-top: 128px;
  }
}

@media (max-width: 720px) {
  #products {
    padding-top: 48px;
  }
  .products-head__switch {
    width: 100%;
    max-width: none;
  }
  .products-head__switch :deep(.channel-switch) {
    max-width: none;
  }
  .products-toolbar {
    align-items: flex-start;
    flex-direction: column;
    gap: 10px;
  }
  .products-filters {
    gap: 7px;
  }
  .products-filters .chip {
    min-height: 38px;
    padding: 0 13px;
    font-size: 13.5px;
  }
}
</style>
