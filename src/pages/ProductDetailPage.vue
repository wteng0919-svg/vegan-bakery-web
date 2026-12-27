<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { BRAND } from '@/config/brand'
import {
  CHANNELS,
  EXPRESS_SCOPE_TEXT,
  FULFILLMENTS,
  getCategoryLabel,
} from '@/config/commerce'
import {
  calculateSelection,
  customizationSignature,
  getDefaultCustomizations,
  getDefaultSkuForChannel,
  getSkusForChannel,
  validateCustomizations,
} from '@/domain/sku'
import { catalogService, getErrorMessage, isServiceError } from '@/services'
import { useCartStore } from '@/stores/cart'
import { useChannelStore } from '@/stores/channel'
import { useOptionsStore } from '@/stores/options'
import { useUiStore } from '@/stores/ui'
import type {
  Channel,
  CustomizationInput,
  Product,
  ProductImage as ProductImageData,
  ProductSku,
} from '@/types'
import {
  getProductGalleryImages,
  resolveImageSource,
  resolveProductImageSource,
} from '@/utils/assets'
import { formatMoney } from '@/utils/money'
import AppIcon from '@/components/ui/AppIcon.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import NotFoundState from '@/components/ui/NotFoundState.vue'
import ProductImage from '@/components/ui/ProductImage.vue'
import QuantityStepper from '@/components/ui/QuantityStepper.vue'
import ProductCustomizer from '@/components/product/ProductCustomizer.vue'

const route = useRoute()
const channelStore = useChannelStore()
const cartStore = useCartStore()
const optionsStore = useOptionsStore()
const ui = useUiStore()

const loading = ref(true)
const error = ref('')
const notFound = ref(false)
const product = ref<Product | null>(null)
const selectedSkuId = ref('')
const customizations = ref<CustomizationInput>({})
const quantity = ref(1)
const feedback = ref<{ ok: boolean; message: string } | null>(null)
const selectedImageKey = ref('')

let requestSeq = 0

const availableSkus = computed(() =>
  product.value ? getSkusForChannel(product.value, channelStore.channel) : [],
)
const availableSkuIds = computed(() => availableSkus.value.map((sku) => sku.id))
const isAvailableInChannel = computed(() => availableSkus.value.length > 0)

const selectedSku = computed<ProductSku | null>(() => {
  const current = product.value
  if (!current) return null
  return (
    availableSkus.value.find((sku) => sku.id === selectedSkuId.value) ??
    availableSkus.value[0] ??
    current.skus.find((sku) => sku.id === selectedSkuId.value) ??
    current.skus[0] ??
    null
  )
})

/* ------------------------------ 商品图片 ------------------------------ */
const galleryImages = computed(() =>
  product.value ? getProductGalleryImages(product.value) : [],
)
const primaryGalleryImage = computed(
  () => galleryImages.value.find((image) => image.isPrimary) ?? galleryImages.value[0] ?? null,
)
function imageIdentity(image: ProductImageData): string {
  return String(image.id)
}
const activeGalleryImage = computed(
  () =>
    galleryImages.value.find((image) => imageIdentity(image) === selectedImageKey.value) ??
    primaryGalleryImage.value,
)
const displayImage = computed(() => {
  const current = product.value
  if (!current) return { imageUrl: null as string | null, imageKey: null as string | null, alt: '' }
  const active = activeGalleryImage.value
  if (active) {
    return {
      imageUrl: active.url,
      imageKey: null,
      alt:
        (active.altText ?? '').trim() ||
        `${current.name}${selectedSku.value ? ` ${selectedSku.value.specLabel}` : ''}`,
    }
  }
  return resolveProductImageSource(current, selectedSku.value)
})
const displayImageKind = computed(
  () =>
    resolveImageSource({
      imageUrl: displayImage.value.imageUrl,
      imageKey: displayImage.value.imageKey,
    }).kind,
)
const categoryLabel = computed(() =>
  product.value ? getCategoryLabel(product.value.category, product.value.categoryName) : '',
)
const expressOptions = computed(() => optionsStore.express)

function selectGalleryImage(image: ProductImageData): void {
  const next = imageIdentity(image)
  if (selectedImageKey.value === next) return
  selectedImageKey.value = next
}

const purchasable = computed(() => !!product.value && !!selectedSku.value && isAvailableInChannel.value)

const selection = computed(() =>
  selectedSku.value ? calculateSelection(selectedSku.value, customizations.value) : null,
)
const unitPriceCents = computed(() => selection.value?.unitPriceCents ?? 0)
const deltaCents = computed(() => selection.value?.deltaCents ?? 0)
const basePriceCents = computed(() => selectedSku.value?.priceCents ?? 0)

const currentKey = computed(() =>
  selectedSku.value && selection.value
    ? customizationSignature(selectedSku.value.id, selection.value.customizations)
    : '',
)
const inCartQuantity = computed(() => {
  if (!currentKey.value) return 0
  const found = cartStore.items.find((item) => item.key === currentKey.value)
  return found?.quantity ?? 0
})
const maxPerOrder = computed(() => selectedSku.value?.maxPerOrder ?? 1)
const limitReached = computed(() => inCartQuantity.value >= maxPerOrder.value)
const quantityMax = computed(() => Math.max(1, maxPerOrder.value - inCartQuantity.value))

const targetChannel = computed<Channel>(() => {
  if (!product.value) return channelStore.channel
  if (product.value.channels.includes(channelStore.channel)) return channelStore.channel
  return product.value.channels[0] ?? channelStore.channel
})
const targetChannelLabel = computed(() => CHANNELS[targetChannel.value].label)

const purchaseHint = computed(() => {
  if (!purchasable.value) return '当前通道暂不可售'
  if (limitReached.value) {
    return `每单限购 ${maxPerOrder.value} 件，购物袋已有 ${inCartQuantity.value} 件`
  }
  if (inCartQuantity.value > 0) {
    return `购物袋已有 ${inCartQuantity.value} 件，每单限购 ${maxPerOrder.value} 件`
  }
  return `每单限购 ${maxPerOrder.value} 件`
})

const addButtonLabel = computed(() => {
  if (!purchasable.value) return '当前通道暂不可售'
  if (limitReached.value) return `已达每单限购 ${maxPerOrder.value} 件`
  return `加入购物袋 · ${formatMoney(unitPriceCents.value * quantity.value)}`
})

function resetForChannel(): void {
  const current = product.value
  if (!current) return
  const preferred = getDefaultSkuForChannel(current, channelStore.channel) ?? current.skus[0]
  selectedSkuId.value = preferred?.id ?? ''
  customizations.value = preferred ? getDefaultCustomizations(preferred) : {}
  quantity.value = 1
  feedback.value = null
}

async function load(): Promise<void> {
  const seq = (requestSeq += 1)
  const slug = String(route.params.slug ?? '')
  loading.value = true
  error.value = ''
  notFound.value = false
  product.value = null
  feedback.value = null
  selectedSkuId.value = ''
  selectedImageKey.value = ''
  customizations.value = {}
  quantity.value = 1

  try {
    const result = await catalogService.getProduct(slug)
    if (seq !== requestSeq) return
    product.value = result
    resetForChannel()
    document.title = `${result.name} | ${BRAND.name}`
  } catch (err) {
    if (seq !== requestSeq) return
    if (isServiceError(err) && err.code === 'NOT_FOUND') {
      notFound.value = true
      document.title = `没有找到这款烘焙 | ${BRAND.name}`
    } else {
      error.value = getErrorMessage(err, '商品详情加载失败，请稍后再试')
    }
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

function selectSku(skuId: string): void {
  if (!product.value || !availableSkuIds.value.includes(skuId)) return
  const sku = product.value.skus.find((item) => item.id === skuId)
  if (!sku) return
  selectedSkuId.value = sku.id
  customizations.value = getDefaultCustomizations(sku)
  quantity.value = 1
  feedback.value = null
}

function onCustomizationsUpdate(next: CustomizationInput): void {
  customizations.value = next
}

function handleAddToCart(): void {
  if (!product.value || !selectedSku.value || !purchasable.value) return
  if (limitReached.value) {
    ui.notify({
      message: `「${product.value.name}」每单限购 ${maxPerOrder.value} 件，可调整数量或更换定制内容`,
      tone: 'warn',
      actionLabel: '打开购物袋',
      action: () => ui.openCart(),
    })
    return
  }
  const issues = validateCustomizations(selectedSku.value, customizations.value)
  if (issues.length > 0) {
    feedback.value = { ok: false, message: issues[0].message }
    return
  }
  const result = cartStore.addItem(product.value, selectedSku.value, customizations.value, quantity.value)
  if (result.ok) {
    feedback.value = { ok: true, message: `${result.message}，已放入「${channelStore.config.label}」购物袋。` }
    quantity.value = 1
    ui.notify({
      message: result.message,
      tone: 'success',
      actionLabel: '打开购物袋',
      action: () => ui.openCart(),
    })
  } else {
    feedback.value = { ok: false, message: result.message }
    ui.notify({
      message: result.message,
      tone: 'warn',
      actionLabel: '打开购物袋',
      action: () => ui.openCart(),
    })
  }
}

function switchToTargetChannel(): void {
  const next = targetChannel.value
  if (next === channelStore.channel) return
  channelStore.setChannel(next)
  ui.notify({
    message: `已切换到「${CHANNELS[next].label}」通道`,
    tone: 'info',
    duration: 2400,
  })
  void nextTick(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  })
}

watch(
  () => route.params.slug,
  () => {
    void load()
  },
  { immediate: true },
)

onMounted(() => {
  void optionsStore.load()
})

watch(
  () => channelStore.channel,
  () => {
    if (loading.value) return
    resetForChannel()
  },
)

watch(customizations, () => {
  if (feedback.value) feedback.value = null
}, { deep: true })

watch(quantityMax, (max) => {
  if (quantity.value > max) quantity.value = max
})
</script>

<template>
  <div class="page-shell product-page">
    <div class="container">
      <!-- 加载骨架 -->
      <div v-if="loading" class="detail-skeleton" aria-hidden="true">
        <div class="skeleton detail-skeleton__gallery" />
        <div class="detail-skeleton__panel">
          <div class="skeleton detail-skeleton__line detail-skeleton__line--sm" />
          <div class="skeleton detail-skeleton__line detail-skeleton__line--title" />
          <div class="skeleton detail-skeleton__line detail-skeleton__line--md" />
          <div class="skeleton detail-skeleton__price" />
          <div class="skeleton detail-skeleton__line" />
          <div class="skeleton detail-skeleton__line" />
          <div class="skeleton detail-skeleton__line detail-skeleton__line--md" />
          <div class="skeleton detail-skeleton__btn" />
        </div>
      </div>
      <p v-if="loading" class="sr-only" role="status">正在加载商品详情…</p>

      <!-- 无效 slug：友好的 404 -->
      <NotFoundState
        v-else-if="notFound"
        eyebrow="404 · 这款烘焙不见了"
        title="没有找到这款烘焙"
        description="它可能已经下架，或者链接写错了。回到首页看看正在出炉的暖焙与常温好物吧。"
        primary-to="/"
        primary-label="回首页逛逛"
        secondary-to="/orders"
        secondary-label="查看我的订单"
      />

      <ErrorState
        v-else-if="error || !product || !selectedSku"
        title="商品详情没有加载出来"
        :message="error || '请稍后再试'"
        retry-label="重新加载详情"
        @retry="load"
      />

      <template v-else>
        <nav class="breadcrumb" aria-label="面包屑导航">
          <RouterLink to="/">首页</RouterLink>
          <span class="breadcrumb__sep" aria-hidden="true">/</span>
          <RouterLink :to="{ path: '/', hash: '#products' }">
            {{ channelStore.config.label }}
          </RouterLink>
          <span class="breadcrumb__sep" aria-hidden="true">/</span>
          <span class="breadcrumb__current" aria-current="page">{{ product.name }}</span>
        </nav>

        <div class="detail-grid">
          <!-- 左：商品图片 -->
          <div class="detail-gallery">
            <div class="gallery-main">
              <span v-if="product.badge" class="badge badge--wheat gallery-main__badge">
                {{ product.badge }}
              </span>
              <span v-if="categoryLabel" class="badge badge--surface gallery-main__category">
                {{ categoryLabel }}
              </span>
              <ProductImage
                :image-url="displayImage.imageUrl"
                :image-key="displayImage.imageKey"
                :alt="displayImage.alt"
                width="800"
                height="640"
                sizes="(max-width: 960px) 100vw, 50vw"
                loading="eager"
                data-testid="gallery-main-image"
              />
            </div>
            <div v-if="galleryImages.length > 1" class="gallery-strip">
              <div class="gallery-thumbs" role="group" aria-label="商品图片缩略图">
                <button
                  v-for="(image, index) in galleryImages"
                  :key="imageIdentity(image)"
                  type="button"
                  class="gallery-thumb"
                  :class="{
                    'is-active':
                      !!activeGalleryImage &&
                      imageIdentity(activeGalleryImage) === imageIdentity(image),
                  }"
                  :aria-pressed="
                    !!activeGalleryImage && imageIdentity(activeGalleryImage) === imageIdentity(image)
                  "
                  :aria-label="`查看「${product.name}」第 ${index + 1} 张图片${
                    (image.altText || '').trim() ? '：' + image.altText : ''
                  }`"
                  :title="(image.altText || '').trim() || `图片 ${index + 1}`"
                  :data-testid="`gallery-thumb-${index}`"
                  @click="selectGalleryImage(image)"
                >
                  <ProductImage
                    :image-url="image.url"
                    :alt="
                      (image.altText || '').trim() || `${product.name} 图片 ${index + 1}`
                    "
                    width="160"
                    height="128"
                    loading="lazy"
                  />
                </button>
              </div>
              <p class="gallery-strip__note">
                <AppIcon name="sparkles" :size="16" />
                <span>共 {{ galleryImages.length }} 张商品图片，可点击缩略图或使用键盘切换主图。</span>
              </p>
            </div>
            <p v-else class="gallery-strip__note gallery-strip__note--single">
              <AppIcon name="sparkles" :size="16" />
              <span v-if="displayImageKind === 'legacy'">
                旧款商品暂无实时商品图，使用品牌手作插画展示。
              </span>
              <span v-else-if="displayImageKind === 'placeholder'">
                商家暂未上传商品图片，当前显示中性占位图。
              </span>
              <span v-else>共 1 张商品图片。</span>
            </p>
          </div>

          <!-- 右：商品信息、规格与定制 -->
          <div class="detail-panel">
            <div class="detail-tags">
              <span class="badge badge--green">{{ channelStore.config.label }}</span>
              <span v-if="categoryLabel" class="badge badge--wheat-soft">{{ categoryLabel }}</span>
              <span class="badge badge--surface">商品详情</span>
            </div>

            <h1 class="detail-title">{{ product.name }}</h1>
            <p class="detail-tagline">{{ product.tagline }}</p>
            <p class="detail-byline">{{ BRAND.name }} · {{ BRAND.slogan }}</p>

            <div v-if="!isAvailableInChannel" class="notice notice--warn product-unavailable" role="status">
              <AppIcon name="info" :size="18" class="notice__icon" />
              <div class="product-unavailable__body">
                <strong>「{{ product.name }}」只在{{ targetChannelLabel }}通道上架</strong>
                <p>
                  当前是「{{ channelStore.config.label }}」通道。两个通道的商品与购物袋分开保存，不会合并结算。
                </p>
                <button type="button" class="btn btn--primary btn--sm" @click="switchToTargetChannel">
                  <AppIcon name="refresh" :size="15" />
                  <span>切换到{{ targetChannelLabel }}并查看</span>
                </button>
              </div>
            </div>

            <div class="detail-price-row">
              <div class="detail-price">
                <span class="detail-price__label">商品价</span>
                <strong data-testid="detail-price">{{ formatMoney(unitPriceCents) }}</strong>
              </div>
              <p v-if="deltaCents > 0" class="detail-price__breakdown">
                基础价 {{ formatMoney(basePriceCents) }} + 定制价差 {{ formatMoney(deltaCents) }}
              </p>
              <p v-else class="detail-price__breakdown">定制价差会即时计入上方价格</p>
            </div>

            <p class="detail-desc">{{ product.description }}</p>

            <ul class="detail-highlights" aria-label="商品亮点">
              <li v-for="highlight in product.highlights" :key="highlight">
                <AppIcon name="check" :size="14" :stroke-width="2.4" />
                <span>{{ highlight }}</span>
              </li>
            </ul>

            <!-- 规格选择（支持未来多 SKU） -->
            <div class="detail-block">
              <div class="detail-block__head">
                <h2 class="detail-block__title">规格选择</h2>
                <span class="detail-block__hint">商品 SPU + SKU 结构</span>
              </div>
              <div class="sku-grid">
                <button
                  v-for="skuOption in product.skus"
                  :key="skuOption.id"
                  type="button"
                  class="sku-option"
                  :class="{
                    'is-selected': selectedSku.id === skuOption.id && isAvailableInChannel,
                    'is-unavailable': !availableSkuIds.includes(skuOption.id),
                  }"
                  :disabled="!availableSkuIds.includes(skuOption.id)"
                  :aria-pressed="selectedSku.id === skuOption.id && isAvailableInChannel"
                  @click="selectSku(skuOption.id)"
                >
                  <span class="sku-option__dot" aria-hidden="true" />
                  <span class="sku-option__body">
                    <strong>{{ skuOption.specLabel }}</strong>
                    <small>
                      {{ formatMoney(skuOption.priceCents) }} · 每单限购 {{ skuOption.maxPerOrder }} 件
                      <template v-if="!availableSkuIds.includes(skuOption.id)">
                        · 当前通道不可售
                      </template>
                    </small>
                  </span>
                </button>
              </div>
            </div>

            <!-- 规格定制 -->
            <ProductCustomizer
              v-if="purchasable"
              :sku="selectedSku"
              :model-value="customizations"
              :disabled="!purchasable"
              @update:model-value="onCustomizationsUpdate"
            />

            <!-- 数量与加入购物袋 -->
            <div class="purchase">
              <p class="purchase__lead">
                <AppIcon name="clock" :size="15" />
                <span>
                  需提前 {{ product.leadTimeDays }} 天预订 · 支持
                  {{ selectedSku.fulfillments.map((item) => FULFILLMENTS[item].label).join(' / ') }}
                  （以服务端可预约时段为准）
                </span>
              </p>

              <div class="purchase__qty">
                <span class="purchase__qty-label">数量</span>
                <QuantityStepper
                  v-model="quantity"
                  :min="1"
                  :max="quantityMax"
                  :subject="product.name"
                  :disabled="!purchasable || limitReached"
                />
                <span class="purchase__qty-hint">{{ purchaseHint }}</span>
              </div>

              <button
                type="button"
                class="btn btn--wheat btn--lg btn--block purchase__add"
                :disabled="!purchasable || limitReached"
                data-testid="add-to-cart"
                @click="handleAddToCart"
              >
                <AppIcon name="bag" :size="19" />
                <span>{{ addButtonLabel }}</span>
              </button>

              <div
                v-if="feedback"
                class="add-feedback"
                :class="{ 'add-feedback--error': !feedback.ok }"
                role="status"
              >
                <AppIcon :name="feedback.ok ? 'circle-check' : 'circle-alert'" :size="18" />
                <p>{{ feedback.message }}</p>
                <button
                  v-if="feedback.ok"
                  type="button"
                  class="btn btn--primary btn--sm"
                  data-testid="feedback-open-cart"
                  @click="ui.openCart()"
                >
                  打开购物袋
                </button>
              </div>

              <p class="purchase__demo">
                <AppIcon name="lock" :size="14" />
                <span>加入购物袋不会占用库存或时段；提交订单后由服务端校验并预占。</span>
              </p>
            </div>
          </div>
        </div>

        <!-- 详细信息 -->
        <div class="detail-info-grid">
          <section class="panel info-card" aria-labelledby="info-ingredients">
            <h2 id="info-ingredients" class="info-card__title">
              <span class="info-card__icon"><AppIcon name="leaf" :size="19" /></span>
              <span>配料与过敏原</span>
            </h2>
            <p class="info-card__label">植物配料</p>
            <p class="info-card__text">{{ product.ingredients.join('、') }}。</p>
            <p class="info-card__label">过敏原提示</p>
            <ul class="allergen-list">
              <li v-for="item in product.allergens" :key="item" class="badge badge--warn">
                {{ item }}
              </li>
            </ul>
          </section>

          <section class="panel info-card" aria-labelledby="info-storage">
            <h2 id="info-storage" class="info-card__title">
              <span class="info-card__icon info-card__icon--green"><AppIcon name="box" :size="19" /></span>
              <span>储存与保质期</span>
            </h2>
            <dl class="info-list">
              <div>
                <dt>储存方式</dt>
                <dd>{{ product.storage }}</dd>
              </div>
              <div>
                <dt>保质期</dt>
                <dd>{{ product.shelfLife }}</dd>
              </div>
              <div>
                <dt>预订提前量</dt>
                <dd>需提前 {{ product.leadTimeDays }} 天预订（以服务端可预约时段为准）</dd>
              </div>
            </dl>
            <p class="info-card__foot">以上均为演示信息，不构成真实保质期或储存承诺。</p>
          </section>

          <section class="panel info-card" aria-labelledby="info-fulfil">
            <h2 id="info-fulfil" class="info-card__title">
              <span class="info-card__icon"><AppIcon name="truck" :size="19" /></span>
              <span>履约与通道说明</span>
            </h2>
            <ul class="fulfil-list">
              <li v-for="fulfillment in selectedSku.fulfillments" :key="fulfillment">
                <span class="fulfil-list__icon">
                  <AppIcon :name="FULFILLMENTS[fulfillment].icon" :size="18" />
                </span>
                <div>
                  <strong>{{ FULFILLMENTS[fulfillment].label }}</strong>
                  <p>{{ FULFILLMENTS[fulfillment].description }}</p>
                </div>
              </li>
            </ul>
            <div v-if="selectedSku.fulfillments.includes('pickup')" class="info-card__store-block">
              <p v-if="optionsStore.store" class="info-card__store">
                <AppIcon name="pin" :size="15" />
                <span>
                  {{ optionsStore.store.name }} · {{ optionsStore.store.address }} · 营业时间
                  {{ optionsStore.store.hours }}
                  <template v-if="optionsStore.store.closedNote">
                    · {{ optionsStore.store.closedNote }}
                  </template>
                  · 电话 {{ optionsStore.store.phone }}
                </span>
              </p>
              <p
                v-else-if="optionsStore.error"
                class="info-card__store info-card__store--muted"
                role="status"
              >
                <AppIcon name="info" :size="15" />
                <span>门店信息加载失败：{{ optionsStore.error }}</span>
                <button
                  type="button"
                  class="btn btn--link btn--sm"
                  @click="optionsStore.refresh()"
                >
                  重试
                </button>
              </p>
              <p
                v-else-if="optionsStore.loading || !optionsStore.loaded"
                class="info-card__store info-card__store--muted"
                role="status"
              >
                <AppIcon name="clock" :size="15" />
                <span>正在读取门店信息…</span>
              </p>
              <p v-else class="info-card__store info-card__store--muted">
                <AppIcon name="info" :size="15" />
                <span>门店信息暂未配置，到店自取暂不可用。</span>
              </p>
            </div>
            <p v-if="selectedSku.fulfillments.includes('express')" class="info-card__foot">
              {{ EXPRESS_SCOPE_TEXT }}。
              <template v-if="expressOptions">
                {{ expressOptions.shippingLabel }}：{{ formatMoney(expressOptions.shippingFeeCents) }}；{{
                  expressOptions.shipNote
                }}
              </template>
              <template v-else>
                所选日期为预计发货日，不是到达日期，不承诺固定到达时间；运费与寄送说明以结算页服务端配置为准。
              </template>
            </p>
            <p class="info-card__foot">
              该商品只在「{{ product.channels.map((item) => CHANNELS[item].label).join(' / ') }}」通道上架。
            </p>
          </section>
        </div>

        <p class="detail-demo">
          <AppIcon name="info" :size="15" />
          <span>{{ product.demoNote ? `${product.demoNote} · ` : '' }}{{ BRAND.demoNotice }}</span>
        </p>

        <div class="detail-back">
          <RouterLink :to="{ path: '/', hash: '#products' }" class="btn btn--ghost">
            <AppIcon name="arrow-left" :size="16" />
            <span>返回「{{ channelStore.config.label }}」选品</span>
          </RouterLink>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.product-page {
  padding-top: 20px;
}
.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.02fr);
  gap: 34px;
  align-items: start;
}
.detail-gallery {
  position: sticky;
  top: 96px;
  min-width: 0;
}
.gallery-main {
  position: relative;
  overflow: hidden;
  border-radius: 36px;
  background: var(--color-logo-bg);
  border: 1px solid rgba(135, 82, 45, 0.14);
  box-shadow: var(--shadow-md);
}
.gallery-main img {
  width: 100%;
  height: auto;
  aspect-ratio: 800 / 640;
  object-fit: cover;
}
.gallery-main__badge {
  position: absolute;
  left: 16px;
  top: 16px;
  z-index: 1;
  box-shadow: 0 6px 14px -8px rgba(92, 52, 28, 0.45);
}
.gallery-main__category {
  position: absolute;
  right: 16px;
  top: 16px;
  z-index: 1;
  max-width: calc(100% - 32px);
  white-space: normal;
  overflow-wrap: anywhere;
  text-align: right;
}
.gallery-strip {
  margin-top: 12px;
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 10px 12px;
}
.gallery-strip__note--single {
  margin-top: 12px;
}
.gallery-thumbs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}
.gallery-thumb {
  flex: none;
  width: 78px;
  border-radius: 14px;
  overflow: hidden;
  border: 2px solid var(--color-line-strong);
  background: var(--color-logo-bg);
  padding: 2px;
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    box-shadow 0.16s ease,
    transform 0.16s ease;
}
.gallery-thumb:hover {
  border-color: var(--color-cocoa-300);
}
.gallery-thumb.is-active {
  border-color: var(--color-cocoa);
  box-shadow: 0 0 0 2px rgba(135, 82, 45, 0.18);
}
.gallery-thumb:focus-visible {
  outline: 3px solid var(--color-cocoa);
  outline-offset: 2px;
}
.gallery-thumb img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 5 / 4;
  object-fit: cover;
  border-radius: 9px;
}
.gallery-strip__note {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  flex: 1 1 200px;
  min-width: 0;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.gallery-strip__note .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-wheat-strong);
}
.detail-panel {
  min-width: 0;
  padding: 24px 26px 24px;
  border-radius: 34px;
  background: var(--color-surface);
  border: 1px solid rgba(135, 82, 45, 0.13);
  box-shadow: var(--shadow-md);
}
.detail-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.detail-title {
  margin-top: 12px;
  font-family: var(--font-display);
  font-size: clamp(30px, 3.6vw, 42px);
  font-weight: 800;
  line-height: 1.25;
  letter-spacing: 0.01em;
  color: var(--color-cocoa-ink);
  overflow-wrap: anywhere;
}
.detail-tagline {
  margin-top: 8px;
  font-size: 15.5px;
  font-weight: 700;
  line-height: 1.6;
  color: var(--color-green-deep);
  overflow-wrap: anywhere;
}
.detail-byline {
  margin-top: 4px;
  font-size: 12.5px;
  letter-spacing: 0.06em;
  color: var(--color-text-soft);
}
.product-unavailable {
  margin-top: 14px;
}
.product-unavailable__body {
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
}
.product-unavailable__body p {
  color: #6f4318;
}
.detail-price-row {
  margin-top: 16px;
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 6px 14px;
  padding: 12px 16px;
  border-radius: 20px;
  background: linear-gradient(120deg, var(--color-wheat-pale), var(--color-wheat-wash));
  border: 1px solid var(--color-line);
}
.detail-price {
  display: flex;
  align-items: baseline;
  gap: 8px;
  line-height: 1.2;
}
.detail-price__label {
  font-size: 12px;
  font-weight: 700;
  color: var(--color-text-soft);
  letter-spacing: 0.06em;
}
.detail-price strong {
  font-family: var(--font-latin);
  font-size: 34px;
  font-weight: 800;
  color: var(--color-cocoa-700);
  font-variant-numeric: tabular-nums;
}
.detail-price__breakdown {
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--color-cocoa-700);
  padding-bottom: 3px;
}
.detail-desc {
  margin-top: 16px;
  font-size: 15px;
  line-height: 1.85;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.detail-highlights {
  margin-top: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}
.detail-highlights li {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  border-radius: var(--radius-pill);
  background: var(--color-logo-bg);
  border: 1px solid var(--color-line);
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.5;
  color: var(--color-cocoa-700);
  overflow-wrap: anywhere;
}
.detail-highlights .app-icon {
  color: var(--color-green-deep);
}
.detail-block {
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px dashed var(--color-line-strong);
}
.detail-block__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 2px 10px;
  margin-bottom: 9px;
}
.detail-block__title {
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 800;
  color: var(--color-cocoa-ink);
}
.detail-block__hint {
  font-size: 11.5px;
  color: var(--color-text-soft);
}
.sku-grid {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.sku-option {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  width: 100%;
  padding: 10px 12px;
  border-radius: 14px;
  border: 1.5px solid var(--color-line-strong);
  background: var(--color-surface-strong);
  text-align: left;
  transition:
    border-color 0.16s ease,
    background-color 0.16s ease;
}
.sku-option:hover:not(:disabled) {
  border-color: var(--color-cocoa-300);
  background: var(--color-wheat-wash);
}
.sku-option.is-selected {
  border-color: var(--color-cocoa);
  background: var(--color-wheat-wash);
  box-shadow: inset 0 0 0 1px var(--color-cocoa);
}
.sku-option.is-unavailable,
.sku-option:disabled {
  opacity: 0.58;
  cursor: not-allowed;
  background: #f6eee4;
}
.sku-option__dot {
  position: relative;
  flex: none;
  width: 18px;
  height: 18px;
  margin-top: 1px;
  border-radius: 50%;
  border: 2px solid var(--color-field-border);
  background: var(--color-surface);
}
.sku-option.is-selected .sku-option__dot {
  border-color: var(--color-cocoa);
}
.sku-option.is-selected .sku-option__dot::after {
  content: '';
  position: absolute;
  inset: 3px;
  border-radius: 50%;
  background: var(--color-cocoa);
}
.sku-option__body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.sku-option__body strong {
  font-size: 14px;
  font-weight: 800;
  line-height: 1.45;
  color: var(--color-cocoa-ink);
  overflow-wrap: anywhere;
}
.sku-option__body small {
  font-size: 12px;
  line-height: 1.5;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.purchase {
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px dashed var(--color-line-strong);
}
.purchase__lead {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.purchase__lead .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-cocoa);
}
.purchase__qty {
  margin-top: 12px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
}
.purchase__qty-label {
  font-size: 14px;
  font-weight: 800;
  color: var(--color-cocoa-700);
}
.purchase__qty-hint {
  font-size: 12px;
  line-height: 1.5;
  color: var(--color-text-soft);
}
.purchase__add {
  margin-top: 14px;
  min-height: 54px;
  font-size: 16px;
}
.add-feedback {
  margin-top: 12px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
  padding: 11px 12px;
  border-radius: 16px;
  background: var(--color-success-bg);
  border: 1px solid var(--color-success-line);
  color: #47542a;
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.55;
}
.add-feedback--error {
  background: var(--color-danger-bg);
  border-color: var(--color-danger-line);
  color: var(--color-danger-deep);
}
.add-feedback p {
  flex: 1;
  min-width: 150px;
  overflow-wrap: anywhere;
}
.add-feedback .btn {
  flex: none;
}
.purchase__demo {
  margin-top: 11px;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 12px;
  line-height: 1.55;
  color: var(--color-text-soft);
}
.purchase__demo .app-icon {
  flex: none;
  margin-top: 2px;
}

.detail-info-grid {
  margin-top: 30px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
  align-items: start;
}
.info-card {
  padding: 20px 20px 18px;
  border-radius: 26px;
  min-width: 0;
}
.info-card__title {
  display: flex;
  align-items: center;
  gap: 9px;
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 800;
  line-height: 1.4;
  color: var(--color-cocoa-ink);
}
.info-card__icon {
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 50%;
  background: var(--color-wheat-pale);
  color: var(--color-cocoa);
}
.info-card__icon--green {
  background: var(--color-green-soft);
  color: var(--color-green-deep);
}
.info-card__label {
  margin-top: 14px;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: var(--color-green-deep);
}
.info-card__text {
  margin-top: 5px;
  font-size: 13.5px;
  line-height: 1.8;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.allergen-list {
  margin-top: 7px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.allergen-list .badge {
  white-space: normal;
  line-height: 1.5;
  text-align: left;
}
.info-list {
  margin: 12px 0 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.info-list > div {
  padding: 10px 12px;
  border-radius: 14px;
  background: var(--color-logo-bg);
  border: 1px solid var(--color-line);
}
.info-list dt {
  font-size: 11.5px;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: var(--color-green-deep);
}
.info-list dd {
  margin: 3px 0 0;
  font-size: 13.5px;
  line-height: 1.7;
  color: var(--color-cocoa-700);
  overflow-wrap: anywhere;
}
.info-card__foot {
  margin-top: 11px;
  font-size: 12px;
  line-height: 1.65;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.info-card__store {
  margin-top: 11px;
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 4px 6px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--color-cocoa-700);
  overflow-wrap: anywhere;
}
.info-card__store-block {
  min-width: 0;
}
.info-card__store--muted {
  color: var(--color-text-soft);
}
.info-card__store .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-cocoa);
}
.info-card__store .btn {
  min-height: 28px;
  padding: 0 6px;
  font-size: 12.5px;
}
.fulfil-list {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.fulfil-list li {
  display: flex;
  align-items: flex-start;
  gap: 9px;
}
.fulfil-list__icon {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  flex: none;
  border-radius: 50%;
  background: var(--color-logo-bg);
  border: 1px solid var(--color-line);
  color: var(--color-cocoa);
}
.fulfil-list strong {
  font-size: 13.5px;
  font-weight: 800;
  color: var(--color-cocoa-ink);
  line-height: 1.45;
}
.fulfil-list p {
  margin-top: 1px;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--color-text-soft);
  overflow-wrap: anywhere;
}
.detail-demo {
  margin-top: 18px;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 6px;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--color-text-soft);
  text-align: center;
  overflow-wrap: anywhere;
}
.detail-demo .app-icon {
  flex: none;
  margin-top: 2px;
  color: var(--color-cocoa);
}
.detail-back {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

/* skeleton */
.detail-skeleton {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.02fr);
  gap: 34px;
  align-items: start;
}
.detail-skeleton__gallery {
  width: 100%;
  aspect-ratio: 800 / 640;
  border-radius: 36px;
}
.detail-skeleton__panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 24px;
  border-radius: 34px;
  background: var(--color-surface);
  border: 1px solid rgba(135, 82, 45, 0.1);
}
.detail-skeleton__line {
  height: 18px;
  width: 94%;
}
.detail-skeleton__line--sm {
  width: 34%;
  height: 14px;
}
.detail-skeleton__line--title {
  width: 58%;
  height: 40px;
}
.detail-skeleton__line--md {
  width: 68%;
}
.detail-skeleton__price {
  height: 62px;
  width: 100%;
  border-radius: 20px;
  margin-top: 4px;
}
.detail-skeleton__btn {
  height: 54px;
  width: 100%;
  border-radius: var(--radius-pill);
  margin-top: 10px;
}

@media (max-width: 960px) {
  .detail-grid,
  .detail-skeleton {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }
  .detail-gallery {
    position: static;
  }
  .detail-info-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .detail-skeleton__gallery {
    aspect-ratio: 5 / 3.4;
  }
}

@media (max-width: 560px) {
  .product-page {
    padding-top: 10px;
  }
  .detail-panel {
    padding: 18px 15px 18px;
    border-radius: 26px;
  }
  .gallery-main {
    border-radius: 26px;
  }
  .gallery-main__badge {
    left: 10px;
    top: 10px;
  }
  .gallery-main__category {
    right: 10px;
    top: 10px;
  }
  .detail-price strong {
    font-size: 30px;
  }
  .purchase__add {
    font-size: 15px;
    padding-left: 12px;
    padding-right: 12px;
  }
  .info-card {
    padding: 16px 14px;
    border-radius: 22px;
  }
}
</style>
