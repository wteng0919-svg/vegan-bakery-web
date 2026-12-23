import { CATEGORY_OPTIONS, CHANNELS } from '@/config/commerce'
import { MOCK_PRODUCTS, findProductBySlugInMock } from '@/data/mock/products'
import { fulfillmentBelongsToChannel } from '@/domain/sku'
import type { CategoryFilter, Channel, Product } from '@/types'
import { ServiceError } from './errors'
import { DELAYS, wait } from './simulate'

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

/**
 * 商品目录服务（目前使用本地 mock，未来替换为 FastAPI 接口即可）。
 * 列表与详情返回的都是副本，避免调用方意外修改 mock 配置。
 */
export const catalogService = {
  /** 按销售通道与分类筛选商品；只返回当前通道可售的商品 */
  async listProducts(channel: Channel, category: CategoryFilter = 'all'): Promise<Product[]> {
    await wait(DELAYS.list)
    if (!CHANNELS[channel]) {
      throw new ServiceError('VALIDATION_ERROR', '未知的销售通道')
    }
    const safeCategory: CategoryFilter = CATEGORY_OPTIONS.some((option) => option.value === category)
      ? category
      : 'all'

    const products = MOCK_PRODUCTS.filter(
      (product) =>
        product.channels.includes(channel) &&
        product.skus.some((sku) =>
          sku.fulfillments.some((fulfillment) => fulfillmentBelongsToChannel(fulfillment, channel)),
        ),
    ).filter((product) => safeCategory === 'all' || product.category === safeCategory)

    return products.map((product) => clone(product))
  },

  /** 按 slug 获取商品详情（与销售通道无关，是否可在当前通道购买由页面结合 channel 判断） */
  async getProduct(slug: string): Promise<Product> {
    await wait(DELAYS.detail)
    const decoded = (() => {
      try {
        return decodeURIComponent(slug)
      } catch {
        return slug
      }
    })()
    const product = findProductBySlugInMock(decoded)
    if (!product) {
      throw new ServiceError('NOT_FOUND', '没有找到这款烘焙，它可能已经下架或链接有误', {
        field: 'slug',
      })
    }
    return clone(product)
  },
}
