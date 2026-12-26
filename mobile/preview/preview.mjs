// Shows the iPhone app's real screens in a browser, without a simulator: npm run preview [port]
// Bundles the app once into .expo/preview, then only serves files. Run it again after a change; Ctrl-C stops it.
import { spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'

const mobile = path.join(import.meta.dirname, '..')
const out = path.join(mobile, '.expo/preview')
const port = Number(process.argv[2] ?? 8099)

// Two workers, so bundling leaves the computer usable. Without the TypeScript setup Expo leaves tsconfig.json alone.
const { status } = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', out, '--max-workers', '2'], {
  cwd: mobile,
  stdio: 'inherit',
  env: { ...process.env, EXPO_OVERRIDE_METRO_CONFIG: path.join(import.meta.dirname, 'metro.config.js'), EXPO_NO_TYPESCRIPT_SETUP: '1', EXPO_NO_TELEMETRY: '1' },
})
if (status !== 0) process.exit(status ?? 1)

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.json': 'application/json' }
createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost')
  const file = path.join(out, path.normalize(decodeURIComponent(pathname)))
  const type = TYPES[path.extname(file)]
  try {
    // Anything that isn't a file is one of the app's screens.
    const body = await readFile(type ? file : path.join(out, 'index.html'))
    res.writeHead(200, { 'Content-Type': type ?? 'text/html' }).end(body)
  } catch {
    res.writeHead(404).end()
  }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`))
