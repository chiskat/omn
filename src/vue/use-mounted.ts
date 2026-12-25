import { onMounted, ref } from 'vue'

/**
 * 返回当前组件是否已在浏览器中挂载
 *
 * @returns 当前组件是否已挂载的 ref 布尔值
 * @example
 * ```vue
 * <script setup lang="ts">
 * const isMounted = useMounted()
 * </script>
 *
 * <template>
 *   <ClientOnlyComponent v-if="isMounted" />
 * </template>
 * ```
 */
export function useMounted() {
  const isMounted = ref(false)

  onMounted(() => {
    isMounted.value = true
  })

  return isMounted
}
