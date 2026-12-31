# AGENTS.md

> `omn` 项目开发指南 - 为 AI 编程助手提供项目上下文和开发规范。

# 项目背景

这是 `omn` 源代码仓库，它将以 `omn` 作为包名发布到 npm，它是一个类似于 `lodash` 的工具函数包，也提供 React Hooks 和 Vue Hooks。

# 快速开始

## 开发环境

- Node.js 22
- 包管理器必须使用 pnpm
- 编辑器推荐使用 VSCode，要求安装前端开发常用的扩展

## 安装依赖

```bash
pnpm i
```

## 常用开发命令

```bash
pnpm build        # 打包编译
pnpm test         # 使用 Vitest 对所有源码进行测试
pnpm test <文件名> # 运行某个文件的测试用例
pnpm format       # 对 .ts 代码文件进行 Prettier 检查
pnpm lint         # 对 .ts 代码文件进行 ESLint 检查
pnpm check-types  # 对 .ts 代码文件进行 TypeScript 检查
pnpm docs:dev     # 启动 Vitepress 文档开发
pnpm docs:build   # 打包编译 Vitepress 文档
```

## 版本发布

本项目使用 [Changesets](https://changesets.dev) 管理版本号和 CHANGELOG，发布由 GitHub Actions 自动完成，`main` 分支为发布分支。

```bash
pnpm changeset               # 交互式创建 changeset，描述本次变更及其版本等级
pnpm changeset status        # 查看待发布版本
pnpm changeset pre enter rc  # 进入 rc 预发布模式
pnpm changeset pre exit      # 退出预发布模式，恢复正常版本
```

- 日常开发时，每个需要进入 CHANGELOG 的改动都应附带一个 changeset 文件，文件放在 `/.changeset` 下，随 PR 一起提交
- 推送或合并到 `main` 后，CI 会自动创建（或更新）名为 “发布新版本” 的 PR，合并该 PR 即完成 `npm publish`、打 Git tag 以及创建 GitHub Release
- 预发布模式下，自动 PR 会将版本号升为 `x.y.z-rc.N` 并发布到 npm 的 `rc` dist-tag；退出预发布后，自动 PR 会发布正式版
- 推送分支为 `main` 时，Changesets 需要读取 commit 信息生成 CHANGELOG 链接，因此本地手动执行 `pnpm version-packages` 前需要设置 `GITHUB_TOKEN` 环境变量

# 项目目录结构

```
omn/
├── docs/                     # Vitepress 根目录
│   └── .vitepress/           # Vitepress 配置目录
│       └── config.mts        # Vitepress 配置文件
├── skills/                   # 此仓库对外提供的所有 Agent Skills
│   └── how-to-use-omn/       # 此仓库对外提供的 Agent Skill - "how-to-use-omn"
├── src/                      # 源代码
│   ├── core/                 # 工具函数库（各函数的实现）
│   ├── react/                # React Hooks（各 Hooks 的实现）
│   ├── vue/                  # Vue Hooks（各 Hooks 的实现）
│   ├── shared/               # 共享内容
│   ├── index.ts              # 入口文件
│   ├── react.ts              # React 入口文件
│   └── vue.ts                # Vue 入口文件
├── tests/                    # 测试文件（结构与 src 对应）
├── .prettierrc               # Prettier 配置
├── eslint.config.mjs         # ESLint 配置
├── package.json              # 依赖与发布配置
├── pnpm-workspace.yaml       # pnpm 工作区配置
├── rollup.config.mjs         # Rollup 打包配置
├── tsconfig.json             # TypeScript 配置
└── vitest.config.mts         # Vitest 测试配置
```

# 开发规范

- 使用 TypeScript 开发，使用 Rollup 打包编译，使用 Vitest 运行测试，使用 Vitepress 生成文档
- 所有对外暴露的函数、参数（包括回调函数中的参数）、类型，都必须提供完整的 JSDoc 注释
- 如果 JSDoc 内容只有一行，则使用单行格式 `/** 注释内容 */`
- 文件名不得包含大写字母，通常使用 dash-case 命名
- 可以使用 `lodash-es` 中的函数，此项目已添加它作为依赖项并被打包进入源码
- 某一系列函数需要共享的通用代码，可命名为 `_模块名-helpers.ts`
- 跨子模块共享的通用代码，可放置于 `/src/shared` 中
- 所有对外暴露的函数，都必须有测试用例，测试用例要尽可能覆盖每种配置项
- 目录 `/tests` 下的测试用例文件，目录结构和 `/src` 下的源码需保持相同，文件名也相同，但测试文件额外添加 `.test` 后缀
- 所有 `.ts` 代码都需要通过 Prettier、ESLint、tsc 的检查
- 在 `/skills/how-to-use-omn/SKILL.md` 中包含所有函数的一句话介绍，新增或修改函数时，也需要更新这里的内容
- 新增或修改函数时，需要处理对应的文档、测试用例，不要遗漏
- 函数的参数如果是复杂的回调函数，将回调函数的类型单独定义并导出，同时给回调函数和参数添加 JSDoc
- 函数的配置项如果较复杂，则 JSDoc 需要添加 `@example` 示例
- 功能相近或互有关联的函数，则 JSDoc 需要添加 `@see`

# 文档规范

## 目录结构：

- 工具函数的文档位于 `/docs/guide` 目录下，**文档的文件名使用 dash-case 格式**
- 如果源码在 `/src/*` 目录下，则文档应在 `/docs/guide/*` 目录下
- 如果源码是 `/src` 目录的直接子级，则文档应在 `/docs/guide/common` 目录下
- 每次新增文档，都需要在 `/skills/how-to-use-omn/references` 中保持相同目录和文件名创建一个以**相对路径**指向原始文档符号链接

## 文档内容规范

首行必须是一级标题，表明函数的名称，以及添加到库中的版本号。

例如：

```markdown
# `asList` <Badge type="tip" text="1.0.0" />
```

这里的 `<Badge>` 是版本号。请注意，开发新函数时，minor 版号比当前版本号 +1，因为此项目确保新功能的加入只会在 minor 版本提升时发生。

---

然后是函数的导入语法，使用 `import` 格式。

例如：

````markdown
```typescript
import { asList } from 'omn'
```
````

这里只允许导入函数本体，相关配置项等不导入。

---

然后是一些函数的描述文本；有些需要着重强调的内容，请使用 Vitepress 的 “WARNING” 或 “TIP” 块。

---

然后是 “示例” 章节，使用二级标题，内容为函数的用法示例。可以参考函数源代码中 JSDoc 的 `@example` 部分，也可以原创一些贴近实际开发场景的例子。

例如：

````markdown
## 示例

```typescript
// 这部分内容是用法示例
```
````

如果这个函数的某个配置项有必要对照，则可以使用 Vitepress 的 `::: code-group` 代码组，把开启配置项和未开启配置项的两种代码放在组内，并利用 Vitepress 的高亮功能体现出二者区别。

---

然后是 “API” 章节，使用二级标题。

内容首先是函数签名和参数格式表格。

例如：

````markdown
## API

```typescript
function asList(input: T | T[] | ArrayLike<T>): T[]
```

| 参数    | 类型  | 默认值 | 说明 |
| ------- | ----- | ------ | ---- |
| `input` | `any` | -      | 输入 |
````

---

如果函数的返回值结构复杂，那么还需要加一个三级标题，名为 “返回值”，针对返回值的签名和字段格式再提供一个表格。

例如：

````markdown
### 返回值

```typescript
interface HighlightFragment {
  text: string
  highlight: boolean
}
```

| 字段        | 类型      | 说明               |
| ----------- | --------- | ------------------ |
| `text`      | `string`  | 字符串片段         |
| `highlight` | `boolean` | 是否匹配高亮关键词 |
````

---

如果函数有配置项，那么还需要加一个三级标题，名为 “配置项”，针对配置项的签名和字段格式再提供一个表格。

例如：

````markdown
### 配置项

```typescript
interface NoNullOptions {
  deep?: boolean
  ignoreFields?: string[]
}
```

| 字段           | 类型       | 默认值  | 说明                                   |
| -------------- | ---------- | ------- | -------------------------------------- |
| `deep`         | `boolean`  | `false` | 递归处理所有深层次字段                 |
| `ignoreFields` | `string[]` | -       | 跳过处理的字段名列表，支持深层字段名称 |
````
