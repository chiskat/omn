# `useFresh` <Badge type="tip" text="1.4.0" />

```typescript
import { useFresh } from 'omn/vue'
```

类似 `computed` 的记忆化 Hook，但会在特定时机重新计算结果值。

默认行为与 `computed` 一致，会自动追踪 `getter` 中使用的响应式依赖，仅在其变化时重新计算。通过配置项 `interval` 可开启定时重新计算；通过配置项 `revalidateOnFocus` 可控制在浏览器页面重新可见或窗口重新获得焦点时是否重新计算。

返回值是只读的 `ComputedRef`，在 Vue 模板中可以直接使用该 ref；在 JavaScript 中读取时，需要通过 `.value` 访问。

## 示例

通过 `interval` 配置项定时重新计算，例如每秒刷新当前时间：

```vue
<script setup lang="ts">
import { useFresh } from 'omn/vue'

const now = useFresh(() => Date.now(), { interval: 1000 }) // [!code highlight]
</script>

<template>
  <span>{{ new Date(now).toLocaleTimeString() }}</span>
</template>
```

开启 `revalidateOnFocus` 配置项后，页面重新可见时会重新计算：

::: code-group

```vue [默认关闭]
<script setup lang="ts">
import { useFresh } from 'omn/vue'

const token = useFresh(() => localStorage.getItem('token'))
</script>

<template>
  <span>{{ token }}</span>
</template>
```

```vue [开启后]
<script setup lang="ts">
import { useFresh } from 'omn/vue'

const token = useFresh(() => localStorage.getItem('token'), {
  revalidateOnFocus: true, // [!code highlight]
})
</script>

<template>
  <span>{{ token }}</span>
</template>
```

:::

## API

```typescript
function useFresh<T>(getter: () => T, options?: UseFreshOptions): ComputedRef<T>
```

| 参数      | 类型              | 默认值 | 说明             |
| --------- | ----------------- | ------ | ---------------- |
| `getter`  | `() => T`         | -      | 计算结果值的函数 |
| `options` | `UseFreshOptions` | -      | 可选的配置项     |

返回计算结果的只读 `ComputedRef`，类型与 `getter` 的返回值类型一致。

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
