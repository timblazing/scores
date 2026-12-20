// Loads a TypeScript module and its relative .ts imports with mobile's TypeScript compiler.
const ts = require('../mobile/node_modules/typescript')
const fs = require('node:fs')
const Module = require('node:module')
const path = require('node:path')

function load(file, cache = new Map()) {
  const filename = path.resolve(file)
  if (cache.has(filename)) return cache.get(filename).exports
  const mod = new Module(filename)
  mod.filename = filename
  cache.set(filename, mod)
  mod.require = (name) => {
    if (!name.startsWith('.')) return require(name)
    const base = path.resolve(path.dirname(filename), name)
    const target = [base, `${base}.ts`, `${base}.tsx`].find((f) => fs.existsSync(f) && fs.statSync(f).isFile())
    if (!target) throw new Error(`Cannot resolve ${name} from ${filename}`)
    return load(target, cache)
  }
  const out = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } })
  mod._compile(out.outputText, filename)
  return mod.exports
}
module.exports = { load }
