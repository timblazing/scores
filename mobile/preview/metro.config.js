// The app's own Metro setup, with small browser stand-ins for the modules that only exist on iOS.
const path = require('node:path')
const config = require('../metro.config.js')

const standIn = (file) => ({ type: 'sourceFile', filePath: path.join(__dirname, 'stand-ins', file) })
const STAND_INS = {
  'expo-sqlite/kv-store': standIn('kv-store.js'),
  'expo-symbols': standIn('symbols.js'),
  '@expo/ui/swift-ui': standIn('swift-ui.js'),
  '@expo/ui/swift-ui/modifiers': standIn('swift-ui.js'),
}

config.resolver.resolveRequest = (context, name, platform) => STAND_INS[name] ?? context.resolveRequest(context, name, platform)
module.exports = config
