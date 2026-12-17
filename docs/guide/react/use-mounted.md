# `useMounted` <Badge type="tip" text="1.4.0" />

```typescript
import { useMounted } from 'omn/react'
```

返回当前 React 组件是否已在浏览器中挂载。服务端渲染时返回 `false`，客户端渲染时返回 `true`；若为服务端渲染结果的水合，水合完成后会立即更新为 `true`。

常用于仅在客户端渲染的内容，避免服务端渲染与客户端首次渲染结果不一致。

## 示例

```tsx
function ClientOnlyContent() {
  const isMounted = useMounted()

  return isMounted ? <div>仅在客户端显示</div> : null
}
```

## API

```typescript
function useMounted(): boolean
```

| 返回值类型 | 说明                                                    |
| ---------- | ------------------------------------------------------- |
| `boolean`  | 服务端渲染时为 `false`，客户端渲染及水合完成后为 `true` |
