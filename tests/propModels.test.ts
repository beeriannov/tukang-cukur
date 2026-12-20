import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { Box3, Group, Mesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneModel } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { AVAILABLE_PROP_FILES } from '@/lib/propModels.generated';
import { PROP_KEYS, PROP_SLOTS, buildRegistry, computeFit } from '@/lib/propModels';

/** Membuat file GLB asli (sebuah balok) dengan batas min/max tertentu, tanpa library tambahan. */
function makeBoxGlb(min: [number, number, number], max: [number, number, number]): ArrayBuffer {
  const [x0, y0, z0] = min;
  const [x1, y1, z1] = max;
  const positions = new Float32Array([
    x0, y0, z0, x1, y0, z0, x1, y1, z0, x0, y1, z0,
    x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1,
  ]);
  const indices = new Uint16Array([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5]);
  const posBytes = positions.byteLength;
  const idxBytes = indices.byteLength;
  const idxPadded = Math.ceil(idxBytes / 4) * 4;
  const bin = new Uint8Array(posBytes + idxPadded);
  bin.set(new Uint8Array(positions.buffer), 0);
  bin.set(new Uint8Array(indices.buffer), posBytes);

  const json = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 8, type: 'VEC3', min, max },
      { bufferView: 1, componentType: 5123, count: 36, type: 'SCALAR' },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: posBytes, target: 34962 },
      { buffer: 0, byteOffset: posBytes, byteLength: idxBytes, target: 34963 },
    ],
    buffers: [{ byteLength: bin.byteLength }],
  };
  let jsonStr = JSON.stringify(json);
  while (jsonStr.length % 4) jsonStr += ' ';
  const jsonBytes = new TextEncoder().encode(jsonStr);
  const total = 12 + 8 + jsonBytes.byteLength + 8 + bin.byteLength;
  const out = new ArrayBuffer(total);
  const dv = new DataView(out);
  dv.setUint32(0, 0x46546c67, true); // 'glTF'
  dv.setUint32(4, 2, true);
  dv.setUint32(8, total, true);
  dv.setUint32(12, jsonBytes.byteLength, true);
  dv.setUint32(16, 0x4e4f534a, true); // 'JSON'
  new Uint8Array(out, 20, jsonBytes.byteLength).set(jsonBytes);
  const binStart = 20 + jsonBytes.byteLength;
  dv.setUint32(binStart, bin.byteLength, true);
  dv.setUint32(binStart + 4, 0x004e4942, true); // 'BIN\0'
  new Uint8Array(out, binStart + 8, bin.byteLength).set(bin);
  return out;
}

const loadGlb = (buf: ArrayBuffer) =>
  new Promise<Group>((resolve, reject) => new GLTFLoader().parse(buf, '', (g) => resolve(g.scene), reject));

/** Meniru persis langkah GlbModel: clone, hitung fit, lalu terapkan skala + pergeseran. */
async function placeLikeGame(buf: ArrayBuffer, entry: Parameters<typeof computeFit>[1]) {
  const scene = await loadGlb(buf);
  const object = cloneModel(scene);
  const fit = computeFit(new Box3().setFromObject(object), entry);
  object.position.set(...fit.shift);
  const scaled = new Group();
  scaled.scale.setScalar(fit.scale);
  scaled.add(object);
  scaled.updateMatrixWorld(true);
  return new Box3().setFromObject(scaled);
}

describe('computeFit pada file GLB asli', () => {
  // balok 2 x 4 x 1, sengaja TIDAK berpusat di origin (seperti model sungguhan yang pivot-nya sembarangan)
  const glb = () => makeBoxGlb([10, 5, -3], [12, 9, -2]);

  it('file GLB buatan tes terbaca sebagai mesh dengan ukuran yang benar', async () => {
    const scene = await loadGlb(glb());
    let meshes = 0;
    scene.traverse((o) => {
      if ((o as Mesh).isMesh) meshes++;
    });
    expect(meshes).toBe(1);
    const size = new Box3().setFromObject(scene).getSize(new Vector3());
    expect([size.x, size.y, size.z]).toEqual([2, 4, 1]);
  });

  it('fit tinggi (y): tinggi tepat, kaki di lantai, berpusat di X/Z', async () => {
    const box = await placeLikeGame(glb(), { fitAxis: 'y', fitMeters: 2, anchor: 'ground' });
    expect(box.max.y - box.min.y).toBeCloseTo(2);
    expect(box.min.y).toBeCloseTo(0);
    expect((box.min.x + box.max.x) / 2).toBeCloseTo(0);
    expect((box.min.z + box.max.z) / 2).toBeCloseTo(0);
    expect(box.max.x - box.min.x).toBeCloseTo(1); // proporsi terjaga (2x4x1 -> 1x2x0.5)
    expect(box.max.z - box.min.z).toBeCloseTo(0.5);
  });

  it('fit lebar (x): lebar tepat sesuai meter', async () => {
    const box = await placeLikeGame(glb(), { fitAxis: 'x', fitMeters: 3, anchor: 'ground' });
    expect(box.max.x - box.min.x).toBeCloseTo(3);
    expect(box.min.y).toBeCloseTo(0);
  });

  it('anchor top (lampu gantung): ujung atas di titik 0, badan menggantung ke bawah', async () => {
    const box = await placeLikeGame(glb(), { fitAxis: 'y', fitMeters: 1, anchor: 'top' });
    expect(box.max.y).toBeCloseTo(0);
    expect(box.min.y).toBeCloseTo(-1);
  });

  it('model kosong/rata tidak menghasilkan NaN', () => {
    const r = computeFit({ min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } }, { fitAxis: 'y', fitMeters: 1, anchor: 'ground' });
    expect(r.scale).toBe(1);
    expect(r.shift.every(Number.isFinite)).toBe(true);
  });
});

describe('registry slot', () => {
  it('hanya slot yang filenya ada yang aktif, dengan nilai bawaan slot', () => {
    const reg = buildRegistry(['sofa', 'barber-chair']);
    expect(Object.keys(reg).sort()).toEqual(['barber-chair', 'sofa']);
    expect(reg.sofa).toMatchObject({ url: '/models/props/sofa.glb', fitAxis: 'x', fitMeters: 3, rotationY: Math.PI, offset: [0, 0, 0] });
  });
  it('nama file yang bukan slot diabaikan', () => {
    expect(buildRegistry(['meja-ajaib', 'Sofa'])).toEqual({});
  });
  it('override per model menimpa nilai bawaan', () => {
    const reg = buildRegistry(['sofa'], { sofa: { rotationY: 0, fitMeters: 2.6, offset: [0, 0.05, 0] } });
    expect(reg.sofa).toMatchObject({ rotationY: 0, fitMeters: 2.6, offset: [0, 0.05, 0], fitAxis: 'x' });
  });
  it('semua slot punya ukuran positif dan petunjuk', () => {
    for (const k of PROP_KEYS) {
      expect(PROP_SLOTS[k].fitMeters).toBeGreaterThan(0);
      expect(PROP_SLOTS[k].hint.length).toBeGreaterThan(3);
    }
  });
});

describe('sinkron dengan folder dan skrip', () => {
  const root = path.resolve(__dirname, '..');

  it('daftar slot di scripts/scan-props.mjs sama dengan PROP_KEYS', () => {
    const src = fs.readFileSync(path.join(root, 'scripts/scan-props.mjs'), 'utf8');
    const block = src.slice(src.indexOf('const KEYS = ['), src.indexOf('];', src.indexOf('const KEYS = [')));
    const keys = Array.from(block.matchAll(/'([a-z-]+)'/g)).map((m) => m[1]);
    expect(keys.sort()).toEqual([...PROP_KEYS].sort());
  });

  it('propModels.generated.ts sesuai isi public/models/props (jalankan `npm run scan:props` bila gagal)', () => {
    const dir = path.join(root, 'public/models/props');
    const actual = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.glb') && (PROP_KEYS as string[]).includes(f.slice(0, -4)))
      .map((f) => f.slice(0, -4))
      .sort();
    expect([...AVAILABLE_PROP_FILES].sort()).toEqual(actual);
  });

  it('setiap file GLB yang terpasang di bawah 8 MB', () => {
    const dir = path.join(root, 'public/models/props');
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.glb'))) {
      expect(fs.statSync(path.join(dir, f)).size).toBeLessThan(8 * 1024 * 1024);
    }
  });
});
