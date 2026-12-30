# 从演示模板接入自己的系统

## 代码入口

| 位置 | 用途 |
| --- | --- |
| `src/main.ts`、`src/App.vue` | 挂载、中文组件、布局、搜索、主题和账号入口 |
| `src/router.ts` | 路由、菜单、图标及页面权限共用 pages 配置 |
| `src/domain.ts` | 业务类型、枚举、金额汇总、导入校验与示例数据 |
| `src/stores/admin.ts` | Pinia 状态、演示会话、统一变更与日志 |
| `src/services/database.ts` | 同步本地读写，存储键 swt.admin.v2 |
| `src/services/csv.ts`、`html.ts` | 表格转换、文件下载及 HTML 白名单 |
| `src/components/` | 图表、富文本、状态徽标、动态表单 |
| `src/views/` | 每个页面独立懒加载 |
| `tests/`、`e2e/` | 数据规则与用户流程测试 |

### 新增一个页面

在 `src/views` 创建 `Inventory.vue` 并在 `src/router.ts` 的 pages 数组中加入下列对象。在同一组的最后一项后插入即可沿用菜单分组，图标从 lucide-vue-next 引入。

```ts
{
  path: '/inventory',
  title: '库存管理',
  group: '业务管理',
  icon: ShoppingBag,
  permission: 'write',
  component: () => import('./views/Inventory.vue'),
}
```

未指定权限时，所有已进入演示的用户都能访问。管理员具有 admin、write、read，运营具有 write、read，访客只有 read。演示中的 read 包含业务导出。可以在 `domain.ts` 扩充动作枚举和角色映射，并在服务端独立执行相同的资源访问约束。

### 复用表单

从表单设计导出配置，保存为 `src/fields.json`。在 `src/` 下的页面中使用以下示例。字段 key 为稳定标识，label 只用于展示。保存到后端时建议按 key 保存值，同时记录表单版本。

```vue
<script setup lang="ts">
import SchemaForm from './components/SchemaForm.vue'
import type { Field } from './domain'
import schema from './fields.json'

const fields = schema as Field[]
function submit(values: Record<string, unknown>) {
  // 在这里调用自己的提交接口，成功后再清空表单。
  console.log(Object.keys(values))
}
</script>

<template>
  <SchemaForm :fields="fields" @submit="submit" />
</template>
```

`SchemaForm` 接受 disabled 控制只读，通过组件引用调用 reset()。选项字符串以中英文逗号分隔。必填开关需要开启，数字 0 可以通过必填校验。修改字段配置会清空试填值。

### 编辑器和上传

`RichEditor.vue` 通过 v-model 传递 HTML，工具栏的 tools 数组决定按钮和命令。示例图片限 500 KB 的 PNG、JPEG 或 WebP，使用 Data URL 内嵌。图片会同时占用草稿和业务数据空间。每个演示账号只有一份自动暂存，文章列表中的草稿可保存多篇。

接入文件服务时，在 insert 中使用 FormData 上传文件，得到受控资源地址后调用 `editor.value?.chain().focus().setImage({src:url}).run()`。同时处理粘贴图片、上传失败和取消。预览前保留 clean()，服务端也要校验文件和过滤 HTML。

## 替换本地数据

本项目未运行 API 服务。以下为建议接口，路径可按业务调整。当前 change() 为同步本地操作，直接把 save() 改成异步会让界面过早显示成功。

1. **先替换会话。** 删除默认管理员和自由切换身份的入口。路由首次进入前请求 `GET /api/me`，由服务器返回身份和权限。退出时使服务器会话失效。服务器对每次操作检查权限和数据归属。
2. **按模块拆分读写。** 在 services 中建立订单服务，用 Pinia 异步 action 管理加载、失败和重试。请求成功后更新本地列表，失败时保留用户输入。把分页、筛选、排序和导出交给后端处理。
3. **单独查询统计。** 客户和仪表盘目前基于全部本地订单计算。引入分页后，应使用独立聚合接口，防止仅统计当前页。
4. **将审计与校验移到服务器。** 使用服务器生成的主键、时间和操作人，批量导入在事务中执行。金额以分或精确小数存储。多用户编辑应检查版本冲突。

| 示例接口 | 约定 |
| --- | --- |
| GET /api/orders?page=1&size=20 | 返回 items 与 total |
| POST /api/orders | 保存订单，返回包含正式订单号的记录 |
| PATCH /api/orders/:id | 校验版本和可修改字段，返回新记录 |
| DELETE /api/orders/:id | 成功后重新查询列表 |
| GET /api/metrics?days=7 | 本期和上期汇总、每日序列及分类分布 |
| POST /api/uploads | 接收图片，返回 url |

下面是订单查询函数的最小示例。接口返回的 JSON 还需按实际业务结构校验。

```ts
import type { Order } from '../domain'

export async function listOrders(page: number, size: number, signal?: AbortSignal) {
  const query = new URLSearchParams({ page: String(page), size: String(size) })
  const response = await fetch('/api/orders?' + query, { signal, credentials: 'same-origin' })
  if (!response.ok) throw new Error('订单查询失败，HTTP ' + response.status)
  return (await response.json()) as { items: Order[]; total: number }
}
```

### 旧项目迁移

1.0 保留了 Vue 2、Element UI、Webpack 和 UEditor 的旧实现。2.0 的视图和状态管理已重写，旧页面不能直接覆盖新文件。迁移业务时先对齐字段、接口和权限，再将旧表格逻辑移动到订单页或新页面。UEditor 旧内容中的自定义标签、行内样式和历史图片地址需要在导入前单独检查。原来的静态 UE 目录、构建脚本和已编译 dist 文件无需复制。

### 从 UEditor 迁移到 Tiptap

[PR #23](https://github.com/suweiteng/vue2-management-platform/pull/23) 涉及 1.0 中随 UEditor 分发的 `static/UE/third-party/jquery-1.10.2.js`。这份文件独立于 npm 依赖，旧构建目录也有副本。2.0 的 `RichEditor.vue` 使用 Tiptap，无需引入这些脚本。

1. 移除旧入口中对 `static/UE/` 的导入和 `UEDITOR_HOME_URL` 配置。单独检查自定义插件对 `window.UE`、`window.jQuery` 的调用。
2. 备份原始 HTML 和图片。先迁移少量样本，对照 `src/services/html.ts` 的白名单检查预览。行内样式和表格结构不会保留，旧图片相对路径需要重新映射。
3. 将新版 `dist/` 发布到干净目录，避免覆盖部署时遗留旧脚本。切换前先核对用户上传的资源是否已独立保存。
4. 执行 `npm run build` 和 `npm run e2e -- e2e/editor-migration.spec.ts`。测试检查旧资源路径及版本标记，并在阻止旧脚本加载的情况下从 `#/editor` 新建文章、输入和预览正文。

### 验证编辑器顶栏（#21）

打开 `#/editor`，新建文章并输入数屏正文。滚动到文章中段，点击顶栏的全局搜索，再关闭弹窗。桌面和手机上都应能打开搜索并保留正文。修改编辑器或页面层级后，可在生产构建完成后运行 `npm run e2e -- e2e/editor-header.spec.ts` 复测。
