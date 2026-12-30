import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import commonjs from '@rollup/plugin-commonjs'
import json from '@rollup/plugin-json'
import { nodeResolve } from '@rollup/plugin-node-resolve'
import terser from '@rollup/plugin-terser'
import typescript from '@rollup/plugin-typescript'
import { defineConfig } from 'rollup'
import del from 'rollup-plugin-delete'
import { dts } from 'rollup-plugin-dts'

const pkg = JSON.parse(readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf-8'))

const banner = `/*!
 * ${pkg.name} v${pkg.version}
 * (c) 2024-present ${pkg.author}
 * Released under the ${pkg.license} License.
 * ${pkg.homepage}
 */`

export default defineConfig([
  {
    input: 'src/index.ts',
    output: { file: 'dist/index.d.ts', format: 'es', banner },
    plugins: [del({ targets: './dist/*' }), dts()],
  },
  {
    input: 'src/index.ts',
    output: [
      { format: 'cjs', file: './dist/index.cjs.js', banner },
      { format: 'es', file: './dist/index.esm.js', banner },
    ],
    plugins: [typescript({ declaration: false }), nodeResolve(), json(), commonjs()],
  },
  {
    input: 'src/index.ts',
    output: { format: 'umd', file: './dist/index.umd.js', extend: true, name: 'omn', banner },
    plugins: [typescript({ declaration: false }), nodeResolve(), json(), commonjs(), terser()],
  },

  {
    input: 'src/react.ts',
    output: { file: 'dist/react.d.ts', format: 'es', banner },
    plugins: [dts({ compilerOptions: { preserveSymlinks: false } })],
  },
  {
    input: 'src/vue.ts',
    output: { file: 'dist/vue.d.ts', format: 'es', banner },
    plugins: [dts({ compilerOptions: { preserveSymlinks: false } })],
  },
  {
    input: 'src/react.ts',
    external: ['react'],
    output: [
      { format: 'cjs', file: './dist/react.cjs.js', banner },
      { format: 'es', file: './dist/react.esm.js', banner },
    ],
    plugins: [typescript({ declaration: false }), nodeResolve(), json(), commonjs()],
  },
  {
    input: 'src/vue.ts',
    external: ['vue'],
    output: [
      { format: 'cjs', file: './dist/vue.cjs.js', banner },
      { format: 'es', file: './dist/vue.esm.js', banner },
    ],
    plugins: [typescript({ declaration: false }), nodeResolve(), json(), commonjs()],
  },
])
