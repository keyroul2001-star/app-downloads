# MyChecklist 1.4.0

28 Disember 2026 · Android, web dan iPhone

## Ruang senarai

Ujian Chromium menggunakan folder contoh 57 barang dengan satu tanda siap, nama folder pendek, ikon AADK dan ruang paparan 360 × 736 piksel CSS. Kedua-dua versi menggunakan data ujian dan saiz tulisan yang sama. Kiraan di bawah hanya merangkumi baris yang kelihatan sepenuhnya.

| Ukuran | 1.3.0 | 1.4.0 |
| --- | ---: | ---: |
| Tinggi header | 195 px | 93 px |
| Kedudukan atas kawasan senarai | 258 px | 154 px |
| Baris penuh sebelum menatal | 6 | 9 |
| Lebar kawasan sentuhan kotak semak | 49 px | 49 px |

Logo dan nama folder berkongsi satu baris. Status, bar kemajuan dan peratus berkongsi baris di bawahnya. Nama yang panjang boleh menggunakan dua baris dan nama penuh tersedia dalam menu tiga titik. Ketik grid untuk memilih folder, termasuk ketika melihat **Belum siap**. Nombor di sebelah tajuk kategori mengikut penapis yang dipilih.

## Semakan interaksi

1. Tukar penapis beberapa kali, termasuk pertukaran arah semasa animasi. Pastikan header dan butang kekal pada kedudukan yang sama serta setiap penapis mengingati kedudukan tatalannya.
2. Tanda satu barang dan ketik semula sebelum lantunan selesai. Semak warna kotak, nama barang, bilangan siap dan baki, peratus serta nilai pembaca skrin.
3. Dalam **Belum siap**, tanda satu barang dalam kategori berbilang baris dan tekan **Buat asal**. Pastikan barang dan bilangan kategori kembali seperti semula.
4. Uji buka dan tutup kategori, kawalan gerakan dikurangkan, pilihan ikon dan borang pada skrin kecil dan melintang.
5. Pasang 1.4.0 di atas 1.3.0 dalam emulator Android 15 tanpa rangkaian. Semak tanda siap dan kategori selepas aplikasi dihentikan dan dibuka semula.

Ujian mengukur susun atur dan keadaan kawalan. Kadar bingkai sebenar bergantung pada peranti dan versi WebView.

## Pengenalan keluaran

- APK Android versi 1.4.0 (binaan 8)
- SHA-256 `b652beb8f6203aeb04d672bcfa7be68ed4b27202852e26cad40a11c4dc453ae5`

---

# MyChecklist 1.3.0

20 Disember 2026 · Android, web dan iPhone

## Kategori dan ikon

- Tajuk **ELEKTRONIK** dipaparkan dalam huruf besar walaupun ejaan yang disimpan ialah “Elektronik”. Nama barang kekal seperti yang ditaip.
- Ketik tajuk untuk menutup atau membuka kumpulan. Anak panah berputar mengikut keadaan senarai. Ketik sekali lagi semasa animasi untuk menukar arah.
- **Tambah barang** memaparkan ikon semasa anda menaip. Cuba “Charger Phone” untuk **Pengecas**, “Phone Case” untuk **Sarung telefon** atau “Ring Light” untuk **Lampu cincin**.
- Selepas anda memilih ikon sendiri, menukar nama tidak menggantikan ikon itu. Ketik **Auto** untuk menerima cadangan semula.
- Terdapat 219 ikon dalam 15 kumpulan. Tujuh kumpulan baharu mengandungi 16 ikon setiap satu. Antara pilihan baharu ialah sampul surat, baju Melayu, gimbal, minyak wangi, beras, seterika dan topi keledar.

## Semakan keluaran

1. Semak semua nama, pilihan carian dan gambar luar talian. Pastikan setiap ikon baharu mempunyai gambar tersendiri.
2. Buka dan tutup kategori ketika tatalan berada di tengah senarai. Uji leretan menegak dan mendatar, ketikan pantas serta tetapan pengurangan gerakan.
3. Cuba ikon automatik dan manual, kemudian semak draf, perubahan nama, kuantiti, penapis siap dan sandaran.
4. Pasang versi ini di atas 1.2.0 dalam emulator Android 15. Semak dua tanda siap, tukar kategori MyKad dan buka semula aplikasi tanpa rangkaian.

Ujian menggunakan data rekaan. Kelancaran paparan sebenar bergantung pada peranti dan versi WebView.

## Pengenalan keluaran

- APK Android versi 1.3.0 (binaan 7)
- SHA-256 `6c867659365a60213ee8f7a6c0a701b5417334100893e3098a6fb27ee60c63e5`

---

# MyChecklist 1.2.0

20 Disember 2026 · Android, web dan iPhone

## Pilih kategori tanpa menaip

Ketik **Tambah barang** atau nama barang yang hendak disunting. Tekan **Kategori**. Jika nama barang ialah “Kasut Kulit”, **Kasut** dan **Pakaian** muncul dalam **Pilihan pantas**. Pilih satu dan simpan. Ketika menyunting, kategori semasa ditanda dengan warna kuning dan tanda semak.

Kesemua 144 pilihan tersedia di luar talian. Dalam paparan **Semua**, empat pilihan di atas hanya dipaparkan sekali. Tekan nama kumpulan untuk melihat kesemua 12 pilihan dalam kumpulan itu. Kategori yang pernah dibuat sendiri boleh dipilih semula dalam **Digunakan** selagi masih ada barang yang menggunakannya.

| Kumpulan | Kategori |
| --- | --- |
| Pakaian | Pakaian, Kasut, Pakaian formal, Pakaian kasual, Pakaian sukan, Pakaian tradisional, Pakaian seragam, Pakaian tidur, Pakaian dalam, Stokin, Selipar dan sandal, Aksesori pakaian |
| Dokumen | Dokumen, Kad pengenalan, Surat rasmi, Borang, Sijil, Salinan disahkan, Gambar pasport, Rekod perubatan, Dokumen bank, Insurans, Lesen dan permit, Resit dan bil |
| Kursus dan kerja | Kursus, Lapor diri, Alat tulis, Buku dan nota, Bahan rujukan, Fail dan folder, Peralatan pejabat, Kad dan tag nama, Keperluan kerja, Latihan fizikal, Peperiksaan, Pembentangan |
| Penjagaan diri | Penjagaan diri, Kelengkapan mandi, Penjagaan mulut, Penjagaan rambut, Penjagaan kulit, Alat cukur, Wangian, Kebersihan wanita, Kesihatan, Ubat-ubatan, Pertolongan cemas, Penjagaan mata |
| Asrama dan rumah | Asrama, Keperluan, Kelengkapan tidur, Tuala, Dobi, Penyimpanan, Kelengkapan bilik, Kebersihan rumah, Kunci dan keselamatan, Jahitan, Perabot, Peralatan elektrik |
| Gajet | Elektronik, Telefon, Komputer, Pengecas dan kabel, Bateri dan kuasa, Audio, Kamera, Storan digital, Aksesori gajet, Rangkaian internet, Peralatan rakaman, Siaran langsung |
| Perjalanan | Perjalanan, Beg dan bagasi, Dokumen perjalanan, Tiket, Penginapan, Wang tunai, Kad pembayaran, Pengangkutan, Bekalan perjalanan, Perlindungan hujan, Navigasi, Cenderamata |
| Ibadah | Ibadah, Pakaian solat, Sejadah, Al-Quran, Buku doa, Keperluan wuduk, Keperluan masjid, Sedekah, Ramadan, Hari raya, Haji dan umrah, Kelengkapan ihram |
| Dapur | Barang dapur, Makanan, Minuman, Bahan kering, Bahan basah, Buah-buahan, Sayur-sayuran, Makanan sejuk beku, Snek, Bekal makanan, Peralatan memasak, Bekas makanan |
| Keluarga | Keperluan bayi, Penyusuan, Lampin, Pakaian kanak-kanak, Mainan, Keperluan sekolah, Warga emas, Haiwan peliharaan, Hadiah, Majlis, Hiasan, Pindah rumah |
| Sukan dan hobi | Sukan, Gim, Larian, Bola sepak, Badminton, Renang, Berbasikal, Perkhemahan, Pendakian, Memancing, Seni dan kraf, Alat muzik |
| Kenderaan dan alat | Kereta, Motosikal, Dokumen kenderaan, Aksesori kenderaan, Alat ganti, Penjagaan kenderaan, Peralatan, Alat pertukangan, Peralatan keselamatan, Kit kecemasan, Berkebun, Penternakan |

## Ujian kategori

- **Tambah barang** — pilih Kasut untuk “Kasut Kulit” dengan kuantiti 3. Pastikan ikon kasut kulit dan kuantiti kekal.
- **Sunting barang** — uji kategori sendiri, taip beberapa perkataan, kosongkan dengan **Tanpa kategori**, pilih semula dan tutup panel tanpa mengubah pilihan.
- **Skrin sentuh** — semak saiz butang dan paparan dalam Chromium dan WebKit pada 320 × 568, 390 × 844 dan 844 × 390.
- **Android 15** — pasang versi 1.2.0 di atas 1.1.0 yang mempunyai dua tanda siap. Ubah kategori MyKad daripada Dokumen kepada Kad pengenalan. Selepas aplikasi ditutup paksa, buka folder dan semak kategori serta dua tanda siap.

Ujian menggunakan data rekaan. Paparan papan kekunci dan saiz fon boleh berbeza mengikut peranti.

## Pengenalan keluaran

- APK Android versi 1.2.0 (binaan 6)
- SHA-256 `bbfc02a06df5a3f16dfad3b6c6d98d0bff617c246b937affc7064c070f13dbe8`

---

# MyChecklist 1.1.0

20 Disember 2026 · Android, web dan iPhone

**107 pilihan ikon** boleh digunakan pada barang atau folder. Buka **Tambah barang** atau **Pilihan folder → Sunting folder**. Di bahagian **Ikon**, pilih **Kursus** atau tekan **Cari** dan taip `AADK`. Ketik gambar yang dikehendaki dan simpan.

| AADK 3D | AADK 2D |
| :---: | :---: |
| <img width="176" alt="Lencana AADK bertekstur timbul" src="../docs/mychecklist/art/plus/aadk-3d.webp"> | <img width="176" alt="Lencana AADK dengan warna rata" src="../docs/mychecklist/art/plus/aadk-rata.webp"> |

Kedua-duanya ialah olahan visual untuk pengenalan folder dan barang. Ikon pelancar MyChecklist kekal sama. Untuk dokumen rasmi, gunakan fail asal yang dibekalkan oleh agensi.

## Galeri ikon 3D baharu

Setiap gambar dibaca mengikut baris dari kiri ke kanan. Dalam aplikasi, setiap objek boleh dipilih secara berasingan.

| Kursus | Kursus dan asrama |
| :---: | :---: |
| <img width="292" alt="Tag nama, Tali leher, Blazer, Fail dokumen, Borang kesihatan, Sijil, Jam tangan, Buku rujukan, Pen serlah" src="../docs/mychecklist/art/plus/1.webp"> | <img width="292" alt="Kalkulator, Sejadah, Wisel, Cadar, Bantal, Selimut, Penyangkut baju, Penyepit baju, Bakul dobi" src="../docs/mychecklist/art/plus/2.webp"> |

| Asrama dan diri | Penjagaan diri |
| :---: | :---: |
| <img width="292" alt="Sabun basuh, Berus kain, Mangga kunci, Lampu suluh, Kunci, Pengilat kasut, Bekas makanan, Botol air, Berus gigi" src="../docs/mychecklist/art/plus/3.webp"> | <img width="292" alt="Ubat gigi, Sabun mandi, Syampu, Deodoran, Pencuci muka, Sikat rambut, Pencukur, Pemotong kuku, Tisu" src="../docs/mychecklist/art/plus/4.webp"> |

| Diri dan gajet | Gajet dan perjalanan |
| :---: | :---: |
| <img width="292" alt="Pad wanita, Pelitup muka, Cermin mata, Kit kecemasan, Telefon, Komputer riba, Tablet, Power bank, Kabel USB" src="../docs/mychecklist/art/plus/5.webp"> | <img width="292" alt="Fon telinga, Pemacu USB, Tetikus, Soket sambungan, Tripod, Mikrofon, Kad memori, Buku pasport, Payung" src="../docs/mychecklist/art/plus/6.webp"> |

| Perjalanan | Pilihan dalam aplikasi |
| :---: | :---: |
| <img width="292" alt="Kereta, Bas, Kapal terbang, Motosikal, Dompet, Beg pinggang, Bantal leher, Cermin mata hitam, Peta" src="../docs/mychecklist/art/plus/7.webp"> | Kursus · 14<br>Asrama · 14<br>Diri · 14<br>Gajet · 12<br>Perjalanan · 11<br><br>42 pilihan terdahulu kekal. |

## Lima kategori tambahan

| Kategori | Jumlah | Pilihan |
| --- | ---: | --- |
| Kursus | 14 | AADK 3D, AADK 2D, Tag nama, Tali leher, Blazer, Fail dokumen, Borang kesihatan, Sijil, Jam tangan, Buku rujukan, Pen serlah, Kalkulator, Sejadah, Wisel |
| Asrama | 14 | Cadar, Bantal, Selimut, Penyangkut baju, Penyepit baju, Bakul dobi, Sabun basuh, Berus kain, Mangga kunci, Lampu suluh, Kunci, Pengilat kasut, Bekas makanan, Botol air |
| Diri | 14 | Berus gigi, Ubat gigi, Sabun mandi, Syampu, Deodoran, Pencuci muka, Sikat rambut, Pencukur, Pemotong kuku, Tisu, Pad wanita, Pelitup muka, Cermin mata, Kit kecemasan |
| Gajet | 12 | Telefon, Komputer riba, Tablet, Power bank, Kabel USB, Fon telinga, Pemacu USB, Tetikus, Soket sambungan, Tripod, Mikrofon, Kad memori |
| Perjalanan | 11 | Buku pasport, Payung, Kereta, Bas, Kapal terbang, Motosikal, Dompet, Beg pinggang, Bantal leher, Cermin mata hitam, Peta |

## Cara ikon dipilih dan diuji

Semakan bermula dengan 42 pilihan lama. Keutamaan diberi kepada barang yang belum mempunyai ikon sendiri, boleh dikenal pada skrin kecil dan kerap digunakan bersama barang lain dalam kategori yang sama. Rujukan asrama dan latihan membantu membezakan kelengkapan tidur, dobi dan kebersihan diri. Peralatan elektronik dan perjalanan disertakan untuk kegunaan harian. Sila rujuk surat kursus masing-masing untuk menentukan barang yang dibenarkan atau diwajibkan.

- [Jabatan Tenaga Manusia, ILP Tangkak](https://apps.jtm.gov.my/semakjaya/Lampiran22024/ILP%20Tangkak.pdf#page=15) menyenaraikan peralatan tidur dan almari.
- [Senarai asrama Pahang](https://esma.pahang.gov.my/cetak_semakasrama.php) merangkumi barangan dobi dan penjagaan diri.
- [Jabatan Latihan Khidmat Negara](https://jlkn.mod.gov.my/images/plkn/KEPERLUAN%20PERALATAN%20PELATIH%20PLKN.pdf#page=1) membezakan pakaian dan kelengkapan mengikut kegunaan.
- [University of Sunderland](https://www.sunderland.ac.uk/student-life/accommodation/what-to-take-to-university) menyenaraikan keperluan penginapan dan peralatan elektronik.

**Carian dan cadangan.** Istilah seperti `laptop`, `powerbank` dan `pendrive` memadankan nama Melayu atau nama biasa. Frasa tertentu diutamakan supaya bantal leher berbeza daripada bantal, ubat gigi berbeza daripada ubat dan tuala wanita berbeza daripada tuala. Selepas pemilihan manual, menukar nama atau melihat kategori lain mengekalkan pilihan tersebut.

**Paparan luar talian.** Tujuh fail WebP mengandungi 63 objek dengan ruang tepi yang seragam. Dua lencana disimpan berasingan pada 512 × 512 piksel. Setiap pilihan mempunyai ID tersendiri yang boleh digunakan semula selepas memulihkan sandaran.

**Gerakan.** Sentuhan memberi kesan mengecil dan kembali ke saiz asal. Sentuhan berulang pada sasaran yang sama menggantikan animasi sebelumnya. Tanda siap diproses terus tanpa menunggu animasi. Tetapan pengurangan gerakan peranti turut disemak.

**Kemas kini.** Aplikasi menyemak versi selepas dibuka dan apabila kembali dari latar. Semakan yang bertindih dikongsi. Panel automatik menunggu sehingga borang ditutup, gerak leret selesai dan simpanan tidak lagi berjalan. Pilihan **Nanti** menangguhkan tawaran untuk sesi berkenaan. Selepas gangguan rangkaian, sambungan semula mencetuskan semakan. Android menyemak tandatangan maklumat keluaran, versi, nama pakej, saiz, SHA-256 dan sijil sebelum pemasangan. PWA menyemak padanan fail dalam cache baharu sebelum menawarkan muat semula.

## Semakan keluaran

[Binaan dan ujian 1.1.0](https://github.com/keyroul2001-star/app-downloads/actions/runs/50586716878)

| Ujian | Dapatan |
| --- | --- |
| 11 ujian logik | Padanan nama, identiti ikon dalam sandaran, fail luar talian, kiraan dan simulasi pemberitahuan lulus. |
| Sentuhan dalam Chromium dan WebKit | Semua 107 pilihan diuji dengan pelayan dimatikan. Carian AADK memaparkan dua hasil. Lencana folder dan ikon barang kekal selepas muat semula. |
| Paparan dan gerakan | Susun atur telefon kecil, telefon besar dan landskap lulus. Ujian gerakan minimum pada logo dan kotak tanda menggunakan sesi baharu. |
| Interaksi pantas | 100 dan 101 klik berturut-turut mengekalkan keadaan yang betul selepas muat semula. Ujian 200 leretan dan pertukaran arah juga lulus. |
| Data dan pemulihan | 100 folder dengan 10,000 barang, carian dan pemulihan sandaran diuji. Kegagalan simpanan mengekalkan draf. |
| Kemas kini web | Versi ujian yang lebih baharu mencetuskan pemberitahuan. Borang kekal terbuka sehingga ditutup. Pilihan Nanti, pembukaan semula, kemas kini melalui Tetapan dan pengekalan tanda lulus. |
| Android 15 | Pemasangan 1.1.0 di atas 1.0.3 mengekalkan 2 daripada 6 tanda, baki 4 dan 33%. Pemasangan bersih, mula semula selepas proses dihentikan dan penapis siap lulus tanpa internet. |

Ujian Android menggunakan emulator API 35. Ujian pelayar telefon menggunakan Chromium dan WebKit pada Linux. Semakan keadaan pemberitahuan Android menggunakan simulasi respons aplikasi. Pemasangan versi baharu di emulator dibuat terus melalui ADB. Kelancaran pada peranti sebenar bergantung pada peranti dan versi WebView.

- Pakej Android `my.kai.mychecklist`, kod versi 5, minimum Android 8.
- Saiz APK 2,331,159 bait.
- SHA-256 APK `8fd49a6ce947e1dc8cb497b35957752c3efca5cc8a6c3930dc2527a5fd4108bf`.

---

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
