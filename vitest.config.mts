import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        test: {
          include: ['tests/**/*.test.ts'],
          exclude: ['tests/**/*.browser.test.ts', 'tests/react/**/*.test.ts', 'tests/vue/**/*.test.ts'],
          name: 'Node',
          environment: 'node',
        },
      },
      {
        extends: true,
        test: {
          include: ['tests/**/*.test.ts'],
          exclude: ['tests/**/*.node.test.ts', 'tests/react/**/*.test.ts', 'tests/vue/**/*.test.ts'],
          name: 'Browser',
          browser: {
            enabled: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
            headless: true,
            ui: false,
            screenshotFailures: false,
          },
        },
      },
      {
        extends: true,
        test: {
          include: ['tests/react/**/*.test.ts'],
          name: 'React',
          environment: 'jsdom',
        },
      },
      {
        extends: true,
        test: {
          include: ['tests/vue/**/*.test.ts'],
          name: 'Vue',
          environment: 'jsdom',
        },
      },
    ],
  },
})
