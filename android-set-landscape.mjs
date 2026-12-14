import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const manifestPath = resolve(process.argv[2] ?? 'android/app/src/main/AndroidManifest.xml')
let manifest
try {
  manifest = readFileSync(manifestPath, 'utf8')
} catch (error) {
  throw new Error(`AndroidManifest.xml not found at ${manifestPath}. Run ` +
    '`npx cap add android` before applying the orientation setting. ' + error.message)
}

// Capacitor's generated manifest declares MainActivity. Patch only that activity,
// preserving the rest of the generated manifest and remaining safe to run repeatedly.
const activityPattern = /<activity\b(?=[^>]*\bandroid:name\s*=\s*["'][^"']*MainActivity["'])[^>]*>/s
const match = manifest.match(activityPattern)
if (!match) throw new Error('Could not find the Capacitor MainActivity declaration in AndroidManifest.xml')

const oldTag = match[0]
let newTag
if (/\bandroid:screenOrientation\s*=/.test(oldTag)) {
  newTag = oldTag.replace(/\bandroid:screenOrientation\s*=\s*(["'])[^"']*\1/, 'android:screenOrientation="landscape"')
} else {
  newTag = oldTag.replace(/\s*\/>$/, ' android:screenOrientation="landscape" />')
  if (newTag === oldTag) newTag = oldTag.replace(/>$/, ' android:screenOrientation="landscape">')
}
if (newTag === oldTag && !/android:screenOrientation="landscape"/.test(oldTag)) {
  throw new Error('Could not safely add android:screenOrientation to MainActivity')
}
manifest = manifest.replace(oldTag, newTag)
writeFileSync(manifestPath, manifest)
if (!/android:screenOrientation="landscape"/.test(manifest.match(activityPattern)?.[0] ?? '')) {
  throw new Error('Landscape orientation verification failed after writing AndroidManifest.xml')
}
console.log('Android MainActivity orientation set to landscape.')
