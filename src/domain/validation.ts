import { LIMITS } from '@/config/commerce'
import type { AddressInput, ContactInput, DeliveryRegion, FieldErrors } from '@/types'

export function validateContactName(value: string | undefined): string | null {
  const name = (value ?? '').trim()
  if (!name) return '请填写联系人姓名'
  if (name.length > LIMITS.nameMaxLength) return `姓名最多 ${LIMITS.nameMaxLength} 个字`
  return null
}

export function validatePhone(value: string | undefined): string | null {
  const phone = (value ?? '').trim()
  if (!phone) return '请填写手机号'
  if (!LIMITS.phonePattern.test(phone)) return '请输入正确的 11 位手机号'
  return null
}

export function validateLocalDetail(value: string | undefined): string | null {
  const detail = (value ?? '').trim()
  if (!detail) return '请填写配送详细地址'
  if (detail.length < LIMITS.localDetailMin) return `详细地址至少 ${LIMITS.localDetailMin} 个字，请写清楼栋或门牌`
  if (detail.length > LIMITS.localDetailMax) return `详细地址最多 ${LIMITS.localDetailMax} 个字`
  return null
}

/** 纯函数：按 /checkout/options 返回的当前可用片区校验，不保留任何静态片区列表 */
export function validateRegion(
  regionId: string | undefined,
  regions: DeliveryRegion[],
): string | null {
  if (!regions.length) return '当前暂无可配送片区'
  if (!regionId) return '请选择配送片区'
  if (!regions.some((region) => region.id === regionId)) {
    return '所选配送片区已停用或无效，请重新选择'
  }
  return null
}

/** 纯函数：按 /checkout/options 返回的当前启用省份校验 */
export function validateProvince(province: string | undefined, provinces: string[]): string | null {
  if (!provinces.length) return '当前暂无可寄送省份'
  const value = (province ?? '').trim()
  if (!value) return '请选择省份'
  if (!provinces.includes(value)) return '所选省份当前暂不支持寄送，请重新选择'
  return null
}

export interface ExpressAddressInput {
  province?: string
  city?: string
  district?: string
  expressDetail?: string
}

export function validateExpressAddress(address: ExpressAddressInput): FieldErrors {
  const errors: FieldErrors = {}
  if (!(address.province ?? '').trim()) errors.province = '请选择省份'
  const city = (address.city ?? '').trim()
  if (!city) errors.city = '请填写城市'
  else if (city.length > LIMITS.cityMax) errors.city = `城市最多 ${LIMITS.cityMax} 个字`
  const district = (address.district ?? '').trim()
  if (!district) errors.district = '请填写区 / 县'
  else if (district.length > LIMITS.districtMax) errors.district = `区 / 县最多 ${LIMITS.districtMax} 个字`
  const detail = (address.expressDetail ?? '').trim()
  if (!detail) errors.expressDetail = '请填写详细地址'
  else if (detail.length < LIMITS.expressDetailMin) errors.expressDetail = `详细地址至少 ${LIMITS.expressDetailMin} 个字`
  else if (detail.length > LIMITS.expressDetailMax) errors.expressDetail = `详细地址最多 ${LIMITS.expressDetailMax} 个字`
  return errors
}

export interface ContactFieldInput {
  contactName?: string
  contactPhone?: string
}

export function validateContactFields(values: ContactFieldInput): FieldErrors {
  const errors: FieldErrors = {}
  const nameError = validateContactName(values.contactName)
  if (nameError) errors.contactName = nameError
  const phoneError = validatePhone(values.contactPhone)
  if (phoneError) errors.contactPhone = phoneError
  return errors
}

export function normalizeContact(contact: ContactInput | undefined): ContactInput {
  return {
    name: (contact?.name ?? '').trim(),
    phone: (contact?.phone ?? '').trim(),
  }
}

export function normalizeAddress(address: AddressInput | undefined): AddressInput {
  return {
    regionId: address?.regionId?.trim(),
    province: address?.province?.trim(),
    city: address?.city?.trim(),
    district: address?.district?.trim(),
    detail: address?.detail?.trim(),
  }
}
