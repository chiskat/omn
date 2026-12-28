# `truncate` <Badge type="tip" text="1.4.0" />

```typescript
import { truncate } from 'omn'
```

如果输入字符串超出指定长度，则按需截断，生成并附加省略提示语。

输入字符串的长度不超过截断长度时原样返回。因为提示语中的字数可能出现进位等情况，截断动作可能会执行多次；此函数只能确保输出不会超出给定长度，但不确保一定能等于给定长度。

默认使用 `.length` 计算长度；可通过 `measure` 配置项自定义长度计算函数，例如配合 [`lengthOfEn`](./length-of-en.md) 将中日韩字符按 2 个长度计算。

::: tip 极端情况
如果即使截断后的文本为空，格式化结果仍然超出截断长度，则会忽略格式化函数，直接返回原文按截断长度截取后的文本。
:::

## 示例

基础用法：

```typescript
truncate('Hello, world!', 8, (text, truncated) => `${text}...`)
// → 'Hello...'
```

格式化函数可以接收截断后的文本、已截断的字数和原始总字数：

```typescript
truncate('这是一段很长的文本内容，需要被截断显示', 18, (text, truncated) => `${text}... (已省略 ${truncated} 个字符)`)
// → '这是... (已省略 17 个字符)'
```

由于格式化结果的长度会变化，函数会多次尝试以找到最佳截断位置：

```typescript
truncate('abcdefghijklmnop', 10, (text, truncated) => `${text}(${truncated})`)
// → 'abcdefg(9)'

// 尝试 'abcdefgh(8)' 时结果为 'abcdefgh(8)'，长度为 11，超出 10；
// 回退一位后 'abcdefg(9)' 长度为 10，恰好满足
```

配合 `lengthOfEn` 按中日韩字符占 2 个长度计算：

```typescript
truncate('你好世界', 7, (text, truncated) => `${text}...`, { measure: lengthOfEn })
// → '你好...'

// 长度 2(你) + 2(好) + 3(...) = 7
```

## API

```typescript
function truncate(input: string, length: number, formatter: TruncateFormatter, options?: TruncateOptions): string
```

| 参数        | 类型                | 默认值 | 说明                         |
| ----------- | ------------------- | ------ | ---------------------------- |
| `input`     | `string`            | -      | 字符串输入                   |
| `length`    | `number`            | -      | 截断长度，必须为非负有限整数 |
| `formatter` | `TruncateFormatter` | -      | 格式化函数，生成最终文本     |
| `options`   | `TruncateOptions`   | -      | 可选的配置项                 |

### `formatter` 回调

函数签名：

```typescript
type TruncateFormatter = (text: string, truncated: number, total: number) => string
```

| 参数        | 类型     | 说明                                 |
| ----------- | -------- | ------------------------------------ |
| `text`      | `string` | 截断后的文本，即原始输入的前缀       |
| `truncated` | `number` | 已截断的字数，按长度计算函数计算     |
| `total`     | `number` | 原始输入的总字数，按长度计算函数计算 |

### 配置项

```typescript
interface TruncateOptions {
  measure?: (text: string) => number
}
```

| 字段      | 类型                       | 默认值                | 说明               |
| --------- | -------------------------- | --------------------- | ------------------ |
| `measure` | `(text: string) => number` | `text => text.length` | 自定义长度计算函数 |
