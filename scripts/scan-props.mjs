// Memindai public/models/props/*.glb dan menulis daftar file yang tersedia.
// Dijalankan otomatis sebelum `npm run dev` dan `npm run build`.
import { existsSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'public/models/props');
const KEYS = [
  'barber-chair', 'sofa', 'cashier-counter', 'wash-station',
  'grooming-rack', 'potted-plant', 'pendant-lamp', 'barber-pole',
];
const MAX_MB = 8;

const found = [];
if (existsSync(dir)) {
  for (const file of readdirSync(dir).sort()) {
    if (!file.toLowerCase().endsWith('.glb')) continue;
    const key = file.slice(0, -4);
    const mb = statSync(join(dir, file)).size / 1024 / 1024;
    if (!KEYS.includes(key)) {
      console.warn(`[props] DIABAIKAN: "${file}" bukan nama slot. Nama yang benar: ${KEYS.join(', ')} (huruf kecil, akhiran .glb)`);
      continue;
    }
    if (mb > MAX_MB) console.warn(`[props] PERINGATAN: "${file}" berukuran ${mb.toFixed(1)} MB (disarankan < 3 MB agar ringan di HP)`);
    found.push(key);
  }
}

const out = `// File ini dibuat otomatis oleh scripts/scan-props.mjs (jangan diedit tangan).\nexport const AVAILABLE_PROP_FILES: string[] = ${JSON.stringify(found)};\n`;
writeFileSync(join(root, 'src/lib/propModels.generated.ts'), out);
console.log(`[props] model aktif: ${found.length ? found.join(', ') : '(belum ada, memakai bawaan)'}`);
