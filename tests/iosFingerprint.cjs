const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

async function main() {
  const { nativeFingerprint } = await import(
    pathToFileURL(path.resolve(__dirname, '../mobile/scripts/native-fingerprint.mjs')).href
  );

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scores-ios-fp-'));
  try {
    const mob = path.join(tmp, 'mobile');
    fs.mkdirSync(path.join(mob, 'assets'), { recursive: true });
    fs.writeFileSync(
      path.join(mob, 'app.json'),
      JSON.stringify({
        expo: {
          name: 'Scores',
          version: '1.6.0',
          ios: { bundleIdentifier: 'dev.blasingame.scores', buildNumber: '15' },
          plugins: ['expo-router'],
        },
      }),
    );
    fs.writeFileSync(path.join(mob, 'package.json'), '{"name":"scores-mobile","dependencies":{"expo":"1.0.0"}}');
    fs.writeFileSync(path.join(mob, 'package-lock.json'), '{"lockfileVersion":3}');
    fs.writeFileSync(path.join(mob, 'assets/icon.png'), Buffer.from([1, 2, 3, 4]));

    const base = nativeFingerprint(mob, 'Xcode 27.1');

    // Version and buildNumber bumps must preserve the fingerprint.
    const appPath = path.join(mob, 'app.json');
    const app = JSON.parse(fs.readFileSync(appPath, 'utf8'));
    app.expo.version = '1.7.0';
    app.expo.ios.buildNumber = '16';
    fs.writeFileSync(appPath, JSON.stringify(app));
    assert.equal(nativeFingerprint(mob, 'Xcode 27.1'), base, 'version/buildNumber bump should keep fingerprint');

    // JS source edits outside native inputs must preserve the fingerprint.
    fs.mkdirSync(path.join(mob, 'src'), { recursive: true });
    fs.writeFileSync(path.join(mob, 'src/index.tsx'), 'export const x = 1;');
    assert.equal(nativeFingerprint(mob, 'Xcode 27.1'), base, 'JS edit should keep fingerprint');

    // Native app.json changes must invalidate the fingerprint.
    app.expo.plugins.push('expo-sqlite');
    fs.writeFileSync(appPath, JSON.stringify(app));
    assert.notEqual(nativeFingerprint(mob, 'Xcode 27.1'), base, 'native app.json change should invalidate');
    app.expo.plugins.pop();
    fs.writeFileSync(appPath, JSON.stringify(app));
    assert.equal(nativeFingerprint(mob, 'Xcode 27.1'), base);

    // Dependency lockfile changes must invalidate the fingerprint.
    fs.writeFileSync(path.join(mob, 'package-lock.json'), '{"lockfileVersion":3,"packages":{"a":{}}}');
    assert.notEqual(nativeFingerprint(mob, 'Xcode 27.1'), base, 'package-lock.json change should invalidate');
    fs.writeFileSync(path.join(mob, 'package-lock.json'), '{"lockfileVersion":3}');

    // Asset changes must invalidate the fingerprint.
    fs.writeFileSync(path.join(mob, 'assets/icon.png'), Buffer.from([5, 6, 7, 8]));
    assert.notEqual(nativeFingerprint(mob, 'Xcode 27.1'), base, 'asset change should invalidate');
    fs.writeFileSync(path.join(mob, 'assets/icon.png'), Buffer.from([1, 2, 3, 4]));

    // Local config plugins and app.config.* must invalidate the fingerprint.
    fs.mkdirSync(path.join(mob, 'plugins'), { recursive: true });
    fs.writeFileSync(path.join(mob, 'plugins/custom.js'), 'module.exports = (c) => c;');
    assert.notEqual(nativeFingerprint(mob, 'Xcode 27.1'), base, 'plugins/ addition should invalidate');
    fs.rmSync(path.join(mob, 'plugins'), { recursive: true, force: true });

    fs.writeFileSync(path.join(mob, 'app.config.js'), 'module.exports = {};');
    assert.notEqual(nativeFingerprint(mob, 'Xcode 27.1'), base, 'app.config.js addition should invalidate');
    fs.rmSync(path.join(mob, 'app.config.js'));

    // Xcode version changes must invalidate the fingerprint.
    assert.notEqual(nativeFingerprint(mob, 'Xcode 27.2'), base, 'Xcode version change should invalidate');

    console.log('iOS native fingerprint tests passed');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
