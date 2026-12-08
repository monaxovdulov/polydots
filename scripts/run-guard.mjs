import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');

function findBashExecutable() {
  if (process.platform !== 'win32') {
    return 'bash';
  }

  const candidates = [
    'C:\\Program Files\\Git\\bin\\bash.exe',
    'C:\\Program Files\\Git\\usr\\bin\\bash.exe',
    'C:\\Program Files (x86)\\Git\\bin\\bash.exe',
  ];

  const gitCheck = spawnSync('where.exe', ['git'], { encoding: 'utf8' });
  if (gitCheck.status === 0 && gitCheck.stdout) {
    const gitBin = dirname(gitCheck.stdout.split(/\r?\n/)[0].trim());
    candidates.unshift(
      resolve(gitBin, '..', 'bin', 'bash.exe'),
      resolve(gitBin, '..', 'usr', 'bin', 'bash.exe'),
    );
  }

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error('Git Bash not found. Install Git for Windows or run guard.sh inside bash.');
}

const bashPath = findBashExecutable();
const args = ['scripts/guard.sh', ...process.argv.slice(2)];
const result = spawnSync(bashPath, args, {
  cwd: repoRoot,
  stdio: 'inherit',
});

if (result.error) {
  throw result.error;
}

process.exit(result.status ?? 1);
