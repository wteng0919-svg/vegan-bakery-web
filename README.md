# 素屿·暖焙 · 顾客端前端演示

> 植物之味·温暖如岛 · Vegan Bakery  
> **前端演示 · 商品、价格、配送与产能为示例信息**

本仓库是「素屿·暖焙」顾客端 H5 前端演示，使用 Vue 3 + Vite + TypeScript + Vue Router + Pinia 独立运行，不依赖后端、管理后台、真实微信支付、地图 SDK 或物流接口。

---

## 一、启动与验证

环境：Node.js 20+（本项目在 Node 26 / npm 11 下验证），npm。

```bash
cd vegan-bakery-web
npm install
npm run dev        # 本地开发：http://127.0.0.1:5173
npm run typecheck  # vue-tsc --noEmit
npm run build      # 类型检查 + 生产构建到 dist/
npm run preview    # 预览生产构建
```

其他脚本：

```bash
npm run export:brand   # 由原始展示板重新导出网页品牌资产（需要 Python 3 + Pillow）
```

### 建议验收路径

1. **首页** `/#products`：切换「西安鲜作 / 全国寄送」；西安通道 3 款鲜作，全国通道只有可可香蕉磅蛋糕；切到「鲜作蛋糕」可看到全国通道的空状态。刷新、切换后购物袋件数互不影响。
2. **商品详情** `/products/berry-good-times`：填写生日牌/贺卡（实时剩余字数）、选择星星蜡烛（价差 +¥3 即时计入）、调整数量、加入购物袋；在全国通道直接打开该链接会提示仅西安通道上架。
3. **购物袋抽屉**：头部购物袋按钮或商品详情反馈按钮打开；支持增减、删除、清空；支持遮罩、Esc 关闭与焦点循环。空袋不能结算。
4. **结算页** `/checkout`：
   - 到店自取：演示门店信息、未来七天可取时段（过期 / 预订期未到 / 周一店休 / 已约满不可选）。
   - 西安同城配送：切换演示片区会改变配送费与时隙容量，并重置已选时段。
   - 全国寄送：省市区与详细地址、模拟运费、预计发货日（非到达日、不承诺固定到达日）。
   - 手机号/地址/时段/协议错误就地提示；刷新或返回上一页后有效草稿保留；提交时阻断重复点击并再次校验。
5. **订单** `/orders`：预置 4 笔「演示预置」订单（制作中、配送中、已完成、已取消/已退款）。新订单在详情页可「演示支付」（只改变支付字段）或「取消订单」（待支付订单可取消），刷新后状态保留。
6. **重置演示数据**：页脚、我的订单页、移动端菜单均可打开确认弹窗；清空购物袋/草稿/通道/全部订单并恢复 4 笔预置订单。
7. **404**：任意未知路由，或无效商品 slug、无效订单号，均有品牌化提示并可返回首页。

> 浏览器验收已在 Chrome（Playwright 驱动）下完成：桌面 1440px 与手机 390px 的核心流程、键盘焦点、重复提交幂等、控制台无错误/警告、无横向溢出。仓库不包含测试脚本。

---

## 二、品牌资产

### 原始参考（只读保留，未改动）

- `brand-originals/素屿暖焙品牌视觉展示板.png`（1254×1254 原始展示板）
- `brand-originals/品牌元素.png`（色板与四项价值原始参考）

两份文件与上一级目录原文件逐字节一致；导出脚本只读取它们，不会覆盖。

### 页面实际使用的导出资产

`scripts/export-brand-assets.py` 仅做裁切、等比缩放与同底色留白，**不重画、不描摹、不去背景、不拉伸、不旋转、不染色**。

| 文件 | 尺寸 | 来源与用途 |
| --- | --- | --- |
| `src/assets/brand/logo-primary.png` | 928×674 | 展示板顶部完整主标志（主图形 + 字标 + 英文 + slogan），用于首页 Hero 品牌展示 |
| `src/assets/brand/logo-mark.png` | 626×353 | 独立主图形（太阳、麦田山丘、小屋、发芽植物、飞鸟），用于桌面/手机页头、页脚、移动菜单组合标志；也是 favicon 的来源 |
| `src/assets/brand/app-icon.png` | 394×384 | 展示板左下角圆角应用图标裁切，用于品牌故事区与品牌入口 |
| `src/assets/brand/logo-square.png` | 512×512 | 独立主图形等比居中于同奶油底正方形（方形品牌图标） |
| `public/favicon.ico`、`favicon-32.png`、`favicon-64.png`、`apple-touch-icon.png` | 多尺寸 | 由 `logo-mark.png` 生成的方形图标，替换旧 favicon |
| `public/og-cover.png` | 1200×630 | 分享封面，完整主标志等比居中 |

商标图片在组件中均直接通过 `<img>` 引用，不叠加滤镜或变换。页头在小尺寸下使用「原始主图形 + 网页字体“素屿·暖焙 / Vegan Bakery”」组合，保证清晰可读。

`brand-originals/` 与最终导出资产分开存放。修改原稿后运行 `npm run export:brand` 即可重新导出。

### 商品插画

`src/assets/products/*.svg` 与 `src/assets/illustrations/ingredients.svg` 参考旧版构图，按新品牌色板（谷香棕、暖麦黄、自然绿、奶油白）重绘为统一的手作插画，不含任何旧品牌标识。

- 全部商品插画均为**演示占位**，未来替换真实商品摄影图时，只需在 `src/utils/assets.ts` 的 `PRODUCT_IMAGES` 中替换对应 `imageKey` 的导入（或改为图片 URL），并把 mock 中 SKU 的 `imageKey` 指向新键。
- 原始参考图不参与 Vite 打包。

---

## 三、设计与实现结构

```
src/
  assets/brand/            导出的商标资产
  assets/products/         商品插画（演示占位）
  assets/illustrations/    品牌故事插画
  config/
    brand.ts               品牌固定文案（品牌名、slogan、四项价值、故事）
    commerce.ts            通道、履约、运费、满减、时段产能、演示门店、取消规则、省份与限制
  data/mock/
    products.ts            仅 service 读取的演示商品（SPU + SKU + 定制项）
    seedOrders.ts          首次打开预置的 4 笔演示订单
  domain/
    sku.ts                 定制项解析、字数/选项校验、价差、购物袋条目构建
    orderStatus.ts         三个独立订单字段 → 单一展示状态
    validation.ts          联系人/地址校验（页面与 service 共用）
  services/
    catalogService.ts      listProducts / getProduct
    availabilityService.ts getSlots
    checkoutService.ts     quote
    orderService.ts        create / list / get / cancel / demoPay / resetDemoData
    demoService.ts         resetAll
    quoteEngine.ts         报价纯函数（service 内部使用）
    slotsEngine.ts         时段与产能纯函数（service 内部使用）
    storage.ts errors.ts simulate.ts
  stores/
    channel.ts cart.ts checkout.ts ui.ts
  components/
    layout/    AppHeader、ChannelSwitcher、AnnouncementBar、AppFooter、ResetDemoModal
    home/      HeroSection、ValueStrip、ChannelPanel、ProductCard、ProductList、DeliverySection、StorySection
    product/   ProductCustomizer
    cart/      CartDrawer、CartLineItem
    checkout/  SlotPicker、CheckoutSummary
    orders/    OrderCard
    ui/        AppDrawer、AppModal、AppIcon、AppSpinner、EmptyState、ErrorState、ToastHost、QuantityStepper、NotFoundState
  pages/       HomePage、ProductDetailPage、CheckoutPage、OrdersPage、OrderDetailPage、NotFoundPage
  styles/      tokens.css（品牌变量）、base.css（基础样式与组件通用样式）
```

- 所有 SFC 使用 `<script setup lang="ts">`；未引入任何 UI / CSS 框架，也没有联网字体或远程图片。
- **页面与 Pinia 不直接读取 `src/data/mock/*`**，只通过 `src/services` 获取数据；模拟延迟、错误码（`ServiceError.code / field`）与后端行为保持一致。
- 配色与圆角：以 `#87522D / #DE9954 / #7D7F4E / #FCEEDC` 为核心变量，辅以同色系可可棕与麦芽色；弧形田野、太阳与小屋的圆润语言贯穿分区、卡片和装饰。
- 金额统一以整数「分」存储与计算，展示使用 `src/utils/money.ts` 的 `formatMoney` / `formatPriceDelta` / `formatDiscount`。

---

## 四、演示数据与规则（全部为 mock）

| 内容 | 位置 | 说明 |
| --- | --- | --- |
| 商品、价格、配料、过敏原、储存、保质期、预订提前量、限购 | `src/data/mock/products.ts` | 演示信息；可可香蕉磅蛋糕标注「待真实寄样确认」 |
| 是否可卖、可寄 | 商品 `channels` 与 SKU `fulfillments` | 鲜作 3 款仅 `local`；磅蛋糕仅 `express` |
| 运费、满减、演示片区、时段与产能 | `src/config/commerce.ts` | 自取免运费；同城配送片区 ¥6 / ¥10 / ¥15；全国快递模拟运费 ¥12；满减规则与容量规则均为配置 |
| 时段与剩余名额 | `src/services/slotsEngine.ts` | 含今天未来 7 天；确定性哈希产生余量与「已约满」；提前量不足、周一店休、周末不发货、过期均不可选 |
| 演示门店、取消与退款规则 | `src/config/commerce.ts` | 虚构地址与占位电话，不对应真实门店或联系方式 |
| 预置订单 | `src/data/mock/seedOrders.ts` | 4 笔带 `seed: true` 的演示订单，日期按首次打开当天生成 |
| 支付、取消、退款 | `src/services/orderService.ts` | 纯前端模拟，不调用任何支付渠道；支付只修改 `paymentStatus` 并记录 `paidAt` |

### 持久化（localStorage，前缀 `suyu-nuanbei.demo.v1`）

- `.channel`：当前销售通道（默认 `local`）
- `.cart`：两个通道分开的购物袋
- `.checkoutDrafts`：两个通道分开的结算草稿
- `.orders`：订单（首次访问 `orderService.list/get/create` 时写入预置订单）

「重置演示数据」会清除以上键并重新生成 4 笔预置演示订单，同时重置 Pinia 内存状态并回到首页。

金额单位全部为整数分。示例：莓好时光 ¥238 + 星星蜡烛 +¥3 × 2 件 = 商品小计 ¥482，西安鲜作满 ¥268 减 ¥20，自取免配送费，应付 ¥462。

---

## 五、接入 FastAPI 时替换哪些文件

页面、组件与 Pinia 只依赖 `src/services/index.ts` 暴露的接口和 `src/types/index.ts` 的类型，接入真实后端时不需要改页面结构。

| 文件 | 替换方式 |
| --- | --- |
| `src/services/catalogService.ts` | `listProducts` → `GET /products?channel=&category=`；`getProduct` → `GET /products/{slug}`（404 抛出 `ServiceError('NOT_FOUND')`） |
| `src/services/availabilityService.ts` | `getSlots` → `GET /availability/slots?...`；slot 结构保持 `AvailabilitySlot`（含 `status / remaining / reason`） |
| `src/services/checkoutService.ts` | `quote` → `POST /checkout/quote`；服务端重新计价并返回 `Quote`（含 `issues`、`eligible`、`totalCents` 等） |
| `src/services/orderService.ts` | `create / list / get / cancel / demoPay` 分别接 `POST /orders`、`GET /orders`、`GET /orders/{orderNo}`、`POST /orders/{orderNo}/cancel`、`POST /orders/{orderNo}/demo-pay`；保留 `clientRequestId` 幂等键、三个独立状态字段与 `ServiceError` 结构 |
| `src/services/demoService.ts` | 若正式环境不需要重置演示数据，可移除入口或改为后端测试数据接口 |
| `src/services/quoteEngine.ts`、`slotsEngine.ts`、`simulate.ts`、`storage.ts` | 服务端接管规则与持久化后移除（`quoteEngine` / `slotsEngine` 可作为后端实现的规则参考）；`storage.ts` 不再保存业务数据，最多保留纯 UI 偏好 |
| `src/data/mock/products.ts`、`seedOrders.ts` | 移到后端数据库 / 种子数据 |
| `src/services/errors.ts` | 保留错误类与 `field` 字段映射约定；在适配层把 HTTP 4xx/5xx 转成 `ServiceError`，现有页面即可把错误落到对应表单项 |
| `src/config/commerce.ts` | 前端仍可读取展示用文案（通道标签、履约说明等）；价格、运费、满减、容量、门店与取消规则以服务端返回为准，重复规则应从配置中删去 |

接口约定建议：

- 单位：所有金额均为整数分（cents）。
- `Quote.issues[].field` 使用 `contactName / contactPhone / regionId / localDetail / province / city / district / expressDetail / slot / agreement / cart` 之一，与结算页字段映射一致。
- 商品图片换成真实摄影图：更新 `src/utils/assets.ts` 的映射，或让后端返回 `imageUrl` 并扩展 `getProductImage`。
- 部署 `dist/` 时请为 SPA 开启 history fallback（所有未知路径回退到 `index.html`），以支持直接刷新子路由。

---

## 六、已知边界

- 无真实登录、无真实支付、无真实库存/产能锁定、无真实地图与物流；所有「演示支付」「预计发货日」「剩余名额」均为前端模拟。
- 订单状态中的「制作中 / 配送中 / 已发货 / 已完成」等预置状态仅用于展示不同组合，不会随时间自动流转。
- 移动端横向滑动仅出现在日期选择器、抽屉等刻意设计的区域；页面本身无横向溢出。
