<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { BRAND } from '@/config/brand'
import { CATEGORY_OPTIONS, EXPRESS_SCOPE_TEXT } from '@/config/commerce'
import { useChannelStore } from '@/stores/channel'
import type { CategoryFilter } from '@/types'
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
              v-for="option in CATEGORY_OPTIONS"
              :key="option.value"
              type="button"
              class="chip"
              :class="{ 'is-active': category === option.value }"
              :aria-pressed="category === option.value"
              :data-category="option.value"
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
