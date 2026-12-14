# DSP Request Konsumsi V19 — Formulir + Dashboard GA

## Satu aplikasi, dua akses
- Saat link dibuka, pengguna langsung melihat formulir pengajuan V18.
- Tombol **Dashboard GA** tersedia di header.
- Dashboard meminta sandi Admin sebelum menampilkan analitik.
- Dashboard membaca spreadsheet yang sama melalui Apps Script.
- Form PDF, master jabatan, tanda tangan tempel/kamera, dan alur WhatsApp dari V18 dipertahankan.

## Upload GitHub
1. Ekstrak ZIP ini.
2. Upload **seluruh isi folder** ke root repository yang saat ini digunakan aplikasi Request Konsumsi (replace file dengan versi V19).
3. Pastikan semua PDF template, logo, manifest, dan master.json ikut ter-upload.
4. Deploy ulang di Vercel.

## Apps Script
File `Code.gs` dalam paket adalah backend terpadu. Jika Apps Script yang sedang aktif sudah memakai kode terpadu V2/V3 dan URL deployment yang sama, tidak perlu menempel ulang.
Jika belum:
1. Backup Code.gs lama.
2. Tempel seluruh isi Code.gs dari paket ini.
3. Simpan, jalankan `testConnection`, lalu Deploy > Manage deployments > Edit > New version > Deploy.
4. URL yang dikonfigurasi pada `app.js` dan `ga-dashboard.js` adalah:
   https://script.google.com/macros/s/AKfycbw7hklFEehjfn1_8mlG14EdyCeihHAiv34ITbj2TqUs8BU_fp4bW2iQE6HN9rQqZBIt/exec

## Kode dashboard
PIN awal: `Admin123` (diperiksa server Apps Script, tidak disimpan di HTML).
Ganti konstanta `GA_ADMIN_CODE` pada `Code.gs` sebelum pemakaian operasional dan deploy versi baru.
PIN bersama dapat diketahui/dibagikan, jadi ini pembatasan dasar, bukan autentikasi identitas individual.

## Data yang tersedia
Backend membaca sheet sesuai FORM_MAP dan struktur penyimpanan Desember 2026:
- tanggal 1–31, empat kolom per hari, mulai kolom E
- data jabatan pada baris 7–29
- nilai pada spreadsheet adalah jumlah Kotak + Bungkus per slot.
Dashboard menampilkan total porsi harian, rekap departemen, empat slot makan, dan total bulan Desember.
Nama pemohon, status approval, dan rincian Kotak/Bungkus terpisah tidak tersedia dalam struktur data backend yang diberikan.

## Catatan penting
- Jangan hapus spreadsheet atau sheet yang sudah ada.
- Pengajuan form tetap memakai `doPost` dan API token lama.
- Tes satu pengajuan dummy setelah deploy dan pastikan data masuk ke sheet yang benar.
- Karena browser memakai `no-cors`, konfirmasi simpan tetap perlu diperiksa pada Google Spreadsheet.
