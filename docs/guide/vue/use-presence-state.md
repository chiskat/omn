# `usePresenceState` <Badge type="tip" text="1.4.0" />

```typescript
import { usePresenceState } from 'omn/vue'
```

::: tip 最佳实践
Vue 内置了 `<Transition>` 与 `<TransitionGroup>` 组件，绝大多数渐入/渐出过渡动效可以直接用它们实现，**不需要**使用此函数。

此函数适用于需要手动控制过渡状态，或无法直接使用内置组件的场景。
:::

监听一个布尔状态来源（支持布尔值、布尔 `Ref` 或返回布尔值的函数），返回拆分为 “组件状态” 与 “过渡状态” 的两个只读状态，用于为即将挂载或卸载的 DOM 元素设置渐入/渐出过渡动效。

状态来源变化时：

- 变为 `true` 时，“组件状态” 立即变为 `true` 使组件挂载，“过渡状态” 会通过 `requestAnimationFrame` 在动画帧内设为 `true`，使得渐入过渡得以生效；
- 变为 `false` 时，“组件状态” 会等待给定的延迟毫秒数后设为 `false`，确保渐出过渡播放完毕，“过渡状态” 会立即设为 `false`。

默认使用 `requestAnimationFrame` 调度过渡状态更新；运行环境不存在该 API 时，会自动改用 `setTimeout` 代替。也可以通过 `customRaf` 配置项自定义帧调度函数。

::: warning 注意事项
配置项 `delay` 应与 CSS 过渡时长保持一致。
:::

## 示例

```vue
<script setup lang="ts">
import { usePresenceState } from 'omn/vue'
import { ref } from 'vue'

const visible = ref(false)
const { state, transitionState } = usePresenceState(visible, { delay: 300 })
</script>

<template>
  <button @click="visible = !visible">切换</button>
  <div v-if="state" :style="{ opacity: transitionState ? 1 : 0, transition: 'opacity 300ms' }">内容</div>
</template>
```

---

如果只是实现同样的渐入/渐出过渡，使用 Vue 内置的 `<Transition>` 组件即可，无需引入此函数：

```vue
<script setup lang="ts">
import { ref } from 'vue'

const visible = ref(false)
</script>

<template>
  <button @click="visible = !visible">切换</button>
  <Transition name="fade">
    <div v-if="visible">内容</div>
  </Transition>
</template>

<style>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 300ms;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
```

## API

```typescript
function usePresenceState(source: PresenceStateSource, options?: UsePresenceStateOptions): UsePresenceStateReturn
```

| 参数      | 类型                      | 默认值 | 说明                                                |
| --------- | ------------------------- | ------ | --------------------------------------------------- |
| `source`  | `PresenceStateSource`     | -      | 状态来源，支持布尔值、布尔 `Ref` 或返回布尔值的函数 |
| `options` | `UsePresenceStateOptions` | -      | 可选的配置项                                        |

### 返回值

```typescript
interface UsePresenceStateReturn {
  state: ComputedRef<boolean>
  transitionState: ComputedRef<boolean>
}
```

| 字段              | 类型                   | 说明                                                |
| ----------------- | ---------------------- | --------------------------------------------------- |
| `state`           | `ComputedRef<boolean>` | 组件状态：是否应挂载 DOM                            |
| `transitionState` | `ComputedRef<boolean>` | 过渡状态：是否应应用可见样式，用于触发进入/退出过渡 |

### 配置项

```typescript
interface UsePresenceStateOptions {
  delay?: number
  customRaf?: (callback: () => void) => () => void
}
```

| 字段        | 类型                                   | 默认值 | 说明                                                                                              |
| ----------- | -------------------------------------- | ------ | ------------------------------------------------------------------------------------------------- |
| `delay`     | `number`                               | `0`    | 退出时延迟卸载的时长（毫秒），应与 CSS 过渡时长一致                                               |
| `customRaf` | `(callback: () => void) => () => void` | -      | 自定义帧调度函数，用于替代 `requestAnimationFrame`；环境不存在该 API 时默认使用 `setTimeout` 代替 |

`customRaf` 接收一个需要在下一帧执行的回调函数，并需返回用于取消本次调度的函数：

```typescript
const customRaf = (callback: () => void) => {
  const id = setTimeout(callback, 100)
  return () => clearTimeout(id)
}
```
