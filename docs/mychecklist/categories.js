// Only the chosen label goes into an item. Section names and search hints
// belong to the picker and can change without migrating existing lists.
export const categoryGroups=[
 ['Pakaian','kemeja-putih',[
  'Pakaian','Kasut','Pakaian formal','Pakaian kasual','Pakaian sukan','Pakaian tradisional',
  'Pakaian seragam','Pakaian tidur','Pakaian dalam','Stokin','Selipar dan sandal','Aksesori pakaian'
 ]],
 ['Dokumen','fail-dokumen',[
  'Dokumen','Kad pengenalan','Surat rasmi','Borang','Sijil','Salinan disahkan',
  'Gambar pasport','Rekod perubatan','Dokumen bank','Insurans','Lesen dan permit','Resit dan bil'
 ]],
 ['Kursus dan kerja','pad-nota',[
  'Kursus','Lapor diri','Alat tulis','Buku dan nota','Bahan rujukan','Fail dan folder',
  'Peralatan pejabat','Kad dan tag nama','Keperluan kerja','Latihan fizikal','Peperiksaan','Pembentangan'
 ]],
 ['Penjagaan diri','sabun-mandi',[
  'Penjagaan diri','Kelengkapan mandi','Penjagaan mulut','Penjagaan rambut','Penjagaan kulit','Alat cukur',
  'Wangian','Kebersihan wanita','Kesihatan','Ubat-ubatan','Pertolongan cemas','Penjagaan mata'
 ]],
 ['Asrama dan rumah','bantal',[
  'Asrama','Keperluan','Kelengkapan tidur','Tuala','Dobi','Penyimpanan',
  'Kelengkapan bilik','Kebersihan rumah','Kunci dan keselamatan','Jahitan','Perabot','Peralatan elektrik'
 ]],
 ['Gajet','telefon',[
  'Elektronik','Telefon','Komputer','Pengecas dan kabel','Bateri dan kuasa','Audio',
  'Kamera','Storan digital','Aksesori gajet','Rangkaian internet','Peralatan rakaman','Siaran langsung'
 ]],
 ['Perjalanan','travel',[
  'Perjalanan','Beg dan bagasi','Dokumen perjalanan','Tiket','Penginapan','Wang tunai',
  'Kad pembayaran','Pengangkutan','Bekalan perjalanan','Perlindungan hujan','Navigasi','Cenderamata'
 ]],
 ['Ibadah','sejadah',[
  'Ibadah','Pakaian solat','Sejadah','Al-Quran','Buku doa','Keperluan wuduk',
  'Keperluan masjid','Sedekah','Ramadan','Hari raya','Haji dan umrah','Kelengkapan ihram'
 ]],
 ['Dapur','bekas-makanan',[
  'Barang dapur','Makanan','Minuman','Bahan kering','Bahan basah','Buah-buahan',
  'Sayur-sayuran','Makanan sejuk beku','Snek','Bekal makanan','Peralatan memasak','Bekas makanan'
 ]],
 ['Keluarga','bag',[
  'Keperluan bayi','Penyusuan','Lampin','Pakaian kanak-kanak','Mainan','Keperluan sekolah',
  'Warga emas','Haiwan peliharaan','Hadiah','Majlis','Hiasan','Pindah rumah'
 ]],
 ['Sukan dan hobi','kasut-sukan',[
  'Sukan','Gim','Larian','Bola sepak','Badminton','Renang',
  'Berbasikal','Perkhemahan','Pendakian','Memancing','Seni dan kraf','Alat muzik'
 ]],
 ['Kenderaan dan alat','kereta',[
  'Kereta','Motosikal','Dokumen kenderaan','Aksesori kenderaan','Alat ganti','Penjagaan kenderaan',
  'Peralatan','Alat pertukangan','Peralatan keselamatan','Kit kecemasan','Berkebun','Penternakan'
 ]]
];
export const categories=categoryGroups.flatMap(([, ,items])=>items);
const fold=s=>s.trim().toLowerCase().replace(/\s+/g,' ');
// Keep punctuation and non-Latin letters in names created by the user.
const searchable=s=>fold(s).replace(/[-_/]+/g,' ');
const rules=[
 [/\b(?:pengilat|berus|polish) kasut\b/, 'Kasut','Peralatan'],
 [/\b(?:kasut|shoes?|sneakers?|boots?)\b/,'Kasut','Pakaian'],
 [/\b(?:stokin|stoking|socks?)\b/,'Stokin','Pakaian'],
 [/\b(?:selipar|sandal|slippers?)\b/,'Selipar dan sandal','Pakaian'],
 [/\b(?:kemeja|slack|slak|blazer|tali leher)\b/,'Pakaian formal','Pakaian'],
 [/\b(?:tali pinggang|jam tangan|belt|tudung|topi)\b/,'Aksesori pakaian','Pakaian'],
 [/\b(?:boxer|seluar dalam)\b/,'Pakaian dalam','Pakaian'],
 [/\b(?:jersi|jersey|trek|track|seluar sukan|baju sukan)\b/,'Pakaian sukan','Pakaian'],
 [/\b(?:batik|samping|sampin|songkok|baju melayu|baju kurung)\b/,'Pakaian tradisional','Pakaian'],
 [/\b(?:telekung|kain pelikat|kopiah|solat|sembahyang)\b/,'Pakaian solat','Ibadah'],
 [/\b(?:baju|shirt|polo|seluar|jeans|jaket|clothes|clothing)\b/,'Pakaian','Pakaian kasual'],
 [/\b(?:gambar|foto|photo) pas+por?t\b/,'Gambar pasport','Dokumen'],
 [/\b(?:pasport|passport|visa)\b/,'Dokumen perjalanan','Dokumen'],
 [/\b(?:salinan|cop sah|pengesahan|fotostat)\b/,'Salinan disahkan','Dokumen'],
 [/\b(?:mykad|ic|kad pengenalan)\b/,'Kad pengenalan','Dokumen'],
 [/\b(?:kesihatan|perubatan|medical|hospital)\b/,'Rekod perubatan','Dokumen'],
 [/\b(?:surat|tawaran)\b/,'Surat rasmi','Dokumen','Lapor diri'],
 [/\b(?:sijil|diploma|certificate)\b/,'Sijil','Dokumen'],
 [/\b(?:aadk|plak|kursus)\b/,'Kursus','Lapor diri'],
 [/\b(?:pen|pensel|pemadam|marker|klip kertas|stationery)\b/,'Alat tulis','Kursus'],
 [/\b(?:buku|nota|pad|notepad)\b/,'Buku dan nota','Alat tulis'],
 [/\b(?:tunai|duit|cash)\b/,'Wang tunai','Perjalanan'],
 [/\b(?:ubat gigi|berus gigi|toothpaste|toothbrush)\b/,'Penjagaan mulut','Kelengkapan mandi'],
 [/\b(?:ubat|panadol|minyak angin|minyak luka|medicine)\b/,'Ubat-ubatan','Kesihatan'],
 [/\b(?:tuala wanita|pad wanita)\b/,'Kebersihan wanita','Penjagaan diri'],
 [/\b(?:tuala|towel)\b/,'Tuala','Kelengkapan mandi','Keperluan'],
 [/\b(?:basuh|dobi|detergen|laundry|penyangkut)\b/,'Dobi','Asrama'],
 [/\b(?:sabun|mandi|baldi|syampu|shampoo|gayung)\b/,'Kelengkapan mandi','Penjagaan diri'],
 [/\b(?:cadar|tilam|bantal|selimut)\b/,'Kelengkapan tidur','Asrama'],
 [/\b(?:pengecas|charger|kabel|cable|usb|adapter)\b/,'Pengecas dan kabel','Elektronik'],
 [/\b(?:power ?bank|bateri|battery)\b/,'Bateri dan kuasa','Elektronik'],
 [/\b(?:laptop|komputer|macbook|pc)\b/,'Komputer','Elektronik'],
 [/\b(?:telefon|phone|iphone|handphone|smartphone)\b/,'Telefon','Elektronik'],
 [/\b(?:kamera|camera|tripod|mikrofon|mic)\b/,'Peralatan rakaman','Kamera','Siaran langsung'],
 [/\b(?:tiket|ticket|flight)\b/,'Tiket','Perjalanan'],
 [/\b(?:beg|bag|bagasi|luggage)\b/,'Beg dan bagasi','Perjalanan'],
 [/\b(?:beras|roti|telur|susu|minyak masak|groceries)\b/,'Barang dapur','Makanan'],
 [/\b(?:motor|motorbike|motorcycle)\b/,'Motosikal','Aksesori kenderaan']
];
export function suggestions(name){
 const text=searchable(name);
 const exact=categories.find(label=>searchable(label)===text);
 const hints=rules.find(([pattern])=>pattern.test(text))?.slice(1)??[];
 return [...new Set(exact?[exact,...hints]:hints)];
}

// The stored value is the group key in the list. Prefer its original spelling
// in this folder to avoid creating a second group (e.g. "kasut" and "Kasut").
export function categoryOptions(current,folders,selected,name){
 const used=new Map();
 for(const f of [current,...folders.filter(other=>other!==current)]){
  for(let i=f.items.length-1;i>=0;i--){
   const label=f.items[i].cat.trim();
   if(label&&!used.has(fold(label)))used.set(fold(label),label);
  }
 }
 if(selected)used.set(fold(selected),selected);
 const resolve=label=>used.get(fold(label))??label;
 const all=new Map(categories.map(label=>[fold(label),resolve(label)]));
 for(const [key,label] of used)all.set(key,label);
 const unique=list=>[...new Set(list.filter(Boolean).map(resolve))];
 const quick=unique([selected,...suggestions(name),...used.values(),'Pakaian','Dokumen','Keperluan','Elektronik']).slice(0,4);
 const groups=categoryGroups.map(([title,icon,labels])=>[title,icon,labels.map(resolve)]);
 const builtIn=new Set(groups.flatMap(([, ,labels])=>labels));
 const custom=[...used.values()].filter(label=>!builtIn.has(label));
 function search(query){
  const tokens=searchable(query).split(' ').filter(Boolean);
  const matches=[...all.values()].filter(label=>{
   const text=searchable(label);
   return tokens.length?tokens.every(t=>text.includes(t)):fold(label).includes(fold(query));
  });
  const exact=all.get(fold(query));
  // Item hints belong to quick picks. Search must respect every word in
  // the query, especially when creating a longer custom label.
  return {matches:unique([exact,...matches]),create:!exact&&!!query.trim()};
 }
 return {quick,groups,custom,used:[...used.values()],search};
}
