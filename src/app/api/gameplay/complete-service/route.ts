import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function POST(req: Request) {
  try {
    const supabaseAuth = createServerSupabaseClient();
    const { data: { user } } = await supabaseAuth.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { branchId, serviceSlug, haircutScore } = body;

    if (
      typeof branchId !== 'string' ||
      typeof serviceSlug !== 'string' ||
      typeof haircutScore !== 'number' ||
      !Number.isFinite(haircutScore) ||
      haircutScore < 0 ||
      haircutScore > 100
    ) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { data, error } = await supabaseAdmin.rpc('complete_haircut_service', {
      p_player_id: user.id,
      p_branch_id: branchId,
      p_service_slug: serviceSlug,
      p_haircut_score: Math.round(haircutScore),
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, result: data });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
