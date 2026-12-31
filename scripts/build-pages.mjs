import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'dist-pages');
const websiteDist = path.join(rootDir, 'apps', 'website', 'dist');
const docsDist = path.join(rootDir, 'apps', 'docs', 'dist');

function run(cmd) {
  execSync(cmd, { cwd: rootDir, stdio: 'inherit' });
}

console.log('Building @ink/website...');
run('npm --workspace=@ink/website run build');

console.log('Building @ink/docs (base: /docs)...');
run('npm --workspace=@ink/docs run build');

console.log('Assembling dist-pages/...');
fs.rmSync(outDir, { recursive: true, force: true });
fs.cpSync(websiteDist, outDir, { recursive: true });
fs.cpSync(docsDist, path.join(outDir, 'docs'), { recursive: true });

// Keep root-relative /fonts/flux-regular.otf working for both website and docs
const rootFont = path.join(outDir, 'fonts', 'flux-regular.otf');
if (!fs.existsSync(rootFont)) {
  throw new Error('Expected /fonts/flux-regular.otf in dist-pages/');
}

console.log('Done! Combined site ready at dist-pages/ (/, /docs/).');
