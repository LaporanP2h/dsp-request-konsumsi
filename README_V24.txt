DSP REQUEST KONSUMSI — V24 PREVIEW PACKAGE

Perubahan pada paket ini:
1. Halaman pertama meminta pengguna memilih departemen sebelum formulir ditampilkan.
2. Formulir tetap menggunakan template PDF dan master jabatan dari V23.
3. Pengguna dapat menambahkan baris jabatan tambahan. Baris tambahan dicetak pada halaman lampiran PDF agar tidak hilang dari dokumen.
4. Tampilan mobile dan dashboard GA V23 dipertahankan.

PENTING — STATUS IMPLEMENTASI
Paket ini adalah V24 PREVIEW untuk alur pemilihan departemen dan baris tambahan. Fitur arsip pengajuan, tombol revisi yang memuat ulang snapshot, nomor revisi, penyimpanan PDF lama ke Drive, serta persetujuan revisi setelah PO GA difinalkan BELUM diimplementasikan pada backend ini.

Backend Code.gs yang disertakan masih menggunakan struktur matriks Desember 2026 dan API lama. Formulir tetap dibatasi pada Desember 2026. Baris tambahan dicantumkan di lampiran PDF, tetapi tidak masuk ke matriks jabatan lama.

CARA UJI FRONTEND
1. Ekstrak ZIP.
2. Upload seluruh isi folder ke repository GitHub/Vercel sebagai pengganti versi uji.
3. Buka aplikasi: halaman pilih departemen harus tampil lebih dahulu.
4. Pilih departemen, isi formulir, coba tombol Tambah baris jabatan, lalu buat PDF.
5. Pastikan halaman lampiran memuat baris tambahan.

Jangan gunakan sebagai sistem produksi sebelum backend arsip/revisi diselesaikan dan diuji pada salinan spreadsheet.


INTEGRASI BACKEND V24 (UJI AWAL)
- app.js diarahkan ke URL Apps Script V24 yang diberikan pemilik.
- Payload memakai action=submitRequest dan department_id dari MASTER_DEPARTEMEN.
- Rincian disimpan per jabatan dan periode makan (Pagi, Siang, Sore, Shift 2).
- Browser memakai mode no-cors; respons API tidak dapat dibaca oleh frontend. Verifikasi penyimpanan langsung di tab PENGAJUAN dan DETAIL_PENGAJUAN_VERSI.
- Pemetaan INFRA DAN PROJECT diarahkan ke DEP-009 (Infra); jika pengajuan harus mewakili Project, pemetaan perlu keputusan bisnis sebelum produksi.
- Fitur revisi dari UI, arsip PDF Drive, autentikasi pengirim, dan dashboard berbasis API belum dihubungkan pada paket uji ini.
- Jangan gunakan untuk data operasional produksi sebelum verifikasi end-to-end dan pengamanan akses.
