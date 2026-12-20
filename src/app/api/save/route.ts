import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { validateSaveBody } from '@/lib/saveSchema';

export const dynamic = 'force-dynamic';

const SLOT = 'autosave';

function notConfigured() {
  return NextResponse.json({ error: 'Cloud save belum dikonfigurasi' }, { status: 503 });
}

function hasSupabaseEnv() {
  return !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}

export async function GET() {
  if (!hasSupabaseEnv()) return notConfigured();
  const supabase = createServerSupabaseClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: 'Belum login' }, { status: 401 });

  const { data, error } = await supabase
    .from('game_saves')
    .select('state_snapshot, saved_at')
    .eq('player_id', auth.user.id)
    .eq('slot_name', SLOT)
    .maybeSingle();

  if (error) return NextResponse.json({ error: 'Gagal membaca save' }, { status: 500 });
  if (!data) return NextResponse.json({ save: null });

  const snap = data.state_snapshot as { version?: number; state?: Record<string, unknown> } | null;
  if (!snap || typeof snap.version !== 'number' || !snap.state) return NextResponse.json({ save: null });
  return NextResponse.json({ save: { version: snap.version, state: snap.state, savedAt: data.saved_at } });
}

export async function PUT(req: Request) {
  if (!hasSupabaseEnv()) return notConfigured();
  const supabase = createServerSupabaseClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: 'Belum login' }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON tidak valid' }, { status: 400 });
  }

  const checked = validateSaveBody(body);
  if (!checked.ok) return NextResponse.json({ error: checked.error }, { status: 400 });

  const { version, state } = checked.value;
  const savedAt = new Date().toISOString();
  const { error } = await supabase.from('game_saves').upsert(
    {
      player_id: auth.user.id,
      slot_name: SLOT,
      in_game_day: typeof state.inGameDay === 'number' ? state.inGameDay : 1,
      time_of_day: typeof state.timeOfDay === 'string' ? state.timeOfDay : 'morning',
      state_snapshot: { version, state },
      saved_at: savedAt,
    },
    { onConflict: 'player_id,slot_name' }
  );

  if (error) {
    if (error.code === '23503') {
      return NextResponse.json(
        { error: 'Profil pemain belum dibuat di database (jalankan migration 002).' },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: 'Gagal menyimpan' }, { status: 500 });
  }
  return NextResponse.json({ savedAt });
}
