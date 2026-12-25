# `autoName` <Badge type="tip" text="1.4.0" />

```typescript
import { autoName, type AutoNameChecker, type AutoNameFormatter } from 'omn'
```

为文件、项目等命名时，如果重名则自动添加后缀，例如 “新建文件夹(1)”。

若输入名称尚未被占用，则直接返回原名称；若已被占用，则默认在名称后依次追加 `(1)`、`(2)` 等编号并重试，也可以使用自定义函数重命名；重命名后继续查询，直到查询函数返回 `false`（表示未被占用）为止。

当查询函数一次能获取多个相近的已占用名称时，可以返回 `string[]` 替代布尔值，表示这些名称均已被占用：数组包含当前名称时视为已被占用，同时数组中的名称会被记录下来，后续尝试命中这些名称时将直接跳过，不再调用查询函数。

::: tip 返回数组时的终止条件
查询函数如果返回 `string[]`，其中包含输入名称时，视为 “已被占用”；其中不包含输入名称时，视为 “未被占用”。
:::

当查询函数可以获知后续可用的起始编号时，还可以返回 `number` 替代布尔值：表示当前名称已被占用，同时后续从该数字开始尝试编号，之前的编号全部跳过。

::: tip 返回数字时的终止条件
返回数值如果小于当前正在尝试的编号，则视同返回 `true`；也就是说，必须有某次运行返回 `false` 才会终止。
:::

## 示例

基础用法：

```typescript
const names = ['未命名']

await autoName('未命名', name => names.includes(name))
// → '未命名(1)'

await autoName('报告', name => names.includes(name))
// → '报告'
```

已有多个重名时，会持续尝试直到找到可用名称：

```typescript
const names = ['未命名', '未命名(1)', '未命名(2)']

await autoName('未命名', name => names.includes(name))
// → '未命名(3)'
```

自定义格式化函数，生成后缀或前缀：

```typescript
const names = ['a', 'a-1']

await autoName(
  'a',
  name => names.includes(name),
  (input, index) => `${input}-${index}`
)
// → 'a-2'
```

查询函数返回相近的已占用名称列表时，会直接跳过其中的名称：

```typescript
const names = ['未命名', '未命名(1)']

await autoName('未命名', () => names)
// → '未命名(2)'
// 尝试 “未命名(1)” 时直接跳过，不调用查询函数
```

查询函数返回数字时，后续从该数字开始尝试编号：

```typescript
await autoName('未命名', name => (name === '未命名' ? 5 : false))
// → '未命名(5)'
// 尝试 “未命名(1)” ~ “未命名(4)” 的步骤被直接跳过
```

---

**使用配置项：**

配置起始编号：

```typescript
const names = ['a', 'a(10)']

await autoName('a', name => names.includes(name), undefined, { start: 10 })
// → 'a(11)'
```

未重名时也强制添加编号：

```typescript
await autoName('a', () => false, undefined, { force: true })
// → 'a(1)'

await autoName('a', () => false, undefined, { force: true, start: 0 })
// → 'a(0)'
```

## API

```typescript
function autoName(
  input: string,
  isNameTaken: AutoNameChecker,
  formatter?: AutoNameFormatter,
  options?: AutoNameOptions
): Promise<string>
```

| 参数          | 类型                                                                         | 默认值                          | 说明                                                                                             |
| ------------- | ---------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------ |
| `input`       | `string`                                                                     | -                               | 用户输入的名称                                                                                   |
| `isNameTaken` | `(name: string, index?: number) => boolean \| number \| string[] \| Promise` | -                               | 查询名称是否已被占用的函数，返回 `true` 表示已被占用，也可返回相近的已占用名称列表或后续起始编号 |
| `formatter`   | `(input: string, index: number) => string \| Promise<string>`                | 返回 `` `${input}(${index})` `` | 用于生成候选名称的函数，默认为在原始输入后添加 `(编号)`                                          |
| `options`     | `AutoNameOptions`                                                            | -                               | 可选的配置项                                                                                     |

### `isNameTaken` 回调

函数签名：

```typescript
type AutoNameChecker = (
  name: string,
  index?: number
) => boolean | number | string[] | Promise<boolean | number | string[]>
```

| 参数    | 类型     | 说明                                               |
| ------- | -------- | -------------------------------------------------- |
| `name`  | `string` | 待查询的名称，可能是原名称或格式化后的候选名称     |
| `index` | `number` | 当前已添加的序号，检查用户原始输入时为 `undefined` |

返回值：

- 返回 `false`：当前名称未被占用，将使用此名称；
- 返回 `true`：当前名称已被占用；
- 返回 `number`：当前名称已被占用，且后续从该数字开始尝试编号，之前的编号全部跳过；若该数字小于 `start`，或不大于当前正在检查的编号，则忽略该数字并按 `true` 处理；
- 返回 `string[]`：相近的已占用名称列表，**数组包含当前名称时视为已被占用**；数组中的名称会被记录，后续尝试命中时将直接跳过，不再调用查询函数；**输入不包含当前名称则表示当前名称未被占用**。

### `formatter` 回调

函数签名：

```typescript
type AutoNameFormatter = (input: string, index: number) => string | Promise<string>
```

| 参数    | 类型     | 说明                            |
| ------- | -------- | ------------------------------- |
| `input` | `string` | 用户原始输入的名称              |
| `index` | `number` | 当前尝试的编号，默认从 `1` 开始 |

### 配置项

```typescript
interface AutoNameOptions {
  start?: number
  force?: boolean
}
```

| 字段    | 类型      | 默认值  | 说明                                             |
| ------- | --------- | ------- | ------------------------------------------------ |
| `start` | `number`  | `1`     | 重名需要编号时的起始编号                         |
| `force` | `boolean` | `false` | 开启后，即使名称未重名也强制执行格式化并添加编号 |
