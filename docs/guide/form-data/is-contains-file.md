# `isContainsFile` <Badge type="tip" text="1.4.0" />

```typescript
import { isContainsFile } from 'omn'
```

判断输入中是否包含 `File` 或 `Blob`，会递归检查数组和普通对象中的所有嵌套字段。

常用于在调用 `toFormData` 之前，判断对象中是否存在需要特殊处理的文件字段。

::: tip 提示
输入本身是 `File` 或 `Blob` 时直接返回 `true`。

仅会递归检查数组和普通对象；`Date`、`Map`、`Set` 以及类实例等非普通对象不会被递归检查。
:::

## 示例

```typescript
isContainsFile(new File([''], 'notes.txt'))
// → true

isContainsFile({ name: 'Ada', avatar: new File([''], 'avatar.png') })
// → true

isContainsFile({ attachments: [{ preview: new Blob(['data']) }] })
// → true

isContainsFile({ name: 'Ada', tags: ['math', 'code'] })
// → false

isContainsFile(null)
// → false
```

## API

```typescript
function isContainsFile(input: any): boolean
```

| 参数    | 类型  | 默认值 | 说明     |
| ------- | ----- | ------ | -------- |
| `input` | `any` | -      | 任意输入 |
