# RuangTunggu Admin (Web)
Website admin untuk mengatur antrean & loket. HTML + CSS + JavaScript (tanpa build), terhubung ke Firebase project `ruangtunggu-289e0`.

## Menjalankan
Buka lewat server lokal (modul ES tidak jalan dari file://):  `npx serve .`  atau  `python -m http.server 8080`

## Setup Firebase (wajib, sekali saja)
1. Console > Project settings > Add app > Web. Salin `appId` ke `js/firebase-config.js`.
2. Atur `adminEmail` di `js/firebase-config.js` ke email admin yang akan digunakan.
3. Authentication > Sign-in method: aktifkan Email/Password. Daftar dengan email tersebut, buka tautan verifikasi yang dikirim, lalu masuk. UID tidak perlu dimasukkan manual.
4. Authentication > Settings > Authorized domains: tambahkan domain tempat web di-host.
5. Rules Firestore (gabungkan dengan rules yang sudah ada; pakai `rules_version = '2'`). Ganti email pada `isAdmin()` agar sama dengan `adminEmail`, lalu terbitkan rules:
```
function isAdmin(){ return request.auth != null && request.auth.token.email == 'revaadinta466@gmail.com' && request.auth.token.email_verified == true; }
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
