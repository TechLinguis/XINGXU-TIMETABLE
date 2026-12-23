import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const cliPath = path.join(rootDir, 'node_modules', '@dcloudio', 'vite-plugin-uni', 'bin', 'uni.js')

const args = process.argv.slice(2)
const child = spawn(process.execPath, [cliPath, ...args], {
  cwd: rootDir,
  stdio: 'inherit',
  env: {
    ...process.env,
    UNI_INPUT_DIR: rootDir
  }
})

child.on('exit', (code) => {
  process.exit(code === null ? 0 : code)
})
