# Vue 管理平台 2.0

一个可直接运行、方便拆用的中文后台管理模板。仓库沿用原名 `vue2-management-platform`。新版使用 **Vue 3 + TypeScript**，需要 Vue 2 和 UEditor 的项目可查看 `1.0` 分支（原提交 `851ea9e`）。

**[在线体验 2.0](https://suweiteng.github.io/vue2-management-platform/)** · [订单管理](https://suweiteng.github.io/vue2-management-platform/#/orders) · [富文本编辑器](https://suweiteng.github.io/vue2-management-platform/#/articles) · [表单设计](https://suweiteng.github.io/vue2-management-platform/#/forms)

在线演示无需注册。进入内容管理后点击“新建文章”即可试用编辑器。所有修改仅保存在当前浏览器中，不会影响其他访客。

![工作台，展示订单指标、成交趋势、分类与待办](docs/dashboard.png)

[深色模式](docs/dark.png) · [富文本编辑器](docs/editor.png) · [表单设计](docs/form.png) · [接入业务系统](docs/integration.md) · [贡献指南](CONTRIBUTING.md)

## 快速开始

推荐使用 Node.js 24 和 npm。在包含本文件的项目根目录执行以下命令。

```sh
npm ci
npm run dev
```

打开终端显示的本地地址。首次访问自动进入管理员演示，无需数据库、API 密钥或账号注册。

1. 从工作台新建一笔今天的订单，状态选“已完成”。回到工作台查看金额变化，再从客户管理打开该客户的订单明细。
2. 在内容管理中新建文章并输入正文，刷新后选择“继续编辑”。点击“发布到本地”可在当前浏览器预览。
3. 在表单设计中增加字段，保存设计后填写并提交。展开提交记录查看结果，或导出 JSON 在自己的页面复用。
4. 点击右上角头像切换为运营或访客，比较菜单和操作按钮。按 Ctrl / ⌘ + K 搜索页面、订单或文章。
5. 用管理员账号进入偏好设置，可导出业务数据或重置演示。重置会覆盖当前浏览器中的业务记录和暂存文章。

> **数据边界**　这是前端模板。演示账号可自由切换，所有业务数据保存在当前站点的 localStorage 中。不同端口、设备和浏览器的数据独立。请使用模拟数据。真实业务需接入服务器身份验证、授权、存储和审计。导出的全量 JSON 供查看和迁移使用，页面仅支持导入订单 CSV。

## 功能地图

| 页面       | 已实现的操作                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------------ |
| 工作台     | 7 / 14 / 30 天对比、成交曲线、订单分类、最近订单、完成待办                                       |
| 订单管理   | 详情、增删改查、按日期和状态筛选、排序、分页、显示列选择、批量更新与删除、CSV 导入导出、手机卡片 |
| 客户管理   | 按客户名称汇总成交额和订单数，查看明细、排序、导出                                               |
| 任务看板   | 拖动改变进度、点击编辑、负责人筛选、优先级、到期提醒                                             |
| 内容管理   | Tiptap 图文编辑、链接、列表、代码块、撤销、预览、暂存、草稿和本地发布                            |
| 表单设计   | 文本、多行文本、数字、日期、单选、多选、开关，支持排序、必填、实时预览、提交记录                 |
| 成员与权限 | 新增演示成员、改角色、停用与启用，菜单、路由、按钮和本地写入权限联动                             |
| 操作日志   | 最近 300 条业务变更、按日期或操作人搜索、CSV 导出                                                |
| 偏好设置   | 标题、深色模式、折叠菜单、紧凑控件、数据导出与重置                                               |

工作台按下单日期比较等长的本期和上期，金额只统计已完成订单。订单总数包含取消订单，客户数按名称去重。下方最新订单与待办独立于日期筛选。

### 订单 CSV

先在订单页导出文件获取模板。勾选时导出所选记录，未勾选时导出全部筛选结果。批量操作限当前页。手机卡片以单笔操作为主。

```csv
订单号,客户,产品,分类,金额,日期,状态,备注
DEMO-001,示例工作室,团队年费,软件订阅,1299.50,2026-01-20,已完成,首次订阅
```

使用 UTF-8 编码，保留表头和列顺序。每批最多 2,000 条且不超过 2 MB。订单号必须唯一，金额为正数，最多两位小数。分类可用软件订阅、技术服务、硬件设备、其他。状态可用待付款、进行中、已完成、已取消。校验失败时整批拒绝，确认后才会写入。

## 开发与部署

- Vue 3、Vue Router 5、Pinia 4、VueUse、Element Plus、Lucide
- Vite 8、TypeScript 6、vue-tsc、Prettier
- ECharts 6、Tiptap 3、DOMPurify、Papa Parse
- Vitest、Playwright、GitHub Actions

```sh
npm test                         # 业务规则单元测试
npm run build                    # 类型检查并生成 dist/
npm run preview                  # 本地预览生产构建
npx playwright install chromium  # 首次运行浏览器测试前安装
npm run e2e                      # 使用构建产物测试
npm run format                   # 格式化源文件
```

将 `dist/` 中的内容发布到静态站点，通过 HTTP(S) 访问。默认使用相对资源路径和 Hash 路由，支持根目录和项目子目录。兼容旧入口 `#/index`、`#/table`、`#/form`、`#/editor`。仓库中的检查工作流只运行验证，不会自动发布网站。

## 最小复用示例

项目中已配置 Element Plus 按需引入。新建一个 Vue 页面即可直接使用编辑器。

```vue
<script setup lang="ts">
import { ref } from 'vue'
import RichEditor from './components/RichEditor.vue'

const html = ref('<p>欢迎使用编辑器</p>')
</script>

<template>
  <RichEditor v-model="html" />
</template>
```

示例假定页面在 `src/` 根目录。复制到其他项目时还需带上 `src/services/html.ts` 以及对应的依赖和样式变量。详见[接入指南](docs/integration.md)。

## 许可证

本项目的原创代码采用 [BSD Zero Clause License（0BSD）](LICENSE)。你可以自由复制、修改、商用和再分发，包括在闭源产品中使用，无需署名或公开修改后的源码。

第三方依赖及其资源仍适用各自的许可证。分发包含这些依赖的构建产物时，请遵守相应条款。

运行 `npm run build` 时，Vite 会按实际打包的直接和传递依赖生成 `dist/THIRD_PARTY_LICENSES.txt`，构建时另附 Apache ECharts 的 NOTICE。部署时请将声明文件与 `index.html` 一起发布。在生产预览的「偏好设置」页点击「第三方许可声明」即可查看。自行加入的字体、图片和外部脚本需另行核对授权。
