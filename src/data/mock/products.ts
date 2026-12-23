import type { CustomizationOption, Product, ProductSku } from '@/types'

/* ------------------------------------------------------------------ */
/* 仅由 service 层读取的演示商品数据。                                   */
/* 是否可卖、可寄只看这里的 channels / fulfillments 配置。               */
/* 所有商品、价格、配料、过敏原、保质期与产能均为演示示例信息。           */
/* ------------------------------------------------------------------ */

function textOption(
  id: string,
  label: string,
  group: CustomizationOption['group'],
  maxLength: number,
  placeholder: string,
  helpText: string,
): CustomizationOption {
  return {
    id,
    type: 'text',
    label,
    group,
    maxLength,
    placeholder,
    helpText,
    defaultValue: '',
    required: false,
  }
}

function noteOption(placeholder: string): CustomizationOption {
  return {
    id: 'note',
    type: 'text',
    label: '订单备注',
    group: 'note',
    maxLength: 60,
    placeholder,
    helpText: '给烘焙师的小纸条（选填，最多 60 字）',
    defaultValue: '',
    required: false,
  }
}

function choiceOption(
  id: string,
  label: string,
  group: CustomizationOption['group'],
  defaultValue: string,
  choices: NonNullable<CustomizationOption['choices']>,
  helpText?: string,
): CustomizationOption {
  return {
    id,
    type: 'choice',
    label,
    group,
    helpText,
    defaultValue,
    choices,
  }
}

const DEMO_NOTE = '演示商品 · 价格、配料、过敏原、储存与保质期均为示例信息'

const berrySku: ProductSku = {
  id: 'berry-6in',
  code: 'SY-BERRY-6',
  specLabel: '6 英寸 · 约 4–6 人分享',
  priceCents: 23800,
  imageKey: 'berry',
  fulfillments: ['pickup', 'local_delivery'],
  maxPerOrder: 2,
  customizations: [
    textOption(
      'plaque',
      '生日牌文字',
      'cake',
      12,
      '例如：小满 生日快乐',
      '最多 12 个字；不填则不放生日牌',
    ),
    choiceOption('candles', '蜡烛搭配', 'cake', 'classic', [
      { value: 'classic', label: '原色细蜡烛 · 6 支', priceDeltaCents: 0 },
      { value: 'star', label: '星星蜡烛 · 6 支', priceDeltaCents: 300, hint: '价差 +¥3' },
      { value: 'none', label: '不需要蜡烛', priceDeltaCents: 0 },
    ]),
    textOption('card', '贺卡留言', 'gift', 40, '想对寿星说的话（选填）', '手写在小卡片上，最多 40 个字'),
    noteOption('例如：少甜、写字要求等（选填）'),
  ],
}

const forestSku: ProductSku = {
  id: 'forest-6in',
  code: 'SY-FOREST-6',
  specLabel: '6 英寸 · 约 4–6 人分享',
  priceCents: 25800,
  imageKey: 'chocolate',
  fulfillments: ['pickup', 'local_delivery'],
  maxPerOrder: 2,
  customizations: [
    textOption(
      'plaque',
      '生日牌文字',
      'cake',
      12,
      '例如：小满 生日快乐',
      '最多 12 个字；不填则不放生日牌',
    ),
    choiceOption('candles', '蜡烛搭配', 'cake', 'classic', [
      { value: 'classic', label: '可可色细蜡烛 · 6 支', priceDeltaCents: 0 },
      { value: 'star', label: '金色星星蜡烛 · 6 支', priceDeltaCents: 400, hint: '价差 +¥4' },
      { value: 'none', label: '不需要蜡烛', priceDeltaCents: 0 },
    ]),
    textOption('card', '贺卡留言', 'gift', 40, '想对寿星说的话（选填）', '手写在小卡片上，最多 40 个字'),
    noteOption('例如：少甜、写字要求等（选填）'),
  ],
}

const lemonSku: ProductSku = {
  id: 'lemon-cup',
  code: 'SY-LEMON-1',
  specLabel: '单人份 · 约 180g',
  priceCents: 3200,
  imageKey: 'lemon',
  fulfillments: ['pickup', 'local_delivery'],
  maxPerOrder: 6,
  customizations: [
    choiceOption('packaging', '包装方式', 'gift', 'simple', [
      { value: 'simple', label: '简约纸盒', priceDeltaCents: 0 },
      { value: 'gift', label: '手作礼盒 + 麻绳', priceDeltaCents: 200, hint: '价差 +¥2' },
    ]),
    textOption('card', '贺卡留言', 'gift', 40, '写一句想说的话（选填）', '随盒手写小卡片，最多 40 个字'),
    noteOption('例如：需要几把叉子、取货时间等（选填）'),
  ],
}

const loafSku: ProductSku = {
  id: 'loaf-whole',
  code: 'SY-LOAF-350',
  specLabel: '整条 · 约 350g（可切 8 片）',
  priceCents: 5800,
  imageKey: 'loaf',
  fulfillments: ['express'],
  maxPerOrder: 5,
  customizations: [
    choiceOption('slices', '切片服务', 'service', 'whole', [
      { value: 'whole', label: '整条不切', priceDeltaCents: 0 },
      { value: 'sliced', label: '切片 8 片 · 独立油纸', priceDeltaCents: 0 },
    ]),
    choiceOption('packaging', '包装方式', 'gift', 'standard', [
      { value: 'standard', label: '常温寄送纸盒', priceDeltaCents: 0 },
      { value: 'gift', label: '礼赠纸盒 + 手作吊牌', priceDeltaCents: 300, hint: '价差 +¥3' },
    ]),
    textOption('card', '贺卡留言', 'gift', 50, '写一句随箱问候（选填）', '手写小卡片随箱寄出，最多 50 个字'),
    noteOption('例如：寄送备注（选填）'),
  ],
}

export const MOCK_PRODUCTS: Product[] = [
  {
    id: 'p-berry',
    slug: 'berry-good-times',
    name: '莓好时光',
    category: 'cake',
    tagline: '当季莓果 × 香草蛋糕胚 × 轻盈植物奶油',
    description:
      '松软的香草蛋糕胚夹入当季莓果与慢慢熬煮的莓果酱，外层抹上轻盈的椰子油基植物奶油，酸甜平衡，是适合生日与相聚的温柔主角。',
    story:
      '我们把莓果熬到刚刚浓稠，保留一点果粒的嚼劲；植物奶油打发得轻一些，让每一口都不厚重。',
    ingredients: [
      '低筋小麦粉',
      '有机豆浆',
      '非转基因菜籽油',
      '蔗糖',
      '香草荚',
      '当季混合莓果（草莓、蓝莓、树莓）',
      '椰子油基植物奶油',
      '鲜榨柠檬汁',
      '海盐',
    ],
    allergens: ['小麦（麸质）', '大豆', '同一厨房可能接触坚果与芝麻（演示提示）'],
    storage: '0–4℃ 冷藏保存，避免反复回温',
    shelfLife: '冷藏建议 2 日内享用（演示信息）',
    leadTimeDays: 2,
    badge: '人气生日款',
    channels: ['local'],
    imageKey: 'berry',
    highlights: ['当季莓果与自制果酱', '椰子油基植物奶油', '6 英寸 · 4–6 人分享'],
    demoNote: DEMO_NOTE,
    skus: [berrySku],
  },
  {
    id: 'p-forest',
    slug: 'forest-cocoa',
    name: '森林可可',
    category: 'cake',
    tagline: '浓郁可可 × 烘烤榛子 × 丝滑甘纳许',
    description:
      '可可蛋糕胚刷上可可糖浆，叠入丝滑的植物基甘纳许与烘烤榛子碎，入口先是可可的微苦，再慢慢回甜，是给可可爱好者的认真款待。',
    story:
      '可可的香气需要一点耐心。我们让蛋糕胚充分吸收可可糖浆，再撒上现烤榛子碎，让绵密里多一层脆香。',
    ingredients: [
      '低筋小麦粉',
      '有机豆浆',
      '可可粉',
      '70% 黑巧克力（演示用植物基）',
      '椰子油基植物奶油',
      '蔗糖',
      '榛子碎',
      '亚麻籽粉',
      '泡打粉',
      '海盐',
    ],
    allergens: ['小麦（麸质）', '大豆', '榛子（坚果）'],
    storage: '0–4℃ 冷藏保存，避免反复回温',
    shelfLife: '冷藏建议 2 日内享用（演示信息）',
    leadTimeDays: 2,
    badge: '浓郁可可',
    channels: ['local'],
    imageKey: 'chocolate',
    highlights: ['双重可可层次', '现烤榛子碎', '6 英寸 · 4–6 人分享'],
    demoNote: DEMO_NOTE,
    skus: [forestSku],
  },
  {
    id: 'p-lemon',
    slug: 'lemon-cloud',
    name: '柠檬云朵',
    category: 'dessert',
    tagline: '鲜榨柠檬 × 燕麦奶慕斯 × 杏仁酥底',
    description:
      '鲜榨柠檬凝乳铺在杏仁酥底上，再盖一层像云朵一样的燕麦奶慕斯，顶上轻轻炙烤出焦糖色，清爽酸甜，适合一个人的下午茶。',
    story:
      '像一小朵落在盘子里的云。柠檬的酸被植物奶慕斯轻轻托住，吃完嘴里是干净的柑橘香。',
    ingredients: [
      '燕麦奶',
      '椰子油基植物奶油',
      '鲜榨柠檬汁',
      '柠檬皮屑',
      '杏仁粉',
      '低筋小麦粉',
      '蔗糖',
      '海盐',
      '寒天（植物凝固剂）',
    ],
    allergens: ['杏仁（坚果）', '燕麦（可能含麸质）', '小麦（麸质）'],
    storage: '0–4℃ 冷藏保存',
    shelfLife: '冷藏建议 24 小时内享用（演示信息）',
    leadTimeDays: 1,
    badge: '清新酸甜',
    channels: ['local'],
    imageKey: 'lemon',
    highlights: ['鲜榨柠檬凝乳', '燕麦奶云朵慕斯', '单人份 · 约 180g'],
    demoNote: DEMO_NOTE,
    skus: [lemonSku],
  },
  {
    id: 'p-loaf',
    slug: 'cocoa-banana-loaf',
    name: '可可香蕉磅蛋糕',
    category: 'bakery',
    tagline: '熟成香蕉 × 可可 × 初榨椰子油，常温好滋味',
    description:
      '等香蕉熟到表皮带一点斑点，再与可可粉、初榨椰子油和燕麦奶慢慢拌匀。口感湿润绵密，不依赖冷藏运输，适合寄给远方的朋友或留作早餐与下午茶。',
    story:
      '这是为“远一点也想吃到素屿·暖焙”准备的常温款。目前处于待真实寄样确认阶段，正式上架前会根据实际测试更新储存与保质期说明。',
    ingredients: [
      '熟成香蕉',
      '低筋小麦粉',
      '可可粉',
      '初榨椰子油',
      '燕麦奶',
      '蔗糖',
      '亚麻籽粉',
      '泡打粉',
      '海盐',
      '70% 黑巧克力滴',
    ],
    allergens: ['小麦（麸质）', '燕麦（可能含麸质）', '处理设备可能接触坚果与芝麻（演示）'],
    storage: '阴凉干燥处密封保存，避免阳光直射（演示）',
    shelfLife: '待寄样确认；演示信息为常温密封约 5 日，非正式保质承诺',
    leadTimeDays: 2,
    badge: '待真实寄样确认',
    channels: ['express'],
    imageKey: 'loaf',
    highlights: ['熟成香蕉与可可', '适合常温运输', '整条约 350g · 可切片分享'],
    demoNote: '演示商品 · 待真实寄样确认，仅作常温寄送流程演示；价格、保质期与寄送规则均为示例信息',
    skus: [loafSku],
  },
]

/* ------------------------- 仅 service 层使用的小工具 ------------------------- */

export interface SkuLookup {
  product: Product
  sku: ProductSku
}

export function findProductBySlugInMock(slug: string): Product | undefined {
  return MOCK_PRODUCTS.find((product) => product.slug === slug)
}

export function findSkuByIdInMock(skuId: string): SkuLookup | undefined {
  for (const product of MOCK_PRODUCTS) {
    const sku = product.skus.find((item) => item.id === skuId)
    if (sku) return { product, sku }
  }
  return undefined
}

export function getDefaultSku(product: Product, channel?: Product['channels'][number]): ProductSku {
  if (channel) {
    const match = product.skus.find((sku) =>
      sku.fulfillments.some((fulfillment) => (channel === 'local' ? fulfillment !== 'express' : fulfillment === 'express')),
    )
    if (match) return match
  }
  return product.skus[0]
}
