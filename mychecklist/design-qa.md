# Semakan MyChecklist 1.0.3

20 Disember 2026 · Waktu Malaysia

[Binaan Android dan ujian versi 1.0.3](https://github.com/keyroul2001-star/app-downloads/actions/runs/50581021736)

## Pilihan ikon

Buka **Tambah barang** atau **Pilihan folder → Sunting folder**. Di bahagian **Ikon**, terdapat tiga kumpulan dengan 14 pilihan setiap satu.

| Kumpulan | Pilihan |
| --- | --- |
| Asal | Beg, kerja, bagasi, dapur, folder, kad, surat, baju, seluar, kasut, pengecas, kotak, kamera dan perjalanan |
| Pakaian | Kemeja putih, seluar slack, kasut kulit, stokin, tali pinggang, batik, seluar trek, kasut sukan, kemeja-T berkolar, pakaian solat, boxer, selipar, songkok dan samping |
| Keperluan | Gambar pasport, tandatangan pengetua, pengesahan salinan, wang tunai, alat tulis, klip kertas, pad nota, pen penanda, tuala, baldi, jarum dan benang, minyak angin, minyak luka dan ubat-ubatan |

1. Taip **Kasut sukan** semasa menambah barang. Semak tab Pakaian dan gambar kasut sukan yang berbingkai kuning.
2. Pilih **Keperluan → Tuala** dan ubah nama. Semak bahawa pilihan manual kekal.
3. Simpan, buka semula dan semak gambar pada baris barang. Cuba tukar ikon folder pula.
4. Buka semula tanpa internet selepas persediaan luar talian selesai. Semak ketiga-tiga kumpulan.

## Ujian dan had

- Sembilan ujian Node.js merangkumi cadangan nama, integriti ikon, sandaran lama dan baharu, semakan kuantiti, kiraan serta leretan.
- Ujian sentuhan Chromium dan WebKit memilih kesemua 42 ikon selepas pelayan dimatikan. Ujian juga menyemak 28 imej, draf, pilihan manual, suntingan serta ikon folder selepas muat semula.
- Ujian pelayar meliputi sandaran dan pemulihan, input berulang, 200 leretan, 10,000 barang dan kemas kini PWA.
- Naik taraf Android 1.0.2 ke 1.0.3 dalam mod kapal terbang mengekalkan dua tanda daripada enam barang, baki empat dan paparan 33%. Pelancaran bersih luar talian turut lulus.
- Ujian peranti menggunakan emulator Android 15 dan pelayar di Linux. Prestasi pada telefon fizikal dan pemasangan melalui Safari pada iPhone belum diuji.

## Pengenalan keluaran

- Pakej Android `my.kai.mychecklist`, kod versi 4 dan API minimum 26.
- SHA-256 APK `caba3508ff8adb6a0736bb03ad3193e3bb38b1546e3a5a1a06c5e1017d872811`
- SHA-256 sijil `31c34dc3fc90c253482ae924811d1af345afa7155ff827e51af1c951cfdcbb2f`

---

# Semakan MyChecklist 1.0.2

20 Disember 2026 · Waktu Malaysia

[Binaan dan log ujian GitHub Actions](https://github.com/keyroul2001-star/app-downloads/actions/runs/50555443956)

## Cara menyemak kiraan

1. Pilih **Guna templat** pada folder kursus. Enam barang bermula tanpa tanda.
2. Tanda **MyKad**, **Surat tawaran** dan **Kasut hitam**. Semak 3/6 siap, baki 3 dan 50%.
3. Sediakan dua helai kemeja putih, kemudian tanda **Kemeja putih × 2** sekali. Semak 4/6 siap, baki 2 dan 67%.
4. Ketik **Belum siap**. Tanda satu lagi barang dan pilih **Buat asal**. Semak barang kembali pada tempat asal.
5. Buka semula aplikasi. Bandingkan kiraan serta barang dalam penapis **Siap** dan **Belum siap**.

## Keputusan

| Perkara | Keputusan | Skop |
| --- | --- | --- |
| Kiraan dan salinan | Lulus | Enam ujian Node.js merangkumi kuantiti, pengumpulan, salinan, format sandaran, sempadan leretan dan folder kosong. |
| Ketikan berulang | Lulus | Dalam Chrome, 100 klik terprogram mengembalikan status asal. 101 klik mengubahnya. Status kekal selepas aplikasi dimuat semula. |
| Leretan | Lulus | 200 leretan menggunakan input penuding simulasi dengan gerakan dikurangkan. Ujian berasingan meliputi pertukaran arah dan skrol menyerong. Tiada tanda berubah. |
| Simpanan gagal | Lulus | Transaksi IndexedDB sengaja dibatalkan. Status asal dipulihkan dan draf kekal sehingga cubaan semula berjaya. |
| Dua tetingkap | Lulus | Satu tetingkap menyimpan perubahan semasa tetingkap kedua membuka dialog. Perubahan muncul di tetingkap kedua selepas dialog ditutup. |
| Senarai besar | Lulus | 100 folder, 10,000 barang termasuk satu folder berisi 1,000 barang. Ujian meliputi carian, tanda, eksport, import dan penolakan fail rosak. |
| Kemas kini web | Lulus | Versi ujian baharu dimuatkan dalam cache berasingan. Pilihan Nanti dan pemasangan manual diuji. Tanda kekal selepas muat semula. |
| Integriti fail | Lulus | Sijil asal, versi, semakan SHA-256, tandatangan metadata serta padanan kandungan APK dengan binaan. Alat pengesahan menolak APK terpotong dan metadata yang diubah. |
| Sentuhan pada web | Lulus | Chrome 158 dan WebKit 26.5 pada Linux. Penapis, buat asal, salin, semat, sunting kuantiti, batal pemadaman dan buka semula selepas pelayan tempatan dimatikan. |
| Paparan | Lulus | Semakan ruang senarai dan butang pada 320 × 568, 360 × 740, 430 × 932 dan 844 × 390. Semakan visual tambahan pada 390 × 844. |
| Naik taraf Android | Lulus | Pemasangan APK 1.0.2 di atas 1.0.0 tanpa membuang data. MyKad dan Kemeja putih × 2 kekal bertanda, Surat tawaran belum siap, 2/6, baki 4 dan 33%. |
| Mod kapal terbang | Lulus | Selepas data ujian dikosongkan dalam emulator, aplikasi berjaya dimulakan tanpa talian. Satu tanda kekal selepas proses dihentikan dan dibuka semula. Penapis Siap serta pembatalan tanda berfungsi. |
| Label Android | Lulus untuk label teks | WebView melaporkan kelas CheckBox tetapi penanda checked dalam UI Automator kekal false. Label status tersurat, nombor 17% serta 33%, hasil penapis dan paparan tanda diperiksa secara berasingan. |

Tiga bacaan TotalTime daripada Android Activity Manager untuk 1.0.2 pada emulator ialah 1,208 ms selepas naik taraf, 1,124 ms selepas data ujian dikosongkan dan 1,166 ms semasa dibuka semula. Angka ini mengukur pelancaran Activity. Masa sehingga senarai boleh digunakan dan persentil ke-95 masih belum diukur.

## Batas ujian

Ujian Android menggunakan emulator API 35. Ujian WebKit pada Linux tidak mewakili keseluruhan pengalaman pemasangan melalui Safari pada iPhone. Aplikasi menyimpan data dalam SQLite melalui SQLiteOpenHelper di Android dan IndexedDB di web. Setiap pemasangan mempunyai simpanan berasingan. Versi 1.0.2 menggunakan skema pangkalan data yang sama dengan versi 1.0.0.

| Sasaran | Status |
| --- | --- |
| Pelancaran p95 di bawah 2 saat dan respons p95 di bawah 100 ms | Belum diukur pada telefon fizikal. |
| 99% bingkai tepat masa pada 60, 90 dan 120 Hz | Belum diukur pada telefon fizikal. |
| Penggunaan 30 minit dan perubahan memori | Belum diuji bagi keseluruhan tempoh. |
| Storan penuh dan aplikasi dihentikan semasa transaksi aktif | Ujian pembatalan transaksi terprogram sudah dijalankan. Keadaan sebenar belum diuji. |
| Kemas kini dengan rangkaian terputus pada 50%, pembatalan pemasang dan penyambungan semula | Belum diuji melalui antara muka pemasang Android. |
| Migrasi skema yang gagal | Tiada migrasi skema diperlukan bagi versi ini. Pemulihan migrasi belum diuji. |
| TalkBack, VoiceOver dan teks dibesarkan pada telefon | Belum diuji dengan pembaca skrin sebenar. |

## Pengenalan keluaran

- Pakej Android `my.kai.mychecklist`, kod versi 3 dan API minimum 26.
- SHA-256 APK `81716abc6db9dc7251782446788dba33eb251a551d8792d99936425372e9fbef`
- SHA-256 sijil `31c34dc3fc90c253482ae924811d1af345afa7155ff827e51af1c951cfdcbb2f`
