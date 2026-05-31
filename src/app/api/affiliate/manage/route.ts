import { NextResponse } from 'next/server';
import { db, supabase } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, name, phone, email, memberId, affiliateId, amount, method, details, withdrawalId, status, code, otp } = body;

    // 1. REGISTER NEW AFFILIATE
    if (action === 'register') {
      if (!name || !phone || !email) {
        return NextResponse.json({ success: false, error: 'Nama, WhatsApp, dan Email wajib diisi.' }, { status: 400 });
      }
      const newAff = await db.registerAffiliate(name, phone, email, memberId, body.platform, body.username);
      return NextResponse.json({ success: true, affiliate: newAff });
    }

    // 2. REQUEST COMMISSION WITHDRAWAL
    if (action === 'withdraw') {
      if (!affiliateId || !amount || !method || !details) {
        return NextResponse.json({ success: false, error: 'Data pengajuan penarikan dana belum lengkap.' }, { status: 400 });
      }
      const amountNum = parseFloat(amount);
      if (isNaN(amountNum) || amountNum <= 0) {
        return NextResponse.json({ success: false, error: 'Jumlah penarikan harus berupa angka positif.' }, { status: 400 });
      }
      
      const newWdr = await db.requestAffiliateWithdrawal(affiliateId, amountNum, method, details);
      return NextResponse.json({ success: true, withdrawal: newWdr });
    }

    // 2.5. UPDATE PROFILE
    if (action === 'update_profile') {
      if (!affiliateId || !phone || !email) {
        return NextResponse.json({ success: false, error: 'WhatsApp dan Email wajib diisi.' }, { status: 400 });
      }
      const updated = await db.updateAffiliateProfile(affiliateId, phone, email, body.platform, body.username);
      return NextResponse.json({ success: true, affiliate: updated });
    }

    // 3. ADMIN: UPDATE WITHDRAWAL STATUS
    if (action === 'update_withdrawal_status') {
      if (!withdrawalId || !status) {
        return NextResponse.json({ success: false, error: 'ID withdraw dan Status dibutuhkan.' }, { status: 400 });
      }
      await db.updateWithdrawalStatus(withdrawalId, status);
      return NextResponse.json({ success: true });
    }

    // 4. SIMULATION: INJECT COMMISSION TO AFFILIATE WALLET
    if (action === 'simulate_commission') {
      if (!affiliateId || !amount) {
        return NextResponse.json({ success: false, error: 'affiliateId dan amount dibutuhkan.' }, { status: 400 });
      }
      const amtVal = parseFloat(amount);
      if (isNaN(amtVal) || amtVal <= 0) {
        return NextResponse.json({ success: false, error: 'Amount harus berupa angka positif.' }, { status: 400 });
      }

      if (db.hasSupabase()) {
        // 1. Update wallet_balance directly (SINGLE increment — no double counting)
        const { data: aff, error: fetchErr } = await supabase
          .from('affiliates')
          .select('wallet_balance')
          .eq('id', affiliateId)
          .single();

        if (fetchErr || !aff) {
          return NextResponse.json({ success: false, error: 'Affiliate tidak ditemukan di database.' }, { status: 404 });
        }

        const newBal = Number(aff.wallet_balance) + amtVal;
        const { error: updateErr } = await supabase
          .from('affiliates')
          .update({ wallet_balance: newBal })
          .eq('id', affiliateId);

        if (updateErr) {
          console.error('[Simulate Commission] wallet update error:', updateErr);
          return NextResponse.json({ success: false, error: 'Gagal memperbarui saldo dompet.' }, { status: 500 });
        }

        // 2. Record commission row (skip FK-dependent affiliate_commissions table, 
        //    use affiliate_analytics to track conversions instead)
        const { data: existingAnalytics } = await supabase
          .from('affiliate_analytics')
          .select('*')
          .eq('affiliate_id', affiliateId)
          .eq('channel', 'whatsapp')
          .single();

        if (existingAnalytics) {
          await supabase
            .from('affiliate_analytics')
            .update({ conversions: existingAnalytics.conversions + 1, updated_at: new Date().toISOString() })
            .eq('id', existingAnalytics.id);
        } else {
          await supabase
            .from('affiliate_analytics')
            .insert({ affiliate_id: affiliateId, channel: 'whatsapp', clicks: 0, impressions: 0, conversions: 1 });
        }
      } else {
        // Local fallback: update wallet_balance in localStorage
        const list = db.getStorage<any[]>('rengganis_affiliates', []);
        const idx = list.findIndex(a => a.id === affiliateId);
        if (idx !== -1) {
          list[idx].wallet_balance = (list[idx].wallet_balance || 0) + amtVal;
          db.setStorage('rengganis_affiliates', list);
        }

        // Record a mock commission locally
        const commissions = db.getStorage<any[]>('rengganis_affiliate_commissions', []);
        commissions.push({
          id: 'comm-' + Math.random().toString(36).substr(2, 9),
          affiliate_id: affiliateId,
          order_id: 'sim-' + Math.random().toString(36).substr(2, 9),
          amount: amtVal,
          status: 'paid',
          channel: 'whatsapp',
          created_at: new Date().toISOString()
        });
        db.setStorage('rengganis_affiliate_commissions', commissions);
      }

      return NextResponse.json({ success: true });
    }

    // 5. SEND 2FA OTP TO AFFILIATE EMAIL
    if (action === 'send_otp') {
      if (!code) {
        return NextResponse.json({ success: false, error: 'Kode referral wajib diisi.' }, { status: 400 });
      }
      
      const aff = await db.getAffiliateByCode(code);
      if (!aff) {
        return NextResponse.json({ success: false, error: 'Kode Referral tidak valid atau akun dinonaktifkan.' }, { status: 404 });
      }

      // Generate a 6-digit OTP
      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes validity

      // Save to database
      await db.saveAffiliateOtp(code, otpCode, expiresAt);

      // Mask the email address: e.g. s***a@gmail.com
      const emailStr = aff.email || '';
      const atIdx = emailStr.indexOf('@');
      let maskedEmail = emailStr;
      if (atIdx > 1) {
        const username = emailStr.substring(0, atIdx);
        const domain = emailStr.substring(atIdx);
        const maskedUser = username.length > 2
          ? username[0] + '*'.repeat(username.length - 2) + username[username.length - 1]
          : username[0] + '*';
        maskedEmail = maskedUser + domain;
      }

      // Print simulated email notification to server console
      console.log('\n=========================================================');
      console.log('📬 [MOCK EMAIL SERVICE] SENDING VERIFICATION OTP TO AFFILIATE');
      console.log(`To: ${aff.email}`);
      console.log('Subject: [Dawet Rengganis] Kode Keamanan 2FA Login Dashboard');
      console.log('---------------------------------------------------------');
      console.log(`Halo ${aff.name},`);
      console.log('Gunakan kode keamanan di bawah ini untuk mengakses dashboard Anda:');
      console.log('\n🔑 KODE VERIFIKASI (OTP): ' + otpCode);
      console.log('\nKode ini berlaku selama 5 menit. Jangan bagikan kode ini kepada siapa pun.');
      console.log('=========================================================\n');

      return NextResponse.json({
        success: true,
        email: maskedEmail,
        simulatedOtp: otpCode // Exposing OTP in development context to simplify browser-based testing
      });
    }

    // 6. VERIFY 2FA OTP AND COMPLETE LOGIN
    if (action === 'verify_otp') {
      if (!code || !otp) {
        return NextResponse.json({ success: false, error: 'Kode referral dan OTP wajib diisi.' }, { status: 400 });
      }

      const isValid = await db.verifyAffiliateOtp(code, otp);
      if (!isValid) {
        return NextResponse.json({ success: false, error: 'Kode Keamanan tidak cocok atau telah kedaluwarsa.' }, { status: 400 });
      }

      const aff = await db.getAffiliateByCode(code);
      if (!aff) {
        return NextResponse.json({ success: false, error: 'Affiliate profile not found.' }, { status: 404 });
      }

      return NextResponse.json({ success: true, affiliate: aff });
    }

    return NextResponse.json({ success: false, error: 'Aksi tidak dikenal' }, { status: 400 });
  } catch (err: any) {
    console.error('[Affiliate Manage API Error]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    const affiliateId = searchParams.get('affiliateId');
    const code = searchParams.get('code');

    // 1. GET AFFILIATE BY REFERRAL CODE
    if (action === 'get_by_code' && code) {
      const aff = await db.getAffiliateByCode(code);
      return NextResponse.json({ success: true, affiliate: aff });
    }

    // 2. GET PERFORMANCE ANALYTICS
    if (action === 'analytics' && affiliateId) {
      const analytics = await db.getAffiliateAnalytics(affiliateId);
      const withdrawals = await db.getAffiliateWithdrawals(affiliateId);
      return NextResponse.json({ success: true, analytics, withdrawals });
    }

    // 3. ADMIN: GET ALL WITHDRAWAL REQUESTS
    if (action === 'get_all_withdrawals') {
      const list = await db.getAllWithdrawals();
      return NextResponse.json({ success: true, withdrawals: list });
    }

    // 4. ADMIN: GET ALL AFFILIATES LISTING
    if (action === 'get_all_affiliates') {
      const list = await db.getAllAffiliates();
      return NextResponse.json({ success: true, affiliates: list });
    }

    return NextResponse.json({ success: false, error: 'Aksi GET tidak valid' }, { status: 400 });
  } catch (err: any) {
    console.error('[Affiliate Manage GET Error]', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
