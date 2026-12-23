import logoPrimary from '@/assets/brand/logo-primary.png'
import logoMark from '@/assets/brand/logo-mark.png'
import logoSquare from '@/assets/brand/logo-square.png'
import appIcon from '@/assets/brand/app-icon.png'
import berryCake from '@/assets/products/berry-cake.svg'
import chocolateCake from '@/assets/products/chocolate-cake.svg'
import lemonDessert from '@/assets/products/lemon-dessert.svg'
import bananaLoaf from '@/assets/products/banana-loaf.svg'
import ingredientsIllustration from '@/assets/illustrations/ingredients.svg'
import type { ProductImageKey } from '@/types'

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
 * 商品插画占位映射：未来替换真实商品摄影图时，只需改动此处或对应 mock 的 imageKey。
 */
export const PRODUCT_IMAGES: Record<ProductImageKey, string> = {
  berry: berryCake,
  chocolate: chocolateCake,
  lemon: lemonDessert,
  loaf: bananaLoaf,
}

export const ILLUSTRATIONS = {
  ingredients: ingredientsIllustration,
} as const

export function getProductImage(key: ProductImageKey): string {
  return PRODUCT_IMAGES[key] ?? berryCake
}
