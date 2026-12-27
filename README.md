# 素屿·暖焙 · 顾客端前端

> 植物之味·温暖如岛 · Vegan Bakery  
> Vue 3 + Vite + TypeScript + Vue Router + Pinia · 已接入 FastAPI 后端

本仓库是「素屿·暖焙」顾客端 H5 前端。商品目录、可预约时段、结算试算、订单创建/查询/取消与开发环境模拟支付均调用真实 FastAPI 接口；订单只保存在服务端，不再使用本地 mock 数据、预置演示订单或 localStorage 订单。

---

## 一、启动与联调

### 前置条件

- Node.js 20+（本项目在 Node 26 / npm 11 下验证）
- 后端已运行在 `http://127.0.0.1:8000`，接口前缀 `/api/v1`（后端位于 `/home/Ethan/vegan-bakery-api`，本前端仓库不修改后端代码与 MySQL）

### 环境变量与代理

- `.env`：`VITE_API_BASE_URL=/api/v1`（示例见 `.env.example`）
- `vite.config.ts`：开发服务器（`5173`）与 `vite preview`（`4173`）均将 `/api` 与 `/media` 代理到 `http://127.0.0.1:8000`，因此浏览器同源请求 `/api/v1/...` 与后端返回的相对图片 URL `/media/products/<文件名>` 即可；前端不会把图片地址拼成 `localhost:8000`，也不会读取 WSL 磁盘路径。
- 部署 `dist/` 时请将 `/api` 与 `/media` 反向代理到 FastAPI，并为 SPA 配置 history fallback（所有未知路径回退到 `index.html`）。

```bash
cd vegan-bakery-web
npm install
npm run dev        # 本地开发：http://127.0.0.1:5173
npm run typecheck  # vue-tsc --noEmit
npm run build      # 类型检查 + 生产构建到 dist/
npm run preview    # 预览生产构建（http://127.0.0.1:4173）
```

其他脚本：

```bash
npm run export:brand   # 由原始展示板重新导出网页品牌资产（需要 Python 3 + Pillow）
```

### 建议验收路径

1. **首页** `/#products`：分类按钮由 `GET /api/v1/categories` 动态生成（最前面固定为「全部」）；商品列表由 `GET /api/v1/products?channel=&category=` 返回，动态分类 ID 原样传给后端；切换「西安鲜作 / 全国寄送」与分类；刷新后通道偏好保留。打开页面本身不会申请访客令牌。
2. **商品详情** `/products/{slug}`：读取 `GET /api/v1/products/{slug}`；优先展示 `product.images` 真实主图与多图缩略图，其次 `product.imageUrl` → `SKU.imageUrl` → 旧 `imageKey` 插画 → 中性占位图；填写定制项、调整数量并加入购物袋（购物袋保存当前主图 `imageUrl` 快照）；门店摘要与寄送说明来自 `/checkout/options`；无效 slug 显示品牌化 404。
3. **购物袋抽屉**：头部购物袋按钮打开；展示购物袋条目的 `imageUrl` 快照（旧本机购物袋回退 `imageKey`）；支持增减、删除、清空；空袋不能结算。
4. **结算页** `/checkout`：
   - 进入页面与重新聚焦/可见时强制刷新 `GET /api/v1/checkout/options`（不写入 localStorage）；门店、配送片区与展示费用、寄送省份、运费说明、满减文案、预约窗口、预占时长与取消说明全部使用该配置，加载失败显示真实错误与重试，不回退旧静态配置。
   - 时段由 `GET /api/v1/availability/slots` 返回真实余量/状态（open/full/closed/expired）；到店自取、西安同城配送、全国寄送分别展示对应时段或预计发货日，查询区间与 `booking.windowDays` 一致。
   - 切换片区、履约方式或配置变化会重新查询时段并调用 `POST /api/v1/checkout/quote`；配送费、满减、优惠、总额、`issues` 全部以服务端 Quote 为准。已选时段若失效/不再适用会被清空并提示重选。
   - 旧草稿中的失效片区自动切到首个可用片区并清空旧时段；停用省份清空并提示重选；空门店/空片区/空省份会禁用对应履约方式并明确说明。
   - 表单校验错误就地提示，并可接收后端 `ServiceError.field` 映射；刷新后草稿保留在本机。
   - 提交时先重新试算，再携带 `clientRequestId` 调用 `POST /api/v1/orders`；只有创建成功才清空当前通道购物袋与草稿。同一份未完成提交重试复用同一个 `clientRequestId`，商品/时段/联系人/地址等内容改变后自动更换。
5. **我的订单** `/orders`：调用 `GET /api/v1/orders`，仅返回当前访客令牌本人订单；新访客不会看到其他访客订单。订单不存在/非本人返回 404。订单卡片商品图使用订单行保存的 `imageUrl` 快照，旧订单无该字段时回退 `imageKey`。
6. **订单详情** `/orders/{orderNo}`：
   - 展示服务端订单状态、`reservationExpiresAt` 预占到期提示、取消原因与后台返回的物流信息（`trackingCompany` / `trackingNo` / `shippedAt`）。
   - 商品图使用订单行的 `imageUrl` 快照（旧订单为 `null`/缺省时回退 `imageKey` 插画或中性占位，不随后续商品换图改变）；取消与退款说明使用订单自己的 `cancelPolicy` 快照。
   - 待支付订单可「取消订单」（`POST /orders/{orderNo}/cancel`），取消后立即释放预占。
   - 开发环境显示「模拟支付」按钮（`POST /orders/{orderNo}/demo-pay`，调用后端模拟支付接口）；生产构建不显示模拟支付与重置入口。
7. **清理本机购物袋与草稿**（仅开发环境显示）：页脚、我的订单页、移动端菜单可打开确认弹窗；只清空本机两个通道的购物袋与结算草稿，**不会清除访客令牌，也不会删除服务端订单**。
8. **404**：未知路由、无效商品 slug、无效或不属于当前访客的订单号，均有品牌化提示并可返回首页。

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
| `src/assets/brand/logo-square.png` | 512×512 | 独立主图形等比居中于奶油底正方形（方形品牌图标） |
| `public/favicon.ico`、`favicon-32.png`、`favicon-64.png`、`apple-touch-icon.png` | 多尺寸 | 由 `logo-mark.png` 生成的方形图标，替换旧 favicon |
| `public/og-cover.png` | 1200×630 | 分享封面，完整主标志等比居中 |

商标图片在组件中均直接通过 `<img>` 引用，不叠加滤镜或变换。页头在小尺寸下使用「原始主图形 + 网页字体“素屿·暖焙 / Vegan Bakery”」组合，保证清晰可读。

`brand-originals/` 与最终导出资产分开存放。修改原稿后运行 `npm run export:brand` 即可重新导出。

### 商品图片与旧插画回退

`src/assets/products/*.svg` 与 `src/assets/illustrations/ingredients.svg` 按新品牌色板（谷香棕、暖麦黄、自然绿、奶油白）绘制为统一的手作插画，不含任何旧品牌标识。

- 新商品与后台上传图片：直接展示后端返回的相对 URL（如 `/media/products/<文件名>`），经 `/media` 代理访问。
- 旧四款 `berry / chocolate / lemon / loaf`：仅当商品/SKU/订单行没有有效真实 `imageUrl` 且 `imageKey` 是这四个已知旧 key 时，回退到 `src/assets/products/*.svg` 对应插画（`PRODUCT_IMAGES`）。
- 未知 `imageKey`、空 `imageKey` 新商品或真实图片加载失败：统一回退到中性品牌占位图 `src/assets/products/neutral-placeholder.svg`，绝不映射成其它蛋糕；加载失败记录失败 URL，避免错误循环与重复请求。
- 统一解析逻辑在 `src/utils/assets.ts`（`resolveImageSource` / `resolveProductImageSource` / `getProductGalleryImages`）与 `src/components/ui/ProductImage.vue`；商品卡、详情、购物袋、结算摘要、订单列表与详情均复用同一组件。
- 原始参考图不参与 Vite 打包。

---

## 三、设计与实现结构

```
src/
  assets/brand/            导出的商标资产
  assets/products/         旧四款手作插画 + 中性占位图
  assets/illustrations/    品牌故事插画
  config/
    brand.ts               品牌固定文案
    commerce.ts            通道/履约展示文案、表单 LIMITS、旧三分类兼容文案（不参与筛选）
    runtime.ts             SHOW_DEV_TOOLS（开发环境模拟支付/重置入口开关）
  domain/
    sku.ts                 定制项解析、字数/选项校验、价差、购物袋条目构建（含主图 imageUrl 快照）
    orderStatus.ts         三个独立订单字段 → 单一展示状态、预占过期判断
    validation.ts          联系人/地址/动态片区/动态省份校验（纯函数）
  services/
    http.ts                统一 fetch、VITE_API_BASE_URL、后端错误结构 → ServiceError
    authService.ts         懒创建访客令牌、持久化、并发合并、过期与 401 刷新重试
    catalogService.ts      GET /categories、GET /products、GET /products/{slug}
    optionsService.ts      GET /checkout/options（公共结算配置）
    availabilityService.ts GET /availability/slots
    checkoutService.ts     POST /checkout/quote
    orderService.ts        POST /orders、GET /orders、GET /orders/{orderNo}、cancel、demo-pay（开发）
    demoService.ts         只清理本机购物袋与草稿
    storage.ts             新版本机存储键、旧 demo.v1 清理
    errors.ts              ServiceError 与后端错误码
  stores/
    channel.ts cart.ts checkout.ts options.ts ui.ts
  components/ui/ProductImage.vue   统一商品图片组件（真实图 / 旧插画 / 中性占位 / 加载失败回退）
  components/ · pages/ · styles/   现有品牌视觉与页面结构
```

- 所有 SFC 使用 `<script setup lang="ts">`；未引入 UI / CSS 框架，也没有联网字体或远程图片。
- 页面与 Pinia 只通过 `src/services` 获取数据，不再读取 `src/data/mock/*`（mock 商品、seedOrders、quoteEngine、slotsEngine、simulate 已移除）。
- 配色与圆角：以 `#87522D / #DE9954 / #7D7F4E / #FCEEDC` 为核心变量，辅以同色系可可棕与麦芽色。
- 金额统一以整数「分」存储与展示，展示使用 `src/utils/money.ts` 的 `formatMoney` / `formatPriceDelta` / `formatDiscount`。

---

## 四、前后端联动规则

### 服务与接口

| 服务 | 接口 | 说明 |
| --- | --- | --- |
| `catalogService.listCategories` | `GET /api/v1/categories` | 公共接口；返回当前启用分类 `[{ value, label, description }]`，首页动态渲染「全部 + 后端分类」 |
| `catalogService.listProducts` | `GET /api/v1/products?channel=&category=` | 公共接口；只校验 channel，分类 ID 原样传给后端，不申请访客令牌 |
| `catalogService.getProduct` | `GET /api/v1/products/{slug}` | 公共接口；404 → `ServiceError('NOT_FOUND')`；兼容 `images/imageUrl/categoryName` 新字段 |
| `optionsService.getCheckoutOptions` | `GET /api/v1/checkout/options` | 公共接口；门店、片区、省份、运费、满减、预约窗口、预占时长、取消说明；不申请访客令牌 |
| `availabilityService.getSlots` | `GET /api/v1/availability/slots?...` | 公共接口；余量/状态严格使用后端返回 |
| `checkoutService.quote` | `POST /api/v1/checkout/quote` | 公共接口；价格/优惠/运费/总额/资格全部使用后端 Quote（含 `QuoteLine.imageUrl`） |
| `orderService.create/list/get/cancel/demoPay` | `/api/v1/orders` 及子路径 | 全部携带 `Authorization: Bearer <guest token>`；订单行含 `imageUrl` 快照 |
| `authService` | `POST /api/v1/auth/guest` | 懒创建访客身份，订单接口需要时才调用；非订单公共接口不强制申请 |

### 访客令牌与错误处理

- 访客令牌（`customerId / token / tokenType / expiresAt`）持久化在 `localStorage` 键 `suyu-nuanbei.auth.v1.guestSession`。
- 并发申请合并为同一个 Promise；令牌临近过期（30 秒内）或过期自动重新申请；订单接口收到 401 `UNAUTHORIZED` 时清除旧令牌、刷新并重试一次。
- `http.ts` 统一解析后端 `{ code, message, field, details }` 并映射为 `ServiceError`（错误码含 `UNAUTHORIZED / FORBIDDEN / INVALID_TRANSITION / CONFLICT / METHOD_NOT_ALLOWED / INTERNAL_ERROR` 等，另加前端网络错误 `NETWORK_ERROR`）。请求失败直接报错，不回退 mock 或 localStorage。
- 订单创建以 `(customerId, clientRequestId)` 幂等；前端为同一份未完成提交复用 `clientRequestId`，任何实质内容修改后更换；成功创建后才清空当前通道购物袋与草稿。

### 本机持久化（新版存储）

| 键 | 内容 | 重置时是否清除 |
| --- | --- | --- |
| `suyu-nuanbei.app.v2.channel` | 当前销售通道偏好 | 否 |
| `suyu-nuanbei.app.v2.cart` | 两个通道分开的购物袋 | 是 |
| `suyu-nuanbei.app.v2.checkoutDrafts` | 两个通道分开的结算草稿 | 是 |
| `suyu-nuanbei.auth.v1.guestSession` | 访客 Bearer 令牌与到期时间 | **否** |

- 应用启动时清理旧版 `suyu-nuanbei.demo.v1.*`（含旧 `.orders` 预置订单数据）。
- 订单只存在服务端，不读取 `seedOrders`，不写入本地订单列表。
- 开发环境「清理本机购物袋与草稿」只清除上表购物袋与草稿；生产构建不渲染模拟支付按钮与任何重置入口（`SHOW_DEV_TOOLS = import.meta.env.DEV`）。

### 公共结算配置与后端经营数据

- 商品、SKU、定制项、价格、分类（`category/categoryName`）与图片（`imageUrl/images`）：以 `/categories`、`/products` 返回为准。
- 门店、配送片区与展示费用、寄送省份/运费说明、满减规则、预约窗口、预占分钟数、取消说明：以 `GET /api/v1/checkout/options` 为准，由 `src/stores/options.ts` 集中管理（不写 localStorage、合并并发加载、支持 force 刷新/失败重试；失败时清空内存配置并显示真实错误，不回退旧静态配置）。
  - **配送片区**：CheckoutPage 下拉、名称、说明、展示费用全部来自 `options.deliveryRegions`；旧草稿片区失效会自动切到首个可用片区并清空旧时段；无可用片区时禁用同城配送并说明「当前暂无可配送片区」。`validateRegion(regionId, regions)` 为纯函数，不保留静态 near/south/north。
  - **自取门店**：门店名/地址/营业时间/电话/店休说明来自 `options.store`；`store` 为 `null` 时禁用自取并说明，不再伪造门店标签。
  - **全国寄送**：省份下拉仅展示 `options.express.provinces`；运费与说明使用 `shippingFeeCents/shippingLabel/shipNote`；旧草稿失效省份清空并提示重选；`provinces` 为空时禁用全国寄送。
  - **满减与说明**：CheckoutPage / 首页配送区展示的优惠标签来自 `options.promotions`，实际优惠与进度仍以 Quote 的 `discountLabel/discountCents/promotionProgress` 为准；取消与退款说明使用 `options.cancellation.full`（订单详情继续展示订单自己的 `cancelPolicy` 快照）；预约窗口使用 `options.booking.windowDays`，预占提示使用 `options.booking.reservationMinutes`（实际到期时间以订单 `reservationExpiresAt` 为准）。
- 时段、容量、余量与状态：以 `/availability/slots` 返回为准；前端不再推导片区名额或回退静态容量规则。
- 运费、满减、优惠、应付总额、资格校验：以 `/checkout/quote` 返回的 Quote 为准；创建订单时后端会再次校验并预占。
- 订单金额、商品/定制快照、图片快照（`imageKey/imageUrl`）、履约信息、取消规则、预占到期时间、物流字段：以 `/orders` 返回的 Order 为准。
- 购物袋条目保存加入时的主图 `imageUrl` 快照（旧 localStorage 购物袋缺该字段时正常读取并回退 `imageKey`）；价格、库存与最终图片 URL 仍以服务端为准。
- `src/config/commerce.ts` 只保留通道/履约展示文案、图标、标题、表单 LIMITS 与旧三分类兼容文案（仅旧数据回退，不参与筛选）；旧的 `LOCAL_DELIVERY_REGIONS / DEFAULT_REGION_ID / getDeliveryRegion / DEMO_STORE / EXPRESS_PROVINCES / CANCEL_POLICY / SLOT_QUERY_WINDOW_DAYS / CATEGORY_OPTIONS` 已删除。

金额单位全部为整数分；具体满减门槛、运费与示例金额均以后端 `/checkout/options` 与 `/checkout/quote` 实时返回为准（例如当前种子配置为西安鲜作满 ¥268 减 ¥20、全国寄送满 ¥120 减 ¥10）。

---

## 五、已知边界

- 不接入真实微信登录 / 微信支付 / 短信 / 地图轨迹 / 物流查询；当前使用签名访客令牌，模拟支付仅在开发/测试环境且后端 `PAYMENT_MODE=mock` 时可用。
- 后台流转产生的制作/履约/物流信息由后端管理员操作后体现在订单详情中；前端不设置制作或履约状态。
- 订单列表/详情按访客令牌隔离；更换浏览器或清除访客令牌后会获得新的访客身份，无法再查看旧访客订单（后端按 404 处理）。
- 当前开发环境公开目录（`/products?channel=local|express`）只有旧四款种子商品，均无 `imageUrl/images`，因此公开浏览时显示旧 SVG 插画；`/media` 代理可访问后端 `uploads/products` 中已有图片，但真实图片与多图缩略图分支通过浏览器拦截响应副本（使用真实 `/media/products/...` 文件）验证。**若需在公开页面直接验收后台新建有图商品，需要管理员在后台先创建、上传图片并上架测试商品（本轮未修改后端、管理后台或数据库）。**
- 移动端横向滑动仅出现在日期选择器、抽屉等刻意设计的区域；页面本身无横向溢出。

## 六、验证记录（2026-12-27）

- `npm run typecheck`：通过；`npm run build`：通过。
- 开发服务 `http://127.0.0.1:5173`：`/api/v1/health` 与 `/media/products/<已有文件>` 经代理均返回 200（`/api`、`/media` 均代理到 `http://127.0.0.1:8000`）。
- 首页：分类按钮与 `GET /api/v1/categories` 一致，逐一点击动态分类时 `/products?channel=local&category=<id>` 参数与后端一致；切换通道与刷新后通道保留；旧四款 `data-image-kind="legacy"` 插画加载正常；键盘 Tab/Enter 切换分类正常；1440px 与 390px 无横向溢出，控制台无错误/警告。
- 商品详情：旧款插画单图说明、真实多图主图/缩略图切换（鼠标与键盘 Space）、缩略图 `aria-pressed`、坏图回退中性占位且仅请求一次、无图商品占位、SKU 图片回退、购物袋真实 `imageUrl` 快照均验证通过；390px/1440px 无溢出。
- 结算与订单真实流程（测试订单均在真实后端创建后通过 UI 取消，`fulfillmentStatus=cancelled`、`cancelReason=customer`）：
  - 到店自取：`XNWB-261227-NR4AZPNQQG`（莓好时光，已取消）
  - 西安同城配送：`XNWB-261227-TQ3GBBEGRS`（森林可可，片区 `south`，已取消）
  - 全国寄送：`XNWB-261227-RQYAYNRBHA`（可可香蕉磅蛋糕，已取消）
  - 三个订单详情与订单列表均使用旧 `imageKey` 插画回退正常；订单取消说明保留各自 `cancelPolicy` 快照。
- 结算页展示与 `GET /api/v1/checkout/options` 核对一致（门店、片区与展示费用、31 个启用省份、运费说明、满减标签、取消说明全文、预约窗口 7 天、预占 15 分钟）；聚焦时重新请求配置；切换履约方式/片区清空已选时段并提示重选。
- 浏览器拦截响应副本验证：空片区（自取仍可用）、门店为 null（自取禁用并自动切同城配送）、失效片区旧草稿自动切 `south` 并清空旧时段、省份停用旧草稿清空并提示、门店与片区同时为空（禁用全部并显示摘要说明）、配置接口 500（错误+重试，不回退旧配置；聚焦刷新失败也清空旧配置）、分类接口 500（仅保留「全部」+商品 + 重试）、商品接口 500（错误+重试，无假商品）、超长门店地址/取消说明与 14 个分类在 390px/1440px 正常换行无横向溢出。
- 结算摘要 `QuoteLine.imageUrl`、订单卡片/订单详情 `OrderLine.imageUrl` 快照分支通过浏览器拦截真实响应副本（使用 `/media/products/...` 已有文件）验证；旧订单无 `imageUrl` 时回退 `imageKey` 插画正常。
