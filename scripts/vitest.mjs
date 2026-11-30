// Runs Vitest from a cwd whose Windows drive letter is uppercase.
// With a lowercase drive (c:\...), Vitest loads two copies of its runner and every suite fails with
// "Cannot read properties of undefined (reading 'config')". On other platforms this is a plain passthrough.
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'

const cwd = process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase())
const bin = join(cwd, 'node_modules', 'vitest', 'vitest.mjs')
const result = spawnSync(process.execPath, [bin, ...process.argv.slice(2)], { cwd, stdio: 'inherit' })
process.exit(result.status ?? 1)
