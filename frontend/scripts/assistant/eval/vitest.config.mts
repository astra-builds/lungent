import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  test: { environment: 'node', include: ['scripts/assistant/eval/run.eval.ts'], testTimeout: 1_800_000 },
  resolve: { alias: { '@': path.resolve(process.cwd(), './src') } },
})
