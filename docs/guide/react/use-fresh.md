# `useFresh` <Badge type="tip" text="1.4.0" />

```typescript
import { useFresh } from 'omn/react'
```

类似 `useMemo` 的记忆化 Hook，但会在特定时机重新计算结果值。

默认行为与 `useMemo` 一致：仅在依赖项变化时重新计算。通过配置项 `interval` 可开启定时重新计算；通过配置项 `revalidateOnFocus` 可控制在浏览器页面重新可见或窗口重新获得焦点时是否重新计算（默认关闭）。

## 示例

通过 `interval` 配置项定时重新计算，例如每秒刷新当前时间：

```tsx
function Clock() {
  const now = useFresh(() => Date.now(), [], { interval: 1000 }) // [!code highlight]

  return <span>{new Date(now).toLocaleTimeString()}</span>
}
```

开启 `revalidateOnFocus` 配置项后，页面重新可见时会重新计算：

::: code-group

```tsx [默认关闭]
function TokenViewer() {
  const token = useFresh(() => localStorage.getItem('token'), [])

  return <span>{token}</span>
}
```

```tsx [开启后]
function TokenViewer() {
  const token = useFresh(() => localStorage.getItem('token'), [], {
    revalidateOnFocus: true, // [!code highlight]
  })

  return <span>{token}</span>
}
```

:::

## API

```typescript
function useFresh<T>(factory: () => T, deps: any[], options?: UseFreshOptions): T
```

| 参数      | 类型              | 默认值 | 说明                               |
| --------- | ----------------- | ------ | ---------------------------------- |
| `factory` | `() => T`         | -      | 计算结果值的工厂函数               |
| `deps`    | `any[]`           | -      | 依赖项数组，任意一项变化时重新计算 |
| `options` | `UseFreshOptions` | -      | 可选的配置项                       |

返回最近一次计算的结果值，类型与 `factory` 的返回值类型一致。

### 配置项

```typescript
interface UseFreshOptions {
  interval?: number
  revalidateOnFocus?: boolean
}
```

| 字段                | 类型      | 默认值  | 说明                                                                  |
| ------------------- | --------- | ------- | --------------------------------------------------------------------- |
| `interval`          | `number`  | `0`     | 定时重新计算的时间间隔（毫秒），设置为 `0` 或省略则不启用定时重新计算 |
| `revalidateOnFocus` | `boolean` | `false` | 浏览器页面重新可见或窗口重新获得焦点时是否重新计算                    |
