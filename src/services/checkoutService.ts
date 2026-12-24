import type { CheckoutDraft, Quote } from '@/types'
import { ServiceError } from './errors'
import { httpRequest } from './http'

/**
 * 结算报价服务：把当前草稿交给后端 /checkout/quote。
 * 价格、优惠、运费、资格与总额全部以后端返回的 Quote 为准。
 */
export const checkoutService = {
  async quote(draft: CheckoutDraft): Promise<Quote> {
    if (!draft || !draft.channel || !draft.fulfillment) {
      throw new ServiceError('VALIDATION_ERROR', '结算信息不完整，请刷新后重试')
    }
    return httpRequest<Quote>('/checkout/quote', {
      method: 'POST',
      body: draft,
    })
  },
}
