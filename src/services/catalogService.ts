import { CHANNELS } from '@/config/commerce'
import type { CategoryFilter, CategoryOption, Channel, Product } from '@/types'
import { ServiceError } from './errors'
import { httpRequest } from './http'

/**
 * 商品目录服务：直接读取 FastAPI 公共接口，不在前端缓存或回退 mock。
 * 列表、分类与详情字段严格以后端返回为准。
 */
export const catalogService = {
  /** 后端当前启用的动态分类列表（按 sortOrder/id 排序，停用分类不返回） */
  async listCategories(): Promise<CategoryOption[]> {
    const payload = await httpRequest<unknown>('/categories')
    if (!Array.isArray(payload)) {
      throw new ServiceError('UNKNOWN', '分类数据格式异常，请稍后再试')
    }
    return payload
      .filter(
        (item): item is Record<string, unknown> =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as Record<string, unknown>).value === 'string' &&
          typeof (item as Record<string, unknown>).label === 'string',
      )
      .map((item) => ({
        value: String(item.value),
        label: String(item.label),
        description: typeof item.description === 'string' ? item.description : '',
      }))
      .filter((option) => option.value !== 'all' && option.value.trim() !== '')
  },

  /**
   * 按销售通道与分类筛选商品；后端只返回当前通道上架且可售的商品。
   * 只校验 channel，分类 ID 原样传给后端（支持后台动态分类）。
   */
  async listProducts(channel: Channel, category: CategoryFilter = 'all'): Promise<Product[]> {
    if (!CHANNELS[channel]) {
      throw new ServiceError('VALIDATION_ERROR', '未知的销售通道')
    }
    const categoryParam = typeof category === 'string' && category.trim() ? category.trim() : 'all'
    const products = await httpRequest<Product[]>('/products', {
      query: { channel, category: categoryParam },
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
