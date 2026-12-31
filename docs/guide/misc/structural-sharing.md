# `structuralSharing` <Badge type="tip" text="1.4.0" />

```typescript
import { structuralSharing } from 'omn'
```

实现 TanStack Query 的结构化共享（structural sharing）逻辑，提取自 `@tanstack/query-core` 的 `replaceEqualDeep`。

新旧数据深度相等时返回旧数据，否则返回新数据，并尽可能复用旧数据中相等的部分。与默认实现不同的是，可通过配置项 `isEqual` 覆写等值比较函数。

::: tip 为什么需要此函数
TanStack Query 默认使用严格全等比较 `===` 判断值是否相等，这会导致 `Date`、`Map`、`Set` 等对象实例每次都被视为不相等。

配合 SuperJSON、Prisma 等工具时，客户端反序列化得到的 `Date` 字段每次都是新实例，即使时间戳相同，默认的结构化共享也会导致对象引用永远变化，从而触发不必要的重新渲染。

此函数允许通过 `isEqual` 自定义比较逻辑，让这些对象的引用保持稳定。
:::

## 示例

作为 TanStack Query 的 `structuralSharing` 配置项使用，让 `Date` 时间戳相等的对象复用旧引用：

```typescript
import { QueryClient } from '@tanstack/react-query'
import { structuralSharing } from 'omn'

const isEqual = (a: unknown, b: unknown) => {
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime()
  }

  return a === b
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      structuralSharing: (oldData, newData) => structuralSharing(oldData, newData, { isEqual }),
    },
  },
})
```

也可以按单个查询配置：

```typescript
useQuery({
  queryKey: ['user', id],
  queryFn: fetchUser,
  structuralSharing: (oldData, newData) => structuralSharing(oldData, newData, { isEqual }),
})
```

对比默认比较与自定义比较：

::: code-group

```typescript [默认比较]
const prev = { id: 1, createdAt: new Date('2026-01-01') }
const next = { id: 1, createdAt: new Date('2026-01-01') }

structuralSharing(prev, next) === prev
// → false，Date 实例不同，被视为不相等
```

```typescript [自定义 isEqual]
const prev = { id: 1, createdAt: new Date('2026-01-01') }
const next = { id: 1, createdAt: new Date('2026-01-01') }

structuralSharing(prev, next, { isEqual }) === prev
// → true，Date 时间戳相等，复用旧对象
```

:::

仅复用相等的部分，变化的部分使用新值：

```typescript
const prev = { id: 1, createdAt: new Date('2026-01-01'), name: 'Ada' }
const next = { id: 1, createdAt: new Date('2026-01-01'), name: 'Grace' }

const result = structuralSharing(prev, next, { isEqual })

result.name // → 'Grace'
result.createdAt === prev.createdAt // → true
result === prev // → false
```

## API

```typescript
function structuralSharing<T>(prevData: unknown, newData: T, options?: StructuralSharingOptions): T
```

| 参数       | 类型                       | 默认值 | 说明         |
| ---------- | -------------------------- | ------ | ------------ |
| `prevData` | `unknown`                  | -      | 上一次的数据 |
| `newData`  | `T`                        | -      | 新的数据     |
| `options`  | `StructuralSharingOptions` | -      | 可选的配置项 |

返回与新数据深度相等时返回旧数据，否则返回复用旧数据中相等部分的新数据。

### 配置项

```typescript
interface StructuralSharingOptions {
  isEqual?: (a: unknown, b: unknown) => boolean
}
```

| 字段      | 类型                                  | 默认值              | 说明                                                 |
| --------- | ------------------------------------- | ------------------- | ---------------------------------------------------- |
| `isEqual` | `(a: unknown, b: unknown) => boolean` | `(a, b) => a === b` | 自定义等值比较函数，用于替代默认的严格全等比较 `===` |

`isEqual` 接收旧值 `a` 与新值 `b`：

- 返回 `true` 时视为两个值相等，将直接复用旧值；
- 返回 `false` 时按默认的结构共享逻辑继续处理。
