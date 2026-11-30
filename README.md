# RuangTunggu Admin (Web)
Website admin untuk mengatur antrean & loket. HTML + CSS + JavaScript (tanpa build), terhubung ke Firebase project `ruangtunggu-289e0`.

## Menjalankan
Buka lewat server lokal (modul ES tidak jalan dari file://):  `npx serve .`  atau  `python -m http.server 8080`

## Setup Firebase (wajib, sekali saja)
1. Console > Project settings > Add app > Web. Salin seluruh objek `firebaseConfig` dari konfigurasi Web ke `js/firebase-config.js` agar API key dan app ID cocok. Jangan mengganti API key dengan key sembarang.
2. `adminEmails` di `js/firebase-config.js` berisi email admin yang diizinkan: `dndaauliaa03@gmail.com`, `faridabdul938@gmail.com`, `miyykya@gmail.com`, `putriimendy@gmail.com`, dan `revaadinta466@gmail.com`.
3. Authentication > Sign-in method: aktifkan Email/Password. Setiap admin pilih **Daftar** dengan email yang diizinkan, membuat kata sandi minimal 6 karakter, lalu membuka tautan verifikasi Firebase. Sesudah itu admin dapat masuk dengan email dan kata sandi yang dibuat. UID tidak perlu dimasukkan manual. Kata sandi tidak disimpan di kode.
4. Authentication > Settings > Authorized domains: tambahkan domain tempat web di-host.
5. Rules Firestore (gabungkan dengan rules yang sudah ada; pakai `rules_version = '2'`). Ganti email pada `isAdmin()` agar sama dengan `adminEmail`, lalu terbitkan rules:
```
function isAdmin(){ return request.auth != null && request.auth.token.email in ['dndaauliaa03@gmail.com', 'faridabdul938@gmail.com', 'miyykya@gmail.com', 'putriimendy@gmail.com', 'revaadinta466@gmail.com'] && request.auth.token.email_verified == true; }
match /{path=**}/queues/{id}             { allow read, write: if isAdmin(); }
match /patients/{uid}/notifications/{id} { allow create, update: if isAdmin(); }
match /poli/{id}                         { allow write: if isAdmin(); }
```

## Fitur
- Sign-in dan pendaftaran admin dibatasi ke email terverifikasi yang diizinkan di konfigurasi dan Firestore Rules
- Kontrol Loket: Panggil Berikutnya, Jeda/Lanjutkan, Panggil nomor tertentu, Selesai, Batal (realtime)
- Semua Antrean: cari dan filter status
- Pengaturan Poli: jam mulai dan rata-rata waktu konsultasi
- Setiap aksi memperbarui field antrean yang sama dengan aplikasi mobile dan mengirim notifikasi in-app ke pasien
