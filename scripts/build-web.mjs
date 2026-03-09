import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const sourceDir = resolve('web');
const outputDir = resolve('dist');

if (!existsSync(sourceDir)) {
  throw new Error('web directory does not exist.');
}

rmSync(outputDir, { recursive: true, force: true });
mkdirSync(outputDir, { recursive: true });
cpSync(sourceDir, outputDir, { recursive: true });

console.log('Web assets copied to dist/.');
