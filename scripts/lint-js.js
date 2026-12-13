import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const rootDir = process.cwd();
const errors = [];

function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.git', '.aistudio'].includes(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
    } else {
      if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx') || entry.name === 'tsconfig.json') {
        errors.push(`Prohibited TypeScript file detected: ${fullPath}`);
      }
      if (entry.name.endsWith('.js') && !fullPath.includes(`${path.sep}Frontend${path.sep}`)) {
        try {
          execSync(`node --check "${fullPath}"`, { stdio: 'pipe' });
        } catch (err) {
          errors.push(`Syntax error in ${fullPath}: ${err.stderr?.toString() || err.message}`);
        }
      }
    }
  }
}

walk(rootDir);

if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log('JavaScript syntax and zero-TypeScript check passed.');
