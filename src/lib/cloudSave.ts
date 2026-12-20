import { SAVE_VERSION, useGameStore } from '@/store/useGameStore';

export interface SaveSnapshot {
  version: number;
  state: Record<string, unknown>;
}

export interface CloudSave extends SaveSnapshot {
  savedAt: string;
}

export interface SnapshotSummary {
  level: number;
  balance: number;
  day: number;
  customers: number;
  xp: number;
}

export function getLocalSnapshot(): SaveSnapshot {
  const partialize = useGameStore.persist.getOptions().partialize;
  const state = partialize ? partialize(useGameStore.getState()) : {};
  return { version: SAVE_VERSION, state: state as Record<string, unknown> };
}

export function summarizeSnapshot(state: Record<string, unknown>): SnapshotSummary {
  const n = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  return {
    level: n(state.level, 1),
    balance: n(state.balance, 0),
    day: n(state.inGameDay, 1),
    customers: n(state.customersServed, 0),
    xp: n(state.xp, 0),
  };
}

/** Save yang belum pernah dimainkan (masih kondisi awal). */
export function isFreshSnapshot(state: Record<string, unknown>): boolean {
  const s = summarizeSnapshot(state);
  return s.customers === 0 && s.xp === 0 && s.day <= 1;
}

export type SyncDecision = 'none' | 'upload' | 'download' | 'ask';

/** Menentukan apa yang harus dilakukan saat pertama kali login/terhubung. */
export function decideSync(local: SaveSnapshot, cloud: CloudSave | null): SyncDecision {
  const localFresh = isFreshSnapshot(local.state);
  if (!cloud) return localFresh ? 'none' : 'upload';
  if (localFresh) return 'download';
  if (JSON.stringify(local.state) === JSON.stringify(cloud.state)) return 'none';
  return 'ask';
}

/** Mana yang progresnya lebih jauh (dipakai sebagai rekomendasi di dialog). */
export function furtherProgress(a: SnapshotSummary, b: SnapshotSummary): 'a' | 'b' | 'same' {
  if (a.customers !== b.customers) return a.customers > b.customers ? 'a' : 'b';
  if (a.xp !== b.xp) return a.xp > b.xp ? 'a' : 'b';
  return 'same';
}

export function applyCloudSnapshot(snap: SaveSnapshot): void {
  const migrate = useGameStore.persist.getOptions().migrate;
  const migrated = migrate ? (migrate(snap.state, snap.version) as Record<string, unknown>) : snap.state;
  useGameStore.setState(migrated as never);
}

export class CloudSaveError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function parse(res: Response) {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new CloudSaveError(body?.error ?? `Gagal (${res.status})`, res.status);
  return body;
}

export async function fetchCloudSave(): Promise<CloudSave | null> {
  const body = await parse(await fetch('/api/save', { cache: 'no-store' }));
  return body.save ?? null;
}

export async function pushCloudSave(snap: SaveSnapshot, keepalive = false): Promise<string> {
  const res = await fetch('/api/save', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(snap),
    keepalive,
  });
  const body = await parse(res);
  return body.savedAt as string;
}
