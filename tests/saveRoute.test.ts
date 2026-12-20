import { beforeEach, describe, expect, it, vi } from 'vitest';

const upsert = vi.fn();
const maybeSingle = vi.fn();
let user: { id: string } | null = { id: 'user-1' };

vi.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: () => ({
    auth: { getUser: async () => ({ data: { user } }) },
    from: () => ({
      upsert,
      select: () => ({ eq: () => ({ eq: () => ({ maybeSingle }) }) }),
    }),
  }),
}));

import { GET, PUT } from '@/app/api/save/route';

const put = (body: unknown) =>
  PUT(new Request('http://x/api/save', { method: 'PUT', body: typeof body === 'string' ? body : JSON.stringify(body) }));

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://x.supabase.co');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon');
  upsert.mockReset().mockResolvedValue({ error: null });
  maybeSingle.mockReset();
  user = { id: 'user-1' };
});

describe('PUT /api/save', () => {
  it('401 jika belum login, dan tidak menyentuh database', async () => {
    user = null;
    const res = await put({ version: 5, state: { level: 2 } });
    expect(res.status).toBe(401);
    expect(upsert).not.toHaveBeenCalled();
  });
  it('503 jika env Supabase belum diset', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    expect((await put({ version: 5, state: {} })).status).toBe(503);
  });
  it('400 untuk JSON rusak dan payload tidak valid', async () => {
    expect((await put('{bukan json')).status).toBe(400);
    expect((await put({ version: 5, state: { level: 99 } })).status).toBe(400);
    expect((await put({ version: 5, state: { isAdmin: true } })).status).toBe(400);
    expect(upsert).not.toHaveBeenCalled();
  });
  it('200: upsert ke slot autosave milik user yang login (bukan id dari body)', async () => {
    const res = await put({ version: 5, state: { level: 3, inGameDay: 9, timeOfDay: 'night' }, player_id: 'orang-lain' });
    // field di luar {version,state} diabaikan; save tetap atas nama user sesi
    expect(res.status).toBe(200);
    const [row, opts] = upsert.mock.calls[0];
    expect(row.player_id).toBe('user-1');
    expect(row.slot_name).toBe('autosave');
    expect(row.in_game_day).toBe(9);
    expect(row.time_of_day).toBe('night');
    expect(row.state_snapshot).toEqual({ version: 5, state: { level: 3, inGameDay: 9, timeOfDay: 'night' } });
    expect(opts).toEqual({ onConflict: 'player_id,slot_name' });
    expect(typeof (await res.json()).savedAt).toBe('string');
  });
  it('409 dengan pesan jelas jika profil pemain belum ada (FK)', async () => {
    upsert.mockResolvedValue({ error: { code: '23503' } });
    const res = await put({ version: 5, state: { level: 2 } });
    expect(res.status).toBe(409);
    expect((await res.json()).error).toContain('migration 002');
  });
  it('500 untuk error database lain, tanpa membocorkan detail', async () => {
    upsert.mockResolvedValue({ error: { code: 'XX000', message: 'rahasia internal' } });
    const res = await put({ version: 5, state: { level: 2 } });
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('rahasia');
  });
});

describe('GET /api/save', () => {
  it('401 jika belum login', async () => {
    user = null;
    expect((await GET()).status).toBe(401);
  });
  it('save: null jika belum ada save', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });
    expect(await (await GET()).json()).toEqual({ save: null });
  });
  it('mengembalikan snapshot dan savedAt', async () => {
    maybeSingle.mockResolvedValue({
      data: { state_snapshot: { version: 5, state: { level: 4 } }, saved_at: '2026-12-19T05:00:00Z' },
      error: null,
    });
    expect(await (await GET()).json()).toEqual({
      save: { version: 5, state: { level: 4 }, savedAt: '2026-12-19T05:00:00Z' },
    });
  });
  it('save: null jika isi snapshot rusak (bukan 500)', async () => {
    maybeSingle.mockResolvedValue({ data: { state_snapshot: { aneh: true }, saved_at: 'x' }, error: null });
    expect(await (await GET()).json()).toEqual({ save: null });
  });
});
