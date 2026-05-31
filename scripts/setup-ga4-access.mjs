#!/usr/bin/env node

/**
 * Setup Script: Menambahkan Service Account ke GA4 Property secara programatis.
 * 
 * Cara pakai:
 *   node scripts/setup-ga4-access.mjs
 * 
 * Prasyarat:
 *   1. File oauth-credentials.json sudah ada di root proyek (unduh dari GCP Console)
 *   2. GOOGLE_CLIENT_EMAIL dan GA_PROPERTY_ID sudah diisi di .env.local
 *   3. Google Analytics Admin API sudah diaktifkan di GCP Console
 */

import http from 'http';
import { URL } from 'url';
import fs from 'fs';
import { OAuth2Client } from 'google-auth-library';
import { exec } from 'child_process';

const PORT = 3333;
const REDIRECT_URI = `http://localhost:${PORT}`;
const SCOPES = ['https://www.googleapis.com/auth/analytics.manage.users'];

async function main() {
  console.log('\n╔══════════════════════════════════════════════════╗');
  console.log('║  🔧 Dawet Rengganis - GA4 Access Setup Tool     ║');
  console.log('╚══════════════════════════════════════════════════╝\n');

  // 1. Baca file OAuth credentials
  const credPath = './oauth-credentials.json';
  if (!fs.existsSync(credPath)) {
    console.error('❌ File oauth-credentials.json tidak ditemukan di root proyek!');
    console.error('   Pastikan Anda sudah mengunduh file JSON dari GCP Console');
    console.error('   dan meletakkannya di: /Users/bmitax/Documents/dawet-rengganis/oauth-credentials.json\n');
    process.exit(1);
  }

  const creds = JSON.parse(fs.readFileSync(credPath, 'utf-8'));
  const installed = creds.installed || creds.web;
  if (!installed || !installed.client_id || !installed.client_secret) {
    console.error('❌ Format file oauth-credentials.json tidak valid.');
    process.exit(1);
  }

  const { client_id, client_secret } = installed;
  console.log('✅ OAuth credentials berhasil dibaca.\n');

  // 2. Baca .env.local untuk mendapatkan Service Account Email & Property ID
  let serviceAccountEmail = '';
  let propertyId = '';

  const envFiles = ['.env.local', '.env'];
  for (const envFile of envFiles) {
    if (fs.existsSync(envFile)) {
      const envContent = fs.readFileSync(envFile, 'utf-8');
      for (const line of envContent.split('\n')) {
        const trimmed = line.trim();
        if (trimmed.startsWith('#') || !trimmed.includes('=')) continue;

        const eqIndex = trimmed.indexOf('=');
        const key = trimmed.substring(0, eqIndex).trim();
        const value = trimmed.substring(eqIndex + 1).trim().replace(/^["']|["']$/g, '');

        if (key === 'GOOGLE_CLIENT_EMAIL' && !serviceAccountEmail) serviceAccountEmail = value;
        if (key === 'GA_PROPERTY_ID' && !propertyId) propertyId = value;
      }
    }
  }

  if (!serviceAccountEmail) {
    console.error('❌ GOOGLE_CLIENT_EMAIL belum diisi di .env.local');
    console.error('   Tambahkan baris berikut di .env.local:');
    console.error('   GOOGLE_CLIENT_EMAIL=rengganis-analytics-reporter@dawet-rengganis.iam.gserviceaccount.com\n');
    process.exit(1);
  }

  if (!propertyId) {
    console.error('❌ GA_PROPERTY_ID belum diisi di .env.local');
    console.error('   Tambahkan baris berikut di .env.local:');
    console.error('   GA_PROPERTY_ID=123456789  (ambil dari Admin GA4 → Property Settings)\n');
    process.exit(1);
  }

  console.log('📋 Konfigurasi:');
  console.log(`   Service Account : ${serviceAccountEmail}`);
  console.log(`   GA4 Property ID : ${propertyId}`);
  console.log(`   Peran yang akan diberikan : Viewer\n`);

  // 3. Buat OAuth2 client dan URL login
  const oauth2Client = new OAuth2Client(client_id, client_secret, REDIRECT_URI);

  const authorizeUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
  });

  // 4. Jalankan server lokal untuk menerima callback OAuth
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url, REDIRECT_URI);
        const code = reqUrl.searchParams.get('code');
        const error = reqUrl.searchParams.get('error');

        if (error) {
          console.error(`\n❌ Login dibatalkan: ${error}`);
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<h1>❌ Login dibatalkan</h1><p>Anda bisa menutup halaman ini.</p>');
          server.close();
          reject(new Error(error));
          return;
        }

        if (!code) {
          res.writeHead(200, { 'Content-Type': 'text/plain' });
          res.end('Menunggu callback...');
          return;
        }

        console.log('✅ Kode otorisasi diterima. Menukar dengan access token...');

        // 5. Tukar kode otorisasi dengan token
        const { tokens } = await oauth2Client.getToken(code);
        console.log('✅ Access token berhasil didapatkan.\n');
        console.log('🔄 Menambahkan service account ke GA4 property...\n');

        // 6. Panggil GA Admin API untuk menambahkan service account
        const apiUrl = `https://analyticsadmin.googleapis.com/v1alpha/properties/${propertyId}/accessBindings`;

        console.log(`   API URL: ${apiUrl}\n`);

        const apiResponse = await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${tokens.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            user: serviceAccountEmail,
            roles: ['predefinedRoles/viewer'],
          }),
        });

        // Tangani respons yang mungkin bukan JSON
        const responseText = await apiResponse.text();
        let result;
        try {
          result = JSON.parse(responseText);
        } catch (parseErr) {
          console.error(`❌ API mengembalikan respons non-JSON (HTTP ${apiResponse.status}):`);
          console.error(responseText.substring(0, 500));
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`
            <div style="font-family:system-ui;max-width:600px;margin:60px auto;">
              <h1 style="color:#dc2626;">❌ Error API</h1>
              <p>HTTP Status: ${apiResponse.status}</p>
              <p>Pastikan <strong>Google Analytics Admin API</strong> sudah diaktifkan di Google Cloud Console.</p>
              <pre style="background:#f3f4f6;padding:16px;border-radius:8px;overflow:auto;font-size:12px;">${responseText.substring(0, 500)}</pre>
            </div>
          `);
          server.close();
          reject(new Error(`API returned HTTP ${apiResponse.status} with non-JSON response`));
          return;
        }

        if (apiResponse.ok) {
          console.log('╔══════════════════════════════════════════════════╗');
          console.log('║  🎉 BERHASIL!                                   ║');
          console.log('║  Service account telah ditambahkan sebagai       ║');
          console.log('║  Viewer di GA4 property Dawet Rengganis!         ║');
          console.log('║                                                  ║');
          console.log('║  Dashboard Analytics Anda sekarang akan          ║');
          console.log('║  menampilkan data RIEL dari Google Analytics.    ║');
          console.log('╚══════════════════════════════════════════════════╝\n');

          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`
            <div style="font-family:system-ui;max-width:500px;margin:60px auto;text-align:center;">
              <h1 style="color:#166534;">🎉 Berhasil!</h1>
              <p>Service account telah ditambahkan ke Google Analytics 4 Dawet Rengganis sebagai <strong>Viewer</strong>.</p>
              <p style="color:#6b7280;font-size:14px;">Anda bisa menutup halaman ini dan kembali ke terminal.</p>
            </div>
          `);
        } else {
          console.error('❌ Gagal menambahkan service account:');
          console.error(JSON.stringify(result, null, 2));

          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`
            <div style="font-family:system-ui;max-width:600px;margin:60px auto;">
              <h1 style="color:#dc2626;">❌ Gagal</h1>
              <p>Terjadi kesalahan saat menambahkan service account.</p>
              <pre style="background:#f3f4f6;padding:16px;border-radius:8px;overflow:auto;font-size:13px;">${JSON.stringify(result, null, 2)}</pre>
              <p style="color:#6b7280;font-size:14px;">Silakan periksa terminal untuk detail lebih lanjut.</p>
            </div>
          `);
        }

        server.close();
        resolve();
      } catch (err) {
        console.error('\n❌ Error:', err.message);
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Terjadi kesalahan.');
        server.close();
        reject(err);
      }
    });

    server.listen(PORT, () => {
      console.log('🌐 Membuka browser untuk login Google...');
      console.log('   Login menggunakan akun Gmail pemilik Google Analytics.\n');
      console.log('   Jika browser tidak terbuka otomatis, buka URL berikut secara manual:\n');
      console.log(`   ${authorizeUrl}\n`);

      // Buka browser secara otomatis (macOS)
      exec(`open "${authorizeUrl}"`);
    });
  });
}

main()
  .then(() => {
    console.log('Proses selesai. Anda bisa menutup terminal ini.\n');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Proses gagal:', err.message);
    process.exit(1);
  });
