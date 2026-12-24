import { CATEGORY_OPTIONS, CHANNELS } from '@/config/commerce'
import type { CategoryFilter, Channel, Product } from '@/types'
import { ServiceError } from './errors'
import { httpRequest } from './http'

/**
 * 商品目录服务：直接读取 FastAPI 公共接口，不在前端缓存或回退 mock。
 * 列表与详情字段严格以后端返回为准。
 */
export const catalogService = {
  /** 按销售通道与分类筛选商品；后端只返回当前通道上架且可售的商品 */
  async listProducts(channel: Channel, category: CategoryFilter = 'all'): Promise<Product[]> {
    if (!CHANNELS[channel]) {
      throw new ServiceError('VALIDATION_ERROR', '未知的销售通道')
    }
    const safeCategory: CategoryFilter = CATEGORY_OPTIONS.some((option) => option.value === category)
      ? category
      : 'all'
    const products = await httpRequest<Product[]>('/products', {
      query: { channel, category: safeCategory },
    })
    if (!Array.isArray(products)) {
      throw new ServiceError('UNKNOWN', '商品列表数据格式异常，请稍后再试')
    }
    return products
  },

  /** 按 slug 获取商品详情；404 由统一 http 层抛出 ServiceError('NOT_FOUND') */
  async getProduct(slug: string): Promise<Product> {
    const decoded = (() => {
      try {
        return decodeURIComponent(slug)
      } catch {
        return slug
      }
    })()
    return httpRequest<Product>(`/products/${encodeURIComponent(decoded)}`)
  },
}
