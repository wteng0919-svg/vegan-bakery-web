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
- `vite.config.ts`：开发服务器（`5173`）与 `vite preview`（`4173`）均将 `/api` 代理到 `http://127.0.0.1:8000`，因此浏览器同源请求 `/api/v1/...` 即可。
- 部署 `dist/` 时请将 `/api` 反向代理到 FastAPI，并为 SPA 配置 history fallback（所有未知路径回退到 `index.html`）。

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

1. **首页** `/#products`：商品列表由 `GET /api/v1/products?channel=&category=` 返回；切换「西安鲜作 / 全国寄送」与分类；打开页面本身不会申请访客令牌。
2. **商品详情** `/products/berry-good-times`：读取 `GET /api/v1/products/{slug}`；填写生日牌/贺卡、选择蜡烛、调整数量并加入购物袋；无效 slug 显示品牌化 404。
3. **购物袋抽屉**：头部购物袋按钮打开；支持增减、删除、清空；空袋不能结算。
4. **结算页** `/checkout`：
   - 时段由 `GET /api/v1/availability/slots` 返回真实余量/状态（open/full/closed/expired）；到店自取、西安同城配送、全国寄送分别展示对应时段或预计发货日。
   - 切换片区会重新查询时段并调用 `POST /api/v1/checkout/quote`；配送费、满减、优惠、总额、`issues` 全部以服务端 Quote 为准。
   - 表单校验错误就地提示，并可接收后端 `ServiceError.field` 映射；刷新后草稿保留在本机。
   - 提交时先重新试算，再携带 `clientRequestId` 调用 `POST /api/v1/orders`；只有创建成功才清空当前通道购物袋与草稿。同一份未完成提交重试复用同一个 `clientRequestId`，商品/时段/联系人/地址等内容改变后自动更换。
5. **我的订单** `/orders`：调用 `GET /api/v1/orders`，仅返回当前访客令牌本人订单；新访客不会看到其他访客订单。订单不存在/非本人返回 404。
6. **订单详情** `/orders/{orderNo}`：
   - 展示服务端订单状态、`reservationExpiresAt` 预占到期提示、取消原因与后台返回的物流信息（`trackingCompany` / `trackingNo` / `shippedAt`）。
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

### 商品插画

`src/assets/products/*.svg` 与 `src/assets/illustrations/ingredients.svg` 按新品牌色板（谷香棕、暖麦黄、自然绿、奶油白）绘制为统一的手作插画，不含任何旧品牌标识。

- 全部商品插画均为**演示占位**，未来替换真实商品摄影图时，只需在 `src/utils/assets.ts` 的 `PRODUCT_IMAGES` 中替换对应 `imageKey` 的导入（或改为图片 URL）。
- 原始参考图不参与 Vite 打包。

---

## 三、设计与实现结构

```
src/
  assets/brand/            导出的商标资产
  assets/products/         商品插画（演示占位）
  assets/illustrations/    品牌故事插画
  config/
    brand.ts               品牌固定文案
    commerce.ts            通道/履约展示文案、本地片区与门店展示配置（待 /checkout/options 后移除）、取消与预占说明
    runtime.ts             SHOW_DEV_TOOLS（开发环境模拟支付/重置入口开关）
  domain/
    sku.ts                 定制项解析、字数/选项校验、价差、购物袋条目构建
    orderStatus.ts         三个独立订单字段 → 单一展示状态、预占过期判断
    validation.ts          联系人/地址表单校验（页面与 service 共用）
  services/
    http.ts                统一 fetch、VITE_API_BASE_URL、后端错误结构 → ServiceError
    authService.ts         懒创建访客令牌、持久化、并发合并、过期与 401 刷新重试
    catalogService.ts      GET /products、GET /products/{slug}
    availabilityService.ts GET /availability/slots
    checkoutService.ts     POST /checkout/quote
    orderService.ts        POST /orders、GET /orders、GET /orders/{orderNo}、cancel、demo-pay（开发）
    demoService.ts         只清理本机购物袋与草稿
    storage.ts             新版本机存储键、旧 demo.v1 清理
    errors.ts              ServiceError 与后端错误码
  stores/
    channel.ts cart.ts checkout.ts ui.ts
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
| `catalogService.listProducts` | `GET /api/v1/products?channel=&category=` | 公共接口，不申请访客令牌 |
| `catalogService.getProduct` | `GET /api/v1/products/{slug}` | 公共接口；404 → `ServiceError('NOT_FOUND')` |
| `availabilityService.getSlots` | `GET /api/v1/availability/slots?...` | 公共接口；余量/状态严格使用后端返回 |
| `checkoutService.quote` | `POST /api/v1/checkout/quote` | 公共接口；价格/优惠/运费/总额/资格全部使用后端 Quote |
| `orderService.create/list/get/cancel/demoPay` | `/api/v1/orders` 及子路径 | 全部携带 `Authorization: Bearer <guest token>` |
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

### 价格、时段与本地展示配置

- 商品、SKU、定制项、价格：以 `/products` 返回为准。
- 时段、容量、余量与状态：以 `/availability/slots` 返回为准。
- 运费、满减、优惠、应付总额、资格校验：以 `/checkout/quote` 返回的 Quote 为准；创建订单时后端会再次校验并预占。
- 订单金额、商品/定制快照、履约信息、取消规则、预占到期时间、物流字段：以 `/orders` 返回的 Order 为准。
- **待后端提供 `GET /api/v1/checkout/options` 后移除本地配置**：`src/config/commerce.ts` 中的 `LOCAL_DELIVERY_REGIONS`（保留 `near` / `south` / `north` 区域 ID 与名称说明）与 `DEMO_STORE`（自取门店展示）目前仅作展示配置，不用于计算价格、优惠、运费、余量或总额；相关 TODO 已标注在代码中。
- 取消与预占说明：提交订单后服务端预占所选时段与库存，默认预占 15 分钟（以订单详情 `reservationExpiresAt` 为准）；超时未支付自动取消并释放预占；待支付订单可主动取消并立即释放预占。

金额单位全部为整数分。示例：莓好时光 ¥238 + 星星蜡烛 +¥3 × 2 件 = 商品小计 ¥482，西安鲜作满 ¥268 减 ¥20，自取免配送费，应付 ¥462（与后端试算一致）。

---

## 五、已知边界

- 不接入真实微信登录 / 微信支付 / 短信 / 地图轨迹 / 物流查询；当前使用签名访客令牌，模拟支付仅在开发/测试环境且后端 `PAYMENT_MODE=mock` 时可用。
- 后台流转产生的制作/履约/物流信息由后端管理员操作后体现在订单详情中；前端不设置制作或履约状态。
- 订单列表/详情按访客令牌隔离；更换浏览器或清除访客令牌后会获得新的访客身份，无法再查看旧访客订单（后端按 404 处理）。
- 商品与门店文案仍使用后端种子中的演示数据；真实支付、微信登录、公共配置 `/checkout/options`、地图与物流查询待后续接入。
- 移动端横向滑动仅出现在日期选择器、抽屉等刻意设计的区域；页面本身无横向溢出。
