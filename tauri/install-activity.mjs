import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = 'src-tauri/gen/android/app/src/main';
const activities = readdirSync(root, { recursive: true })
  .filter(path => path.endsWith('MainActivity.kt'));
if (activities.length !== 1) throw Error('Expected one generated MainActivity.kt');
copyFileSync('MainActivity.kt', join(root, activities[0]));

// Switching Android's navigation overlay changes asset paths. Recreating the
// activity would discard the live WebView, including unsaved mini-game state.
const manifest = join(root, 'AndroidManifest.xml');
const xml = readFileSync(manifest, 'utf8');
const activity = xml.match(/<activity\s[^>]*android:name="(?:[\w.]*\.)?MainActivity"[^>]*>/g);
if (activity?.length !== 1 || !activity[0].includes('android:configChanges="')) {
  throw Error('Expected generated MainActivity with configChanges');
}
const updated = activity[0].replace(/android:configChanges="([^"]+)"/, (_, flags) => {
  const changes = new Set([...flags.split('|'), 'navigation', 'assetsPaths']);
  return `android:configChanges="${[...changes].join('|')}"`;
});
writeFileSync(manifest, xml.replace(activity[0], updated));
