# MyChecklist

Aplikasi senarai barang berbahasa Melayu. Gunakan folder kursus sebagai templat, atau cipta folder kosong untuk senarai sendiri. Templat bermula tanpa tanda.

- [Pasang APK Android 1.4.0](https://raw.githubusercontent.com/keyroul2001-star/app-downloads/main/mychecklist/MyChecklist-1.4.0.apk)
- [Buka versi web atau iPhone](https://keyroul2001-star.github.io/app-downloads/mychecklist/)
- [Kod antaramuka](../docs/mychecklist/)
- [Ujian dan semakan paparan](design-qa.md)

## Mula guna

Android memerlukan Android 8 atau lebih baharu dan Android System WebView yang menyokong modul JavaScript moden serta elemen dialog. Benarkan pemasangan melalui pemasang Android jika diminta oleh sistem. Untuk iPhone, buka pautan di Safari, pilih Kongsi dan pilih Tambah ke Skrin Utama. Buka aplikasi terpasang semasa dalam talian dan biarkan persediaan luar talian selesai sebelum memutuskan internet.

Ketik **Guna templat** untuk menyediakan enam barang kursus atau **Folder baharu** untuk bermula dengan senarai kosong. Ketik kotak untuk menanda dan nama untuk menyunting. Kuantiti dua bermaksud kedua-dua unit perlu disediakan sebelum satu baris itu ditanda.

## Paparan folder

- Anak panah kiri membawa anda ke **Folder saya**. Ketik ikon grid untuk memilih folder atau leret ke kiri atau kanan pada senarai. Tekan tiga titik untuk melihat nama penuh, menyunting, menyalin atau memadam folder.
- Bilangan siap, baki dan peratus di atas merangkumi seluruh folder. Pilih **Semua**, **Belum siap** atau **Siap** untuk menapis senarai. Nombor di sisi kategori menunjukkan bilangan baris yang sepadan dengan penapis itu.
- Tanda semak kuning dan nama berpalang menunjukkan barang yang siap. Jika menanda atau membuang tanda semasa menapis, ketik **Buat asal** untuk membatalkan perubahan terakhir.

## Kategori barang

Tekan **Tambah barang** atau nama barang sedia ada. Ketik **Kategori** dan pilih satu daripada 144 kategori dalam 12 kumpulan. Sebagai contoh, untuk “Kasut Kulit”, ketik **Kasut** atau **Pakaian** dalam **Pilihan pantas**. Ketik **Tambah barang** atau **Simpan perubahan** untuk menyimpan. Pilihan kategori tidak mengubah ikon, kuantiti atau tanda siap.

- Leret bar kumpulan untuk menapis senarai. Tekan **Semua** untuk melihat semula semua pilihan, termasuk **Tanpa kategori**.
- **Digunakan** menyenaraikan kategori daripada barang yang masih tersimpan pada peranti. Kategori dalam folder semasa didahulukan.
- Untuk kategori sendiri, taip sehingga 50 aksara dalam ruang carian dan tekan **Guna** bersama nama yang ditaip. Jika nama sudah ada, pilih sahaja hasil carian.
- Tekan **×** atau ketik di luar panel pilihan untuk kembali ke borang tanpa mengubah kategori.

Semua kategori berfungsi di luar talian. Nama kategori dipaparkan dalam huruf besar. Jika anda menyimpan “Elektronik”, tajuk senarai memaparkan **ELEKTRONIK** dan sandaran mengekalkan “Elektronik”. Ketik tajuk sekali untuk menutup kumpulan dan ketik sekali lagi untuk membukanya. Tanda siap dan kuantiti kekal.

## Ikon barang dan folder

1. Tekan **Tambah barang** dan taip nama. Contohnya, “Charger Phone” memberi cadangan **Pengecas** manakala “Ring Light” memberi cadangan **Lampu cincin**.
2. Semak pratonton ikon di atas senarai pilihan. Leret bar kumpulan atau ketik **Cari** jika mahu menukar ikon. Memilih ikon sendiri mengunci pilihan itu semasa nama berubah.
3. Ketik **Auto** untuk menggunakan cadangan semula. Semasa menyunting barang lama, ikon tersimpan dikekalkan sehingga anda memilih ikon lain atau mengetik **Auto**.
4. Tekan **Tambah barang** atau **Simpan perubahan**.

Untuk menukar ikon folder, buka **Pilihan folder → Sunting folder**. Kedua-dua ikon AADK masih berada dalam kumpulan **Kursus**.

Terdapat 219 ikon dalam 15 kumpulan. Ini termasuk 112 ikon 3D dalam kumpulan **Alat tulis**, **Busana**, **Peranti**, **Penjagaan**, **Makanan**, **Rumah** dan **Aktiviti**. Semua ikon serta cadangan BM dan Inggeris tersedia di luar talian. Gunakan versi 1.3.0 atau lebih baharu untuk mengimport sandaran yang menggunakan ikon baharu.

## Sentuhan dan kemas kini

Butang, ikon dan tanda semak memberi kesan tekan 3D yang singkat. Anda boleh terus mengetik atau beralih penapis semasa animasi berlangsung. Gerakan mengikut tetapan pengurangan gerakan pada peranti yang menyokongnya.

Semakan berjalan ketika aplikasi dibuka dan apabila kembali dari latar. Apabila versi yang lebih baharu tersedia, panel menunggu sehingga borang dan menu ditutup. **Nanti** menangguhkan tawaran untuk sesi semasa. Pilih **Tetapan → Kemas kini** untuk kembali pada bila-bila masa.

## Simpanan

APK menyimpan senarai dalam SQLite pada telefon. PWA menggunakan IndexedDB pada peranti dan profil pelayar yang digunakan. Setiap pemasangan mempunyai simpanan sendiri. Tiada akaun atau penyegerakan awan. Kandungan senarai tidak dimuat naik ke GitHub. Aplikasi menyemak versi melalui internet. Rekod pengguna berasingan daripada fail pemasangan dan cache aplikasi.

Gunakan **Tetapan → Eksport sandaran** sebelum berpindah peranti, menyahpasang atau membersihkan data. Simpan JSON di tempat peribadi kerana kandungannya boleh dibaca. **Pulihkan sandaran** akan mengesahkan fail dan meminta pengesahan sebelum mengganti senarai. Simpan salinan semasa terlebih dahulu. Jika draf tertutup atau simpanan terganggu, buka **Tetapan → Teruskan draf**.

## Binaan

Jalankan dari direktori akar repositori dengan Node.js 22+, OpenJDK 17 atau 21, zip, unzip dan Android SDK Platform 35 berserta Build Tools 35.0.0. Tetapkan ANDROID_HOME.

```sh
node --test mychecklist/tests/*.test.mjs
node mychecklist/cache.mjs --check
bash mychecklist/build.sh
node mychecklist/verify.mjs
```

Fail build/aligned.apk ialah hasil binaan tanpa tandatangan untuk pembangun. Fail pemasangan pengguna ialah MyChecklist-1.4.0.apk dalam direktori mychecklist. GitHub Actions membina kod dengan kebenaran baca sahaja dan memeriksa sijil, metadata, versi, aset serta SHA-256 APK keluaran.

Untuk menjalankan ujian pelayar, sediakan Playwright dan Chromium dalam persekitaran pembangunan. Dalam satu terminal, jalankan `node mychecklist/dev.mjs --port 4310`. Dalam terminal lain, jalankan arahan berikut dengan Chromium dan WebKit tersedia. Gunakan CHROMIUM_PATH untuk menetapkan lokasi Chrome jika perlu.

```sh
node mychecklist/tests/browser.cjs
node mychecklist/tests/update.cjs
node mychecklist/tests/mobile.cjs chromium
node mychecklist/tests/mobile.cjs webkit
```

Ujian perubahan versi menggunakan salinan sementara dan tidak menerbitkan versi ujian. Ujian Android dalam GitHub Actions menggunakan emulator bersih. Jangan jalankan skrip penyediaan emulator pada telefon peribadi.

## Keluaran seterusnya

1. Tingkatkan BUILD dan VERSION dalam docs/mychecklist/model.js. Selaraskan versionCode dan versionName dalam AndroidManifest.xml. Isi nota keluaran dalam mychecklist/notes.txt. Semak keperluan minimum dan uji migrasi sekiranya struktur data berubah.
2. Jana semula cache dengan `node mychecklist/cache.mjs`. Jalankan ujian dan bina APK baharu dengan `bash mychecklist/build.sh`.
3. Pada mesin pemilik, letakkan MyChecklist.p12 dan fail password di direktori peribadi di luar repositori. Tetapkan pemboleh ubah persekitaran MYCHECKLIST_SIGNING_DIR ke direktori itu. Gunakan `node mychecklist/sign.mjs` dengan OpenSSL untuk menandatangani APK dan latest.json. Jangan commit kunci atau fail kata laluan.
4. Uji pemasangan di atas versi sebelumnya bersama data ujian. Semak pembatalan, percubaan semula, pengesahan pakej, pemulihan dan paparan luar talian. Pastikan sijil asal kekal sama. Muat naik APK bernama mengikut versi, metadata, kod dan aset yang sepadan dalam satu perubahan.
5. Semak GitHub Actions, muat turun APK daripada pautan awam dan sahkan cap jarinya. Semak juga GitHub Pages selepas penerbitan. Pengguna boleh memilih **Nanti** dan kembali melalui **Tetapan → Kemas kini**.

Pemasangan APK tetap memerlukan pengesahan Android. Muat turun boleh berjalan dengan panel ditutup selagi proses aplikasi hidup. Selepas proses dihentikan, semak versi semula dan sambung muat turun melalui panel. Fail sementara hanya disambung apabila sumber menyokong permintaan julat yang serasi. PWA memeriksa fail dalam cache berasingan dan menunggu persetujuan muat semula bagi tetingkap aktif.

Lesen DM Sans dan Lucide terdapat dalam docs/mychecklist/art.
