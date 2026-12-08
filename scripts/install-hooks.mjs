import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');
const hooksDir = resolve(repoRoot, '.git', 'hooks');
const prePushPath = resolve(hooksDir, 'pre-push');

mkdirSync(hooksDir, { recursive: true });

const hookScript = [
  '#!/usr/bin/env bash',
  'set -euo pipefail',
  'bash scripts/guard.sh',
  '',
].join('\n');

writeFileSync(prePushPath, hookScript, { encoding: 'utf8' });

try {
  chmodSync(prePushPath, 0o755);
} catch {
  // Windows NTFS ignores POSIX mode bits; Git Bash checks shebang directly.
}

console.log(`Installed pre-push hook at ${prePushPath}`);
