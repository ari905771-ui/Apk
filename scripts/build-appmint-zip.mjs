import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_ZIP = path.join(ROOT_DIR, 'public', 'app.zip');

const ROOT_FILES = [
  'index.html',
  'package.json',
  '.npmrc',
  'vite.config.ts',
  'tsconfig.json',
  'capacitor.config.json',
  'metadata.json',
  '.env.example',
  'firebase-applet-config.json',
  'firestore.rules',
  'firestore.indexes.json',
  'server.ts',
];

function shouldSkipPublicFile(relPath) {
  const normalized = relPath.replace(/\\/g, '/');
  if (normalized === 'public/app.zip') return true;
  if (normalized.endsWith('.apk')) return true;
  if (normalized.startsWith('public/assets/aistudio/Screenshot_')) return true;
  if (normalized.endsWith('.DS_Store')) return true;
  return false;
}

function addDirectoryRecursive(zip, absDir, relPrefix, filterFn) {
  if (!fs.existsSync(absDir)) return;
  const entries = fs.readdirSync(absDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '.DS_Store' || entry.name === 'node_modules' || entry.name === '.git') {
      continue;
    }
    const absPath = path.join(absDir, entry.name);
    const relPath = `${relPrefix}/${entry.name}`.replace(/\\/g, '/');
    if (entry.isDirectory()) {
      addDirectoryRecursive(zip, absPath, relPath, filterFn);
    } else if (entry.isFile()) {
      if (filterFn && filterFn(relPath)) continue;
      zip.file(relPath, fs.readFileSync(absPath));
    }
  }
}

async function main() {
  const zip = new JSZip();

  for (const fileName of ROOT_FILES) {
    const absPath = path.join(ROOT_DIR, fileName);
    if (fs.existsSync(absPath) && fs.statSync(absPath).isFile()) {
      zip.file(fileName, fs.readFileSync(absPath));
    }
  }

  addDirectoryRecursive(zip, path.join(ROOT_DIR, 'src'), 'src');
  addDirectoryRecursive(zip, path.join(ROOT_DIR, 'public'), 'public', shouldSkipPublicFile);

  fs.mkdirSync(path.dirname(OUTPUT_ZIP), { recursive: true });
  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  fs.writeFileSync(OUTPUT_ZIP, buffer);

  // Verify required AppMint root entries exist cleanly with zero wrapper folder
  const verifyZip = await JSZip.loadAsync(fs.readFileSync(OUTPUT_ZIP));
  const requiredAtRoot = ['package.json', 'index.html', '.npmrc', 'vite.config.ts', 'src/App.tsx'];
  const missing = requiredAtRoot.filter((key) => !verifyZip.file(key));
  if (missing.length > 0) {
    throw new Error(`app.zip missing root entries: ${missing.join(', ')}`);
  }

  const fileCount = Object.keys(verifyZip.files).filter((k) => !verifyZip.files[k].dir).length;
  const sizeMb = (buffer.length / (1024 * 1024)).toFixed(2);
  console.log(`Generated public/app.zip (${sizeMb} MB, ${fileCount} files) with package.json and index.html at root.`);
}

main().catch((err) => {
  console.error('Failed to build public/app.zip:', err);
  process.exit(1);
});
