> **已过时（2026-12-27 更新）**：本文是上一轮“接入 FastAPI”时的过程记录。其中“本地片区 near/south/north 与门店仅作为展示配置”“待后端提供 /checkout/options 后移除”“15 分钟固定预占文案”等说明已被本轮升级取代：现在分类、图片、门店、配送片区、寄送省份/运费、满减、预约窗口、预占分钟数与取消说明均来自后端 `/categories`、`/checkout/options` 与 `/checkout/quote`，`/media` 也已代理到后端。最新数据流、图片回退规则与验证结果请以 [README.md](README.md) 为准。

已完成前后端真实联调改造，未修改后端代码或 MySQL。



&#x20; 主要改动



&#x20; - 代理与环境变量

&#x20;   - 新增 .env / .env.example：VITE\_API\_BASE\_URL=/api/v1

&#x20;   - vite.config.ts 配置 /api 代理至 http://127.0.0.1:8000（开发与 preview 均可代理）

&#x20; - HTTP 与认证

&#x20;   - 新增 src/services/http.ts：统一 fetch、查询参数、Bearer 请求头，将后端 { code, message, field, details } 映射为

&#x20;     ServiceError，网络异常映射为 NETWORK\_ERROR

&#x20;   - 新增 src/services/authService.ts：懒申请 POST /auth/guest、持久化访客令牌、合并并发申请、过期前刷新、401

&#x20;     自动刷新并重试一次；仅订单接口携带令牌

&#x20;   - 更新 errors.ts 错误码，补齐 UNAUTHORIZED / FORBIDDEN / INVALID\_TRANSITION / CONFLICT / METHOD\_NOT\_ALLOWED /

&#x20;     INTERNAL\_ERROR / NETWORK\_ERROR 等

&#x20; - 真实服务实现

&#x20;   - catalogService、availabilityService、checkoutService、orderService 全部改为真实 HTTP 请求，失败不回退 mock /

&#x20;     localStorage

&#x20;   - 删除 quoteEngine.ts、slotsEngine.ts、simulate.ts、data/mock/products.ts、data/mock/seedOrders.ts

&#x20;   - demoPay 仅开发环境调用后端 POST /orders/{orderNo}/demo-pay；生产构建不显示模拟支付与重置入口

&#x20; - 存储与订单

&#x20;   - 启动时清理旧 suyu-nuanbei.demo.v1.\* 数据

&#x20;   - 新存储键：suyu-nuanbei.app.v2.cart、.checkoutDrafts、.channel；访客令牌独立保存在

&#x20;     suyu-nuanbei.auth.v1.guestSession

&#x20;   - 订单仅存在服务端，不再加载或保存本地订单

&#x20;   - 重置入口改为只清理本机购物袋与草稿，不清除访客令牌、不删除服务端订单

&#x20; - 状态、类型与文案

&#x20;   - 更新 Order 类型：reservationExpiresAt、cancelReason、shippedAt、completedAt、trackingCompany、trackingNo 等，移除

&#x20;     seed

&#x20;   - 删除“演示预置订单”分支及旧本地订单说明

&#x20;   - 结算说明改为真实预占与超时释放（预占分钟数现来自 `/checkout/options` 的 `booking.reservationMinutes`，到期时间以后端 `reservationExpiresAt` 为准）

&#x20;   - 订单详情新增预占到期提示、取消原因及后台返回的物流公司/快递单号/发货时间

&#x20;   - catalogService、availabilityService、checkoutService、orderService 全部改为真实 HTTP 请求，失败不回退 mock / localStorage

&#x20;   - 删除 quoteEngine.ts、slotsEngine.ts、simulate.ts、data/mock/products.ts、data/mock/seedOrders.ts

&#x20;   - demoPay 仅开发环境调用后端 POST /orders/{orderNo}/demo-pay；生产构建不显示模拟支付与重置入口

&#x20; - 存储与订单

&#x20;   - 启动时清理旧 suyu-nuanbei.demo.v1.\* 数据

&#x20;   - 新存储键：suyu-nuanbei.app.v2.cart、.checkoutDrafts、.channel；访客令牌独立保存在 suyu-nuanbei.auth.v1.guestSession

&#x20;   - 订单仅存在服务端，不再加载或保存本地订单

&#x20;   - 重置入口改为只清理本机购物袋与草稿，不清除访客令牌、不删除服务端订单

&#x20; - 状态、类型与文案

&#x20;   - 更新 Order 类型：reservationExpiresAt、cancelReason、shippedAt、completedAt、trackingCompany、trackingNo 等，移除 seed

&#x20;   - 删除“演示预置订单”分支及旧本地订单说明

&#x20;   - 结算说明改为真实预占与超时释放（预占分钟数现来自 `/checkout/options` 的 `booking.reservationMinutes`，到期时间以后端 `reservationExpiresAt` 为准）

&#x20;   - 订单详情新增预占到期提示、取消原因及后台返回的物流公司/快递单号/发货时间

&#x20;   - clientRequestId 在相同未完成内容重试时复用，商品/时段/联系人/地址等变更后自动更换；创建成功后才清空当前通道购物袋

&#x20;   - 本地片区 near/south/north 与门店仅保留为展示配置并标注 TODO：待后端提供 /checkout/options 后移除；价格、运费、优惠、余量、总额均以 Quote

&#x20;     / availability / Order 为准 —— **已过时**：2026-12-27 已删除上述本地展示配置，改为读取 `GET /api/v1/checkout/options`，详见 README.md。

&#x20;   - 更新 README.md 中的架构、联调、存储及验证说明



&#x20; 验证结果



&#x20; - npm run typecheck：通过

&#x20; - npm run build：通过

&#x20; - 实际启动开发服务器并用 Chrome 无头浏览器完成验证：

&#x20;   - 首页、商品详情、加入购物袋、时段查询、Quote 试算（¥462）、创建订单

&#x20;   - 刷新后查看订单、取消订单、开发模拟支付

&#x20;   - 网络失败重试复用 clientRequestId、修改内容后更换 clientRequestId

&#x20;   - 创建失败不清空购物袋、成功后才清空当前通道购物袋

&#x20;   - 旧 demo 数据清理、重置只清购物袋/草稿且保留访客令牌

&#x20;   - 两个不同访客订单列表隔离，访问对方订单返回 404

&#x20;   - 并发访客申请合并为一次请求、过期令牌刷新、401 刷新重试

&#x20;   - 页面无 console error

&#x20;   - 生产构建预览确认不显示模拟支付按钮及所有重置入口



&#x20; 备注：验证过程通过正常 API 在开发库创建了少量测试订单；订单详情中“取消与退款说明”的正文仍按后端 Order.cancelPolicy

&#x20; 展示，本轮未修改后端/数据库。



✻ Churned for 9m 57s · done 21:43



※ recap: 已将前端模拟服务替换为 FastAPI 真实请求并完成全部联调、浏览器验证、类型检查和生产构建，README

&#x20; 也已更新。下一步可直接验收或提交这些改动。 (turn off recaps in /config)

