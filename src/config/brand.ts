/**
 * 品牌固定文案：全站唯一来源。
 * 品牌名、slogan、英文辅助文字不可随意改动；中间间隔号「·」为固定字符。
 */
export const BRAND = {
  name: '素屿·暖焙',
  slogan: '植物之味·温暖如岛',
  english: 'Vegan Bakery',
  eyebrow: '植物基手作烘焙',
  demoNotice: '演示环境 · 商品、价格、配送与时段以服务端返回为准',
  demoShort: '演示环境',
  city: '西安',
  wechatNote: '线上咨询渠道待正式开放（演示）',
} as const

export const ANNOUNCEMENT = {
  tag: '新季手作',
  text: '西安鲜作预约自取 · 同城配送｜全国常温好物寄送',
  note: '演示环境 · 商品、价格、配送与时段以服务端返回为准',
} as const

export interface BrandValue {
  id: 'vegan' | 'taste' | 'warm' | 'eco'
  icon: 'leaf' | 'cupcake' | 'heart' | 'sprout'
  title: string
  subtitle: string
  description: string
}

/** 来自品牌元素板的四项价值，顺序与名称保持固定 */
export const BRAND_VALUES: BrandValue[] = [
  {
    id: 'vegan',
    icon: 'leaf',
    title: '纯素手作',
    subtitle: 'Plant-based',
    description: '不含蛋、奶与五辛，用豆浆、坚果与当季果实认真手作。',
  },
  {
    id: 'taste',
    icon: 'cupcake',
    title: '健康美味',
    subtitle: 'Thoughtful taste',
    description: '认真搭配每一种植物原料，让轻盈与满足同时发生。',
  },
  {
    id: 'warm',
    icon: 'heart',
    title: '温暖治愈',
    subtitle: 'Baked with warmth',
    description: '像一座暖暖的小岛，把不急不缓的心意烤进每一口。',
  },
  {
    id: 'eco',
    icon: 'sprout',
    title: '绿色环保',
    subtitle: 'Gentle on earth',
    description: '多植物、少负担，优先选用简约纸盒与可循环包材。',
  },
]

export const STORY = {
  eyebrow: '关于素屿·暖焙',
  title: '把一座暖暖的小岛，烤进日常里。',
  titleLines: ['把一座暖暖的小岛，', '烤进日常里。'],
  paragraphs: [
    '素屿·暖焙相信，纯素烘焙不必是妥协，而是一种更温柔的选择。我们把太阳、麦田、小屋和慢慢发芽的植物画进商标里，也把这份自然与手作的节奏放进厨房。',
    '没有蛋与奶，我们用豆浆、椰浆、坚果与当季果实，一点点试出松软、绵密和香气。每一款鲜作都按预约小批量制作，不追赶，只把心意烤透。',
  ],
  quote: '植物之味·温暖如岛',
  notes: [
    { label: '品牌名', value: '素屿·暖焙' },
    { label: '品牌主张', value: '植物之味·温暖如岛' },
    { label: '英文辅助', value: 'Vegan Bakery' },
  ],
} as const
