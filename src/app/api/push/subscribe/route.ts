import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
// Use service role key if available, otherwise anon key.
// But wait, the environment file has NEXT_PUBLIC_SUPABASE_ANON_KEY.
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { subscription, memberId, isAdmin } = body;

    if (!subscription || !subscription.endpoint || !subscription.keys || !subscription.keys.p256dh || !subscription.keys.auth) {
      return NextResponse.json(
        { status: false, message: 'Invalid subscription payload.' },
        { status: 400 }
      );
    }

    console.log('[API Subscribe] Registering push subscription:', subscription.endpoint);

    // Upsert subscription into supabase
    const { data, error } = await supabase
      .from('push_subscriptions')
      .upsert(
        {
          endpoint: subscription.endpoint,
          p256dh: subscription.keys.p256dh,
          auth: subscription.keys.auth,
          member_id: memberId || null,
          is_admin: isAdmin || false,
        },
        { onConflict: 'endpoint' }
      )
      .select();

    if (error) {
      console.error('[API Subscribe] Supabase upsert error:', error);
      return NextResponse.json(
        { status: false, message: 'Database error registering subscription.', error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { status: true, message: 'Push subscription registered successfully.', data },
      { status: 200 }
    );
  } catch (err: any) {
    console.error('[API Subscribe] Server error:', err);
    return NextResponse.json(
      { status: false, message: 'Server error registering subscription.', error: err.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const body = await request.json();
    const { endpoint } = body;

    if (!endpoint) {
      return NextResponse.json(
        { status: false, message: 'Missing subscription endpoint.' },
        { status: 400 }
      );
    }

    console.log('[API Subscribe] Deleting subscription for:', endpoint);

    const { error } = await supabase
      .from('push_subscriptions')
      .delete()
      .eq('endpoint', endpoint);

    if (error) {
      console.error('[API Subscribe] Supabase delete error:', error);
      return NextResponse.json(
        { status: false, message: 'Database error deleting subscription.', error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { status: true, message: 'Push subscription deleted successfully.' },
      { status: 200 }
    );
  } catch (err: any) {
    console.error('[API Subscribe] Server error:', err);
    return NextResponse.json(
      { status: false, message: 'Server error deleting subscription.', error: err.message },
      { status: 500 }
    );
  }
}
