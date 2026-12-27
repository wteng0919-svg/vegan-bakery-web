import logoPrimary from '@/assets/brand/logo-primary.png'
import logoMark from '@/assets/brand/logo-mark.png'
import logoSquare from '@/assets/brand/logo-square.png'
import appIcon from '@/assets/brand/app-icon.png'
import berryCake from '@/assets/products/berry-cake.svg'
import chocolateCake from '@/assets/products/chocolate-cake.svg'
import lemonDessert from '@/assets/products/lemon-dessert.svg'
import bananaLoaf from '@/assets/products/banana-loaf.svg'
import neutralPlaceholder from '@/assets/products/neutral-placeholder.svg'
import ingredientsIllustration from '@/assets/illustrations/ingredients.svg'
import type { LegacyProductImageKey, Product, ProductImage, ProductSku } from '@/types'

/**
 * 原始商标只通过裁切 / 等比导出使用，不重画、不染色、不拉伸。
 * 页面中所有商标图片均从此处取用。
 */
export const BRAND_ASSETS = {
  /** 完整主标志：首页品牌展示 */
  logoPrimary,
  /** 独立主图形：页头、页脚与装饰组合 */
  logoMark,
  /** 方形品牌图标：品牌入口 */
  logoSquare,
  /** 原图左下角应用图标 */
  appIcon,
} as const

/**
 * 旧四款商品的本地手作插画映射（仅用于旧商品 imageKey 回退）。
 * 新商品图片来自后端 /media/... 真实 URL，不再映射到这些插画。
 */
export const PRODUCT_IMAGES: Record<LegacyProductImageKey, string> = {
  berry: berryCake,
  chocolate: chocolateCake,
  lemon: lemonDessert,
  loaf: bananaLoaf,
}

/** 中性品牌占位图：未知 imageKey 或图片加载失败时使用，绝不冒充其它蛋糕 */
export const PLACEHOLDER_PRODUCT_IMAGE = neutralPlaceholder

export const ILLUSTRATIONS = {
  ingredients: ingredientsIllustration,
} as const

export function isLegacyProductImageKey(key: unknown): key is LegacyProductImageKey {
  return typeof key === 'string' && Object.prototype.hasOwnProperty.call(PRODUCT_IMAGES, key)
}

/**
 * 校验并规范化图片 URL：
 * - 后端返回相对路径 /media/products/...（保留相对路径，不拼接主机名）
 * - 也接受 http(s) 绝对地址
 * - 空字符串、协议相对地址（//...）或其它值视为无效
 */
export function normalizeImageUrl(url: unknown): string | null {
  if (typeof url !== 'string') return null
  const trimmed = url.trim()
  if (!trimmed) return null
  if (trimmed.startsWith('//')) return null
  if (trimmed.startsWith('/')) return trimmed
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return null
}

export type ResolvedImageKind = 'real' | 'legacy' | 'placeholder'

export interface ResolvedImageSource {
  url: string
  kind: ResolvedImageKind
}

/**
 * 统一图片优先顺序：
 * 1. 有效真实 imageUrl
 * 2. 仅已知旧 imageKey 回退本地 SVG 插画
 * 3. 中性占位图（未知 key 不再回退成莓果蛋糕）
 */
export function resolveImageSource(source: {
  imageUrl?: string | null
  imageKey?: string | null
}): ResolvedImageSource {
  const realUrl = normalizeImageUrl(source.imageUrl)
  if (realUrl) return { url: realUrl, kind: 'real' }
  if (isLegacyProductImageKey(source.imageKey)) {
    return { url: PRODUCT_IMAGES[source.imageKey], kind: 'legacy' }
  }
  return { url: PLACEHOLDER_PRODUCT_IMAGE, kind: 'placeholder' }
}

export function resolveImageUrl(source: {
  imageUrl?: string | null
  imageKey?: string | null
}): string {
  return resolveImageSource(source).url
}

/** 仅旧四款插画映射；未知 key 返回 null，不进行任何冒充映射 */
export function getLegacyProductImage(key: unknown): string | null {
  return isLegacyProductImageKey(key) ? PRODUCT_IMAGES[key] : null
}

/** 后端商品展示图片：过滤无效 URL，按 sortOrder / id 排序（保留接口顺序作为次序） */
export function getProductGalleryImages(product: Product | null | undefined): ProductImage[] {
  if (!product || !Array.isArray(product.images)) return []
  const normalized = product.images
    .map((image, index) => ({ image, index }))
    .filter(({ image }) => !!image && !!normalizeImageUrl(image.url))
  normalized.sort((a, b) => {
    const orderA = typeof a.image.sortOrder === 'number' ? a.image.sortOrder : Number.MAX_SAFE_INTEGER
    const orderB = typeof b.image.sortOrder === 'number' ? b.image.sortOrder : Number.MAX_SAFE_INTEGER
    if (orderA !== orderB) return orderA - orderB
    return a.index - b.index
  })
  return normalized.map(({ image }) => ({ ...image, url: normalizeImageUrl(image.url) as string }))
}

export interface ProductImageSource {
  imageUrl: string | null
  imageKey: string | null
  alt: string
}

/**
 * 商品/详情/购物袋统一取图顺序：
 * product.images 主图 → product.imageUrl → SKU.imageUrl → 旧 imageKey 插画 → 中性占位
 */
export function resolveProductImageSource(
  product: Product,
  sku?: ProductSku | null,
): ProductImageSource {
  const gallery = getProductGalleryImages(product)
  const primary = gallery.find((image) => image.isPrimary) ?? gallery[0]
  if (primary) {
    return {
      imageUrl: primary.url,
      imageKey: null,
      alt: (primary.altText ?? '').trim() || product.name,
    }
  }

  const productUrl = normalizeImageUrl(product.imageUrl)
  if (productUrl) {
    return { imageUrl: productUrl, imageKey: null, alt: product.name }
  }

  const skuUrl = normalizeImageUrl(sku?.imageUrl)
  if (skuUrl) {
    return {
      imageUrl: skuUrl,
      imageKey: null,
      alt: sku ? `${product.name} ${sku.specLabel}`.trim() : product.name,
    }
  }

  if (isLegacyProductImageKey(sku?.imageKey)) {
    return { imageUrl: null, imageKey: sku?.imageKey ?? null, alt: product.name }
  }
  if (isLegacyProductImageKey(product.imageKey)) {
    return { imageUrl: null, imageKey: product.imageKey, alt: product.name }
  }

  return { imageUrl: null, imageKey: null, alt: product.name }
}

/** 加入购物袋时保存的真实主图 URL 快照（没有真实图片时为 null，由旧 imageKey 回退） */
export function pickCartImageUrl(product: Product, sku: ProductSku): string | null {
  return resolveProductImageSource(product, sku).imageUrl
}
