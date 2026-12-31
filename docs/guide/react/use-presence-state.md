# `usePresenceState` <Badge type="tip" text="1.4.0" />

```typescript
import { usePresenceState } from 'omn/react'
```

类似 `useState` 的布尔状态 Hook，但将状态拆分为 “挂载状态” 与 “过渡状态”，用于为即将挂载或卸载的 DOM 元素设置渐入/渐出过渡动效。

设置状态时：

- 设为 `true` 时，“挂载状态” 立即变为 `true` 使组件挂载，“过渡状态” 会通过 `requestAnimationFrame` 在动画帧内设为 `true`，使得渐入过渡得以生效；
- 设为 `false` 时，“挂载状态” 会等待给定的延迟毫秒数后设为 `false`，确保渐出过渡播放完毕，“过渡状态” 会立即设为 `false`。

默认使用 `requestAnimationFrame` 调度过渡状态更新；运行环境不存在该 API 时，会自动改用 `setTimeout` 代替。也可以通过 `customRaf` 配置项自定义帧调度函数。

::: warning 注意事项
配置项 `delay` 应与 CSS 过渡时长保持一致。
:::

## 示例

```tsx
function FadeBox() {
  const [state, setState, transitionState] = usePresenceState(false, { delay: 300 })

  return (
    <>
      <button onClick={() => setState(prev => !prev)}>切换</button>
      {state && (
        <div
          style={{
            opacity: transitionState ? 1 : 0,
            transition: 'opacity 300ms',
          }}
        >
          内容
        </div>
      )}
    </>
  )
}
```

## API

```typescript
function usePresenceState(
  initialState?: boolean | (() => boolean),
  options?: UsePresenceStateOptions
): [boolean, Dispatch<SetStateAction<boolean>>, boolean]
```

| 参数           | 类型                         | 默认值  | 说明                                             |
| -------------- | ---------------------------- | ------- | ------------------------------------------------ |
| `initialState` | `boolean \| (() => boolean)` | `false` | 初始状态，支持与 `useState` 一致的惰性初始化函数 |
| `options`      | `UsePresenceStateOptions`    | -       | 可选的配置项                                     |

### 返回值

返回值为三元组 `[state, setState, transitionState]`：

| 元素              | 类型                                | 说明                                       |
| ----------------- | ----------------------------------- | ------------------------------------------ |
| `state`           | `boolean`                           | 是否应挂载 DOM                             |
| `setState`        | `Dispatch<SetStateAction<boolean>>` | 更新状态，用法与 `useState` 的 setter 一致 |
| `transitionState` | `boolean`                           | 是否应应用可见样式，用于触发进入/退出过渡  |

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
