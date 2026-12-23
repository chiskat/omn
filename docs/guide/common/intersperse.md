# `intersperse` <Badge type="tip" text="1.4.0" />

```typescript
import { intersperse } from 'omn'
```

在数组的每两个相邻元素之间插入一个指定元素，返回新数组。

插入项也支持传入函数，函数会在每两个相邻元素之间调用，其中：

- 第一个参数 `index` 为当前插入位置左侧元素的索引号；
- 第二个参数为上下文对象，包含当前插入位置前的元素 `prev`、当前插入位置后的元素 `next`，以及插入成功后的新索引号 `newIndex`；
- 函数返回值作为该位置的插入元素。

此函是纯净的，不会修改原数组；当数组元素少于 2 个时，不会插入任何元素。

默认情况下，若插入元素为 `undefined` 或插入函数返回 `undefined`，会跳过该位置的插入；可通过配置项 `canSkip` 设为 `false` 来关闭此跳过功能。

::: tip 插入函数作为元素
函数形式的 `separator` 会被执行；如果需要插入函数本身作为元素，请使用 `() => fn` 包裹。
:::

## 示例

基础用法：

```typescript
intersperse([1, 2, 3], 0)
// → [1, 0, 2, 0, 3]

intersperse(['a', 'b', 'c'], '-')
// → ['a', '-', 'b', '-', 'c']
```

默认会跳过 `undefined` 的插入项：

```typescript
intersperse(['a', 'b'], undefined)
// → ['a', 'b']
// 这是默认情况

intersperse(['a', 'b'], undefined, { canSkip: false })
// → ['a', undefined, 'b']
// 设置 canSkip: false 后即可关闭跳过功能
```

使用函数形式的分隔符，按插入位置生成元素：

```typescript
intersperse(['a', 'b', 'c'], index => `-${index}-`)
// → ['a', '-0-', 'b', '-1-', 'c']
```

函数形式的分隔符，第二个参数为上下文对象，可获取当前插入位置前后的元素以及插入成功后的新索引号：

```typescript
intersperse([1, 2, 3], (index, { prev, next }) => `${prev}-${next}@${index}`)
// → [1, '1-2@0', 2, '2-3@1', 3]
// 通过 prev/next 分别获取插入位置左侧/右侧的元素

intersperse(['a', 'b', 'c', 'd'], (index, { newIndex }) => (index === 1 ? undefined : newIndex))
// → ['a', 1, 'b', 'c', 4, 'd']
// newIndex 为插入元素自身将得到的索引号
```

::: tip 提示
上下文对象的 `newIndex` 是 “若当前插入元素成功插入，它在结果数组中的索引号”，因此，当存在一些元素的插入被跳过时，该值会比 `index` 对应的位置更靠前。
:::

### React 列表分隔符

在多个元素之间插入分隔符组件时，建议使用函数形式，为每个插入位置生成独立的元素并设置独立的 `key`：

```tsx
function TagList() {
  return (
    <div>
      {intersperse(
        tags.map(tag => <Tag key={tag.id} tag={tag} />),
        index => (
          <Separator key={'separator-' + index} />
        )
      )}
    </div>
  )
}
```

## API

```typescript
function intersperse<T, S>(
  input: readonly T[],
  separator: S | ((index: number, context: IntersperseSeparatorContext<T>) => S),
  options?: IntersperseOptions
): (T | S)[]
```

| 参数        | 类型                                                                   | 默认值 | 说明                                                           |
| ----------- | ---------------------------------------------------------------------- | ------ | -------------------------------------------------------------- |
| `input`     | `T[]`                                                                  | -      | 输入数组                                                       |
| `separator` | `S \| ((index: number, context: IntersperseSeparatorContext<T>) => S)` | -      | 插入到每两个相邻元素之间的元素，或按插入位置生成插入元素的函数 |
| `options`   | `IntersperseOptions`                                                   | -      | 可选的配置项                                                   |

### `separator` 参数

函数签名：

```typescript
type SeparatorFn = (index: number, context: IntersperseSeparatorContext<T>) => S
```

| 参数      | 类型                          | 说明                               |
| --------- | ----------------------------- | ---------------------------------- |
| `index`   | `number`                      | 插入位置（左侧元素）在数组的索引号 |
| `context` | `IntersperseSeparatorContext` | 插入元素时的上下文信息             |

```typescript
interface IntersperseSeparatorContext<T> {
  prev: T
  next: T
  newIndex: number
}
```

| 字段       | 类型     | 说明                                             |
| ---------- | -------- | ------------------------------------------------ |
| `prev`     | `T`      | 当前插入位置前一个元素值                         |
| `next`     | `T`      | 当前插入位置后一个元素值                         |
| `newIndex` | `number` | 若当前插入元素成功插入，它在结果数组中的新索引号 |

### 配置项

```typescript
interface IntersperseOptions {
  canSkip?: boolean
}
```

| 字段      | 类型      | 默认值 | 说明                                                                       |
| --------- | --------- | ------ | -------------------------------------------------------------------------- |
| `canSkip` | `boolean` | `true` | 当插入元素为 `undefined` 时是否跳过该插入位置；设为 `false` 时关闭跳过功能 |
