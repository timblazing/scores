import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function nativeFingerprint(mobileDir, xcodeVersion) {
  const hash = crypto.createHash('sha256');
  const add = (label, data) => {
    hash.update(`${label}\0`);
    hash.update(data);
    hash.update('\0');
  };
  const addFile = (rel) => {
    const full = path.join(mobileDir, rel);
    if (fs.existsSync(full)) add(`file:${rel}`, fs.readFileSync(full));
  };
  const addDir = (rel) => {
    const root = path.join(mobileDir, rel);
    if (!fs.existsSync(root)) return;
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.isFile()) add(`file:${path.relative(mobileDir, full)}`, fs.readFileSync(full));
      }
    };
    walk(root);
  };

  add('xcode', xcodeVersion);
  const app = JSON.parse(fs.readFileSync(path.join(mobileDir, 'app.json'), 'utf8'));
  if (app.expo) {
    delete app.expo.version;
    if (app.expo.ios) delete app.expo.ios.buildNumber;
  }
  add('app.json', JSON.stringify(app));
  addFile('package.json');
  addFile('package-lock.json');
  for (const name of fs.readdirSync(mobileDir).sort()) {
    if (/^app\.config\./.test(name)) addFile(name);
  }
  addDir('assets');
  addDir('plugins');
  return hash.digest('hex');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , mobileDir, xcodeVersion] = process.argv;
  if (!mobileDir || !xcodeVersion) {
    console.error('Usage: node native-fingerprint.mjs <mobileDir> <xcodeVersion>');
    process.exit(2);
  }
  console.log(nativeFingerprint(mobileDir, xcodeVersion));
}
