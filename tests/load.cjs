// Loads a TypeScript module with Node's own type stripping (Node 22.18+), so the tests need no packages installed.
const { statSync } = require('node:fs')
const { registerHooks } = require('node:module')
const { pathToFileURL } = require('node:url')

const isFile = (url) => statSync(url, { throwIfNoEntry: false })?.isFile()
const entries = new Map()

registerHooks({
  resolve(name, context, next) {
    if (entries.has(name)) return { url: name, format: 'module', shortCircuit: true }
    // Only touch imports that started in load(). `?copy=` on the importer says which copy they belong to.
    const from = context.parentURL ?? ''
    const copy = new URL(name, from || 'file:///').search || (from && new URL(from).search)
    if (!copy || !/^(\.|file:)/.test(name)) return next(name, context)
    const base = new URL(name, from)
    base.search = ''
    // The app's imports have no extension.
    const target = ['', '.ts', '.tsx'].map((ext) => new URL(base + ext)).find(isFile)
    if (!target) throw new Error(`Cannot resolve ${name} from ${from}`)
    return { url: target + copy, format: 'module-typescript', shortCircuit: true }
  },
  load: (url, context, next) => (entries.has(url) ? { source: entries.get(url), format: 'module', shortCircuit: true } : next(url, context)),
})

let copies = 0
/** Modules loaded with the same `cache` share one copy of everything they import. Without it, each load gets its own. */
function load(file, cache = new Map()) {
  if (!cache.has('copy')) cache.set('copy', ++copies)
  // require() keeps one module per file, whatever the URL's query. A one-line entry with its own name gets around that.
  const entry = `file:///load-${entries.size}.mjs`
  entries.set(entry, `export * from '${pathToFileURL(file)}?copy=${cache.get('copy')}'`)
  return require(entry)
}
module.exports = { load }
