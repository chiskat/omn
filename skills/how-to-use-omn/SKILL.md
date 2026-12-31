---
name: how-to-use-omn
description: omn 是一个 JavaScript 工具函数合集以及 React/Vue Hooks 合集。它可以：组装/遍历/转换树形结构数据；管理以日/周/月为周期的函数触发；处理字符串/对象/FormData；等待/轮询/重试。还有很多独特的工具函数。
license: MIT
---

# 简介

`omn` 是一个提供独特和实用工具函数的 npm 库——就像 `lodash`、`ramda` 等库一样，但它提供了独一无二的功能，还为 React 或 Vue 开发者提供多种 Hook 工具。

`omn` 同时提供 ES Module、CommonJS、UMD 格式的导出，自带 TypeScript 类型定义和完善的 JSDoc 文档，无副作用且支持 TreeShaking。

# 安装

```bash
npm add omn
```

# 函数列表

## 通用

- [`asList`](./references/common/as-list.md): 将非数组的输入转为数组，适合处理函数的参数
- [`autoName`](./references/common/auto-name.md): 找到不重名的名称，重名时自动追加尾缀并重试，例如 “新建文件夹(1)”
- [`highlightSplit`](./references/common/highlight-split.md): 处理文本关键字高亮，按高亮与否切分为片段对象
- [`intersperse`](./references/common/intersperse.md): 在数组的每两个相邻元素之间插元素，支持函数按位置生成或跳过
- [`isEnvOn`](./references/common/is-env-on.md): 判断环境变量是否开启，支持严格模式及 Zod 4 的 `z.stringbool()` 兼容规则
- [`noNull`](./references/common/no-null.md): 从对象里浅层或深层移除所有 `null` 字段，可避免解构赋默认值失败
- [`result`](./references/common/result.md): 将函数输入转为结果值，适合处理函数的参数
- [`retry`](./references/common/retry.md): 在满足给定条件前不断重试或轮询，可指定超时/次数/报错的限制
- [`shallow`](./references/common/shallow.md): 返回对象的浅拷贝，但仅在指定深度范围内保留浅层非嵌套对象的字段，排除嵌套对象的字段
- [`sleep`](./references/common/sleep.md): 等待，一般用于模拟数据请求等耗时操作

## FormData

- [`fromFormData`](./references/form-data/from-form-data.md): 与 `toFormData` 配套使用，将其生成的 `FormData` 还原为对象，保留原始结构和数据
- [`isContainsFile`](./references/form-data/is-contains-file.md): 判断输入对象中是否包含文件
- [`toFormData`](./references/form-data/to-form-data.md): 将可能包含文件属性的对象转为 `FormData`，传输后可通过 `fromFormData` 还原回来

## 周期触发

- [`daily`](./references/regular/daily.md): 仅浏览器可用，每日只会触发一次回调，可自定义何时重置
- [`monthly`](./references/regular/monthly.md): 仅浏览器可用，每月只会触发一次回调，可自定义何时重置
- [`regular`](./references/regular/regular.md): 自定义是否触发以及存储触发记录
- [`weekly`](./references/regular/weekly.md): 仅浏览器可用，每周只会触发一次回调，可自定义何时重置

## 文本

- [`encodeURIComponentFixed`](./references/text/encode-uri-component-fixed.md): 可以将 `!'()*` 转码
- [`formatPhoneNumber`](./references/text/format-phone-number.md): 格式化手机号码，例如用星号掩藏，或添加横杠
- [`lengthOfEn`](./references/text/length-of-en.md): 判断字符串长度，但中日韩（CJK）字符当做 2 个长度
- [`tagTemplate`](./references/text/tag-template.md): 保留缩进的同时移除多行文本开头和结尾的空格
- [`toEndsWith`](./references/text/to-ends-with.md): 确保字符串的尾缀，没有则加上
- [`toStartsWith`](./references/text/to-starts-with.md): 确保字符串的前缀，没有则加上
- [`truncate`](./references/text/truncate.md): 如果输入字符串超出指定长度，则截断并添加省略提示语

## 树形结构

- [`listToTree`](./references/tree/list-to-tree.md): 将数组组装成树结构
- [`mapTree`](./references/tree/map-tree.md): 对树结构的每个节点执行转换
- [`traverseTree`](./references/tree/traverse-tree.md): 遍历树结构的每个节点

## React

- [`useFresh`](./references/react/use-fresh.md): 类似 `useMemo`，但可被定时或窗口重新可见时自动重新计算
- [`useMounted`](./references/react/use-mounted.md): 当前组件是否已被挂载到客户端
- [`usePresenceState`](./references/react/use-presence-state.md): 拆分挂载状态与过渡状态的 `useState`，配合延迟实现 DOM 渐入/渐出过渡动效

## Vue

- [`useFresh`](./references/vue/use-fresh.md): 类似 `computed`，但可被定时或窗口重新可见时自动重新计算
- [`useMounted`](./references/vue/use-mounted.md): 当前组件是否已被挂载到客户端
- [`usePresenceState`](./references/vue/use-presence-state.md): 从布尔值来源派生出组件状态与过渡状态，配合延迟实现 DOM 渐入/渐出过渡动效

## 杂项

- [`structuralSharing`](./references/misc/structural-sharing.md): 实现 TanStack Query 的结构化共享，允许覆写等值比较函数，让 `Date` 等对象的引用保持稳定

## 其它

- [`OmnError`](./references/shared/omn-error.md): 可用于判断某错误对象是否由 `omn` 抛出
