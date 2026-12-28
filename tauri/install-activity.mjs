import { copyFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = 'src-tauri/gen/android/app/src/main';
const activities = readdirSync(root, { recursive: true })
  .filter(path => path.endsWith('MainActivity.kt'));
if (activities.length !== 1) throw Error('Expected one generated MainActivity.kt');
copyFileSync('MainActivity.kt', join(root, activities[0]));
