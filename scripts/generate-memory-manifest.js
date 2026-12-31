import { readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const memoryDirectory = resolve(projectRoot, 'public/images/memories');
const manifestPath = resolve(memoryDirectory, 'manifest.json');
const imageExtension = /\.(avif|gif|jpe?g|png|webp)$/i;

export async function generateMemoryManifest() {
  const names = await readdir(memoryDirectory, { withFileTypes: true });
  const images = names
    .filter(entry => entry.isFile() && !entry.name.startsWith('.') && imageExtension.test(entry.name))
    .map(entry => entry.name)
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' }));
  await writeFile(manifestPath, `${JSON.stringify(images, null, 2)}\n`);
  return images.length;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const count = await generateMemoryManifest();
  console.log(`Prepared ${count} local memory photo${count === 1 ? '' : 's'}.`);
}
