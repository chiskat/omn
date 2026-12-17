# `useMounted` <Badge type="tip" text="1.4.0" />

```typescript
import { useMounted } from 'omn/vue'
```

返回一个 `Ref<boolean>`，用于表示当前 Vue 组件是否已在客户端挂载。首次渲染（包括服务端渲染）时值为 `false`，组件挂载后变为 `true`。

在 Vue 模板中可以直接使用该 ref；在 JavaScript 或 TypeScript 中读取、判断其值时，需要通过 `.value` 访问。

## 示例

```vue
<script setup lang="ts">
import { useMounted } from 'omn/vue'

const isMounted = useMounted()

if (isMounted.value) {
  // 组件已经挂载
}
</script>

<template>
  <div v-if="isMounted">仅在客户端显示</div>
</template>
```

## API

```typescript
function useMounted(): Ref<boolean>
```

| 返回值类型     | 说明                                                      |
| -------------- | --------------------------------------------------------- |
| `Ref<boolean>` | 组件挂载前（包括服务端渲染）为 `false`，挂载后变为 `true` |
