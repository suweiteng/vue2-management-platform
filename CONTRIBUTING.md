# 参与 Vue 管理平台开发

欢迎提交可复现的问题、文档改进和代码。当前开发分支是 `master`，使用 Vue 3 和 TypeScript。报告旧版问题时请注明是 `1.0` 还是当前版本。

## 报告问题

先[搜索已有问题](https://github.com/suweiteng/vue2-management-platform/issues)。如未找到相同问题，请使用[报告 Bug 表单](https://github.com/suweiteng/vue2-management-platform/issues/new?template=bug_report.yml)，填写版本、运行环境、最短复现步骤、预期结果和实际结果。提交前请移除截图、日志和正文中的令牌、个人信息及业务数据。

## 从干净目录跑通第一个测试

准备 Git、Node.js 24 和 npm。在没有同名项目目录的位置执行以下命令。

```sh
git clone --branch master --single-branch https://github.com/suweiteng/vue2-management-platform.git
cd vue2-management-platform
npm ci
npm test -- -t "跨月日期使用本地日历"
```

看到 `1 passed` 即表示日期用例通过。其余用例显示跳过是因为指定了测试名称。这个用例位于 [tests/domain.test.ts](tests/domain.test.ts)，验证从 2024 年 3 月 1 日往前一天得到 2 月 29 日。它无需启动浏览器或后端。

## 选择一个改动

先查阅 [Issues](https://github.com/suweiteng/vue2-management-platform/issues) 和 [现有 PR](https://github.com/suweiteng/vue2-management-platform/pulls)，了解是否有人在处理相同问题。从最新的 `master` 创建分支，例如 `git switch -c fix/order-date`。

| 改动                 | 从哪里开始                                                 | 怎样验证                                                                          |
| -------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------- |
| 金额、日期或导入规则 | [业务规则](src/domain.ts)、[CSV 服务](src/services/csv.ts) | 在 [单元测试](tests/domain.test.ts) 中覆盖边界值和正常输入                        |
| 页面交互与角色权限   | [页面](src/views)、[路由](src/router.ts)                   | 运行 `npm run dev`，从头像切换角色，再参照 [浏览器测试](e2e/app.spec.ts) 编写用例 |
| 编辑器或表单复用     | [组件](src/components)、[接入指南](docs/integration.md)    | 验证输入、保存和重载，更新受影响的示例                                            |

修复问题时，先用最小步骤复现，再确认改动后的结果。演示数据按站点和端口存储，测试请使用虚构数据。复测初次访问时可开启新的无痕窗口。

## 提交前检查

在项目根目录运行完整检查。首次运行 Playwright 时需要安装 Chromium。

```sh
npm test
npm run build
npx playwright install chromium
npm run e2e
```

- `npm run build` 包含类型检查。浏览器测试读取构建产物，修改页面后请重新构建。
- Playwright 会自动启动预览服务。如果 4173 端口已有其他项目，先关闭该预览，避免测到旧页面。只复测编辑器顶栏时可运行 `npm run e2e -- e2e/editor-header.spec.ts`。
- 运行 `git status --short` 和 `git diff --cached` 检查准备提交的文件。请排除本地配置、密钥、个人信息及构建产物。

## 提交 Pull Request

若没有仓库写入权限，可在 GitHub 上 Fork 本项目，把自己的分支推送至 Fork，再向本仓库的 `master` 提交 PR。每次聚焦一个问题。下面的清单可以直接粘贴到 PR 描述中。

- 关联问题及影响范围
- 最小复现步骤、原有表现和预期结果
- 修改内容及兼容性影响
- 执行过的测试、结果及未验证项
- 涉及界面时附脱敏后的截图，注明屏幕宽度和使用角色
