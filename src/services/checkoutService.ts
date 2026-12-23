import type { CheckoutDraft, Quote } from '@/types'
import { ServiceError } from './errors'
import { buildQuote } from './quoteEngine'
import { DELAYS, wait } from './simulate'

/**
 * 结算报价服务：页面只把当前草稿交给 quote，由这里统一重新计价与校验资格。
 * 模拟后端行为：不信任前端传入的价格，只读取 skuId / 数量 / 定制内容。
 */
export const checkoutService = {
  async quote(draft: CheckoutDraft): Promise<Quote> {
    await wait(DELAYS.quote)
    if (!draft || !draft.channel || !draft.fulfillment) {
      throw new ServiceError('VALIDATION_ERROR', '结算信息不完整，请刷新后重试')
    }
    return buildQuote(draft, new Date())
  },
}
