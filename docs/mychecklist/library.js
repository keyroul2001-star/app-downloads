// Keys are persisted in folders, drafts and backups. The slot is local to the
// seven 3-by-3 illustration sheets, independent of the order of the picker.
const course=[
 ['aadk-3d','AADK 3D','aadk|plak|lencana aadk|logo aadk|agensi antidadah kebangsaan'],
 ['aadk-rata','AADK 2D','aadk 2d|aadk rata|aadk asal|aadk flat'],
 ['tag-nama','Tag nama','kad nama|kad pelajar|lanyard|name tag|nametag|tanda nama|tag leher'],
 ['tali-leher','Tali leher','necktie|tie'],
 ['blazer','Blazer','kot formal|jaket formal|suit jacket'],
 ['fail-dokumen','Fail dokumen','fail sijil|fail lutsinar|fail peribadi|document folder|clear holder'],
 ['borang-kesihatan','Borang kesihatan','borang perubatan|pemeriksaan kesihatan|medical check up|medical checkup|medical form'],
 ['sijil','Sijil','certificate|diploma'],
 ['jam-tangan','Jam tangan','jam digital|wristwatch|watch'],
 ['buku-rujukan','Buku rujukan','buku teks|textbook|buku kursus|books'],
 ['pen-serlah','Pen serlah','highlighter|pen penyerlah|penyerlah'],
 ['kalkulator','Kalkulator','calculator|mesin kira'],
 ['sejadah','Sejadah','sejadah poket|prayer mat|prayer rug'],
 ['wisel','Wisel','whistle']
];
const hostel=[
 ['cadar','Cadar','alas tilam|sarung tilam|bedsheet|bed sheet'],
 ['bantal','Bantal','pillow|sarung bantal'],
 ['selimut','Selimut','blanket|comforter|duvet'],
 ['penyangkut','Penyangkut baju','hanger|penyangkut|penggantung baju|gantung baju'],
 ['penyepit','Penyepit baju','sepit baju|klip baju|penyepit kain|clothespin|pegs'],
 ['bakul-dobi','Bakul dobi','bakul baju|bakul kain|laundry basket|beg dobi'],
 ['sabun-basuh','Sabun basuh','sabun baju|sabun dobi|pencuci pakaian|detergen|detergent'],
 ['berus-kain','Berus kain','berus baju|berus basuh|scrub brush'],
 ['mangga','Mangga kunci','mangga loker|mangga pintu|ibu kunci|padlock|kunci loker'],
 ['lampu-suluh','Lampu suluh','torchlight|flashlight|torch'],
 ['kunci','Kunci','anak kunci|kunci bilik|house keys|keys'],
 ['pengilat-kasut','Pengilat kasut','penggilap kasut|berus kasut|kiwi kasut|shoe polish|polish kasut'],
 ['bekas-makanan','Bekas makanan','bekas makan|bekas nasi|kotak bekal|lunch box|lunchbox'],
 ['botol-air','Botol air','tumbler|water bottle|botol minum|flask']
];
const care=[
 ['berus-gigi','Berus gigi','toothbrush|tooth brush'],
 ['ubat-gigi','Ubat gigi','toothpaste|pasta gigi'],
 ['sabun-mandi','Sabun mandi','sabun badan|sabun buku|shower gel|body wash|soap'],
 ['syampu','Syampu','shampoo|shampu|sampo|syampoo'],
 ['deodoran','Deodoran','deodorant|roll on|deodorent'],
 ['pencuci-muka','Pencuci muka','facial cleanser|face wash|pembersih muka|sabun muka|skincare'],
 ['sikat','Sikat rambut','sikat|comb|hairbrush'],
 ['pencukur','Pencukur','pisau cukur|pencukur misai|razor|shaver'],
 ['pemotong-kuku','Pemotong kuku','pengetip kuku|penyepit kuku|ketip kuku|nail clipper'],
 ['tisu','Tisu','tissue|tisu muka|tisu basah'],
 ['pad-wanita','Pad wanita','tuala wanita|pad haid|sanitary pad|pad perempuan'],
 ['pelitup-muka','Pelitup muka','face mask|mask|topeng muka|mask muka'],
 ['cermin-mata','Cermin mata','cerminmata|kaca mata|spek mata|eyeglasses|spectacles'],
 ['kit-kecemasan','Kit kecemasan','kotak ubat|peti kecemasan|kit pertolongan cemas|first aid|first aid kit']
];
const tech=[
 ['telefon','Telefon','telefon bimbit|telefon pintar|phone|smartphone|handphone|iphone'],
 ['komputer-riba','Komputer riba','komputer|laptop|macbook|notebook pc'],
 ['tablet','Tablet','tablet android|ipad'],
 ['power-bank','Power bank','powerbank|bank kuasa|pengecas mudah alih'],
 ['kabel-usb','Kabel USB','kabel pengecas|kabel cas|usb cable|charging cable|kabel telefon|kabel type c|kabel usb c'],
 ['fon-telinga','Fon telinga','earphone|earphones|earbuds|earpod|airpods|headset'],
 ['pemacu-usb','Pemacu USB','pendrive|pen drive|flash drive|thumbdrive|usb drive'],
 ['tetikus','Tetikus','mouse|wireless mouse'],
 ['soket','Soket sambungan','extension|extension plug|wayar sambungan|sambungan elektrik|power strip|extension cord'],
 ['tripod','Tripod','kaki kamera|tripod telefon|tripod kamera'],
 ['mikrofon','Mikrofon','microphone|mic|mikrofon tanpa wayar'],
 ['kad-memori','Kad memori','kad sd|memory card|sd card|microsd']
];
const travel=[
 ['buku-pasport','Buku pasport','buku passport|passport book|travel passport'],
 ['payung','Payung','umbrella'],
 ['kereta','Kereta','car|sedan|kenderaan'],
 ['bas','Bas','tiket bas|bas ekspres|bus|bus ticket'],
 ['kapal-terbang','Kapal terbang','tiket penerbangan|pesawat|flight|airplane|boarding pass'],
 ['motosikal','Motosikal','motor|motorbike|motorcycle'],
 ['dompet','Dompet','wallet|purse'],
 ['beg-pinggang','Beg pinggang','waist bag|waist pouch|bum bag'],
 ['bantal-leher','Bantal leher','bantal travel|bantal perjalanan|neck pillow'],
 ['cermin-gelap','Cermin mata hitam','cermin gelap|sunglasses|spek hitam'],
 ['peta','Peta','peta jalan|peta lokasi|map|maps']
];
export const extraGroups=[['Kursus',course],['Asrama',hostel],['Diri',care],['Gajet',tech],['Perjalanan',travel]];
export const badges=new Set(['aadk-3d','aadk-rata']);
export const slots=new Map([...course.slice(2),...hostel,...care,...tech,...travel].map(([id],i)=>[id,i]));
export const cleanName=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const suggestions=extraGroups.flatMap(([,items])=>items.flatMap(([id,label,aliases])=>
 [label,...aliases.split('|')].map(word=>[cleanName(word),id])
)).sort((a,b)=>b[0].length-a[0].length);
export function suggestExtra(text){
 // Prefer specific phrases (e.g. bantal leher, ubat gigi) over generic words.
 const wrapped=' '+text+' ';
 if(/^(pengecas|charger|cas|caj|cover|sarung|casing) (telefon|handphone|phone|laptop|komputer|tablet|iphone)\b/.test(text))return;
 if(/\bsalinan (?:sijil|dokumen)\b/.test(text))return;
 if(/\btablet (?:ubat|vitamin)\b/.test(text))return;
 return suggestions.find(([word])=>wrapped.includes(' '+word+' '))?.[1];
}
