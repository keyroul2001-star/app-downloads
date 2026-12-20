import {extraGroups,cleanName} from './library.js';
import {collection} from "./collection.js";
// Saved lists and backups use stable IDs. Positions are for the picker only.
const original=[
 ['bag','Beg'],[0,'Kerja'],[1,'Bagasi'],[2,'Dapur'],[3,'Folder'],[4,'Kad'],[5,'Surat'],
 [6,'Baju'],[7,'Seluar'],[8,'Kasut'],[9,'Pengecas'],[10,'Kotak'],[11,'Kamera'],['travel','Perjalanan']
];
const clothing=[
 ['kemeja-putih','Kemeja putih lengan panjang',/\bkemeja putih\b|\bwhite (?:dress )?shirt\b/],
 ['slack-hitam','Seluar slack hitam',/\b(?:slacks?|slak)(?: hitam)?\b|\bseluar hitam\b/],
 ['kasut-kulit','Kasut kulit',/\bkasut (?:kulit|formal|hitam)\b|\bleather shoes?\b/],
 ['stokin','Stokin hitam',/\b(?:stokin|stoking|socks?)\b/],
 ['tali-pinggang','Tali pinggang hitam',/\b(?:tali ?pinggang|tali seluar|belt)\b/],
 ['batik','Baju batik',/\bbatik\b/],
 ['seluar-trek','Seluar trek',/\b(?:trek|track|tracksuit|trackpants?|seluar sukan)\b/],
 ['kasut-sukan','Kasut sukan',/\bkasut (?:sukan|lari|joging|jogging)\b|\b(?:sneakers?|running shoes?)\b/],
 ['polo','Kemeja-T berkolar',/\b(?:berkolar|polo|t ?shirt kolar)\b/],
 ['pakaian-solat','Pakaian solat',/\b(?:solat|sembahyang|kain pelikat)\b/],
 ['boxer','Boxer',/\b(?:boxers?|seluar dalam)\b/],
 ['selipar','Selipar',/\b(?:selipar|slippers?|sandal)\b/],
 ['songkok','Songkok',/\b(?:songkok|sokok)\b/],
 ['samping','Samping',/\b(?:samping|sampin|songket)\b/]
];
const essentials=[
 ['foto-pasport','Gambar pasport (4 keping)',/\b(?:gambar|foto|photo) pas+por?t\b|\bpas+por?t (?:photo|size)\b/],
 ['pengetua','Tandatangan pengetua',/\b(?:pengetua|guru besar)\b/],
 ['sah-salinan','Pengesahan salinan dokumen',/\b(?:sign copy|copy doc|salinan (?:dokumen|sah|diakui)|sah(?:kan)? salinan|pengesahan salinan|cop sah)\b/],
 ['tunai','Wang tunai RM110',/\b(?:cash|wang tunai|duit tunai|tunai|rm ?110)\b/],
 ['alat-tulis','Alat tulis',/\b(?:alat(?:an)? tulis|stationery)\b/],
 ['klip-kertas','Klip kertas',/\b(?:[kc]lip kertas|paper ?clips?)\b/],
 ['pad-nota','Pad nota',/\b(?:pad nota|buku nota|note ?pad|memo pad)\b|^pad$/],
 ['marker','Pen penanda',/\b(?:markers?|pen penanda|pen kekal)\b/],
 ['tuala','Tuala',/\b(?:tuala|towel)\b/],
 ['baldi','Baldi dan kelengkapan mandi',/\b(?:baldi|gayung|peralatan mandi|kelengkapan mandi|bucket)\b/],
 ['jahitan','Jarum dan benang',/\b(?:jarum|benang|kit jahit(?:an)?)\b/],
 ['minyak-angin','Minyak angin',/\bminyak (?:angin|kapak)\b/],
 ['minyak-luka','Minyak luka',/\b(?:minyak luka|ubat luka|minyak gamat)\b/],
 ['ubat','Ubat-ubatan',/\b(?:ubat|ubatan|ubatubatan|medicine|medication)\b/]
];
export const iconGroups=[['Asal',original],['Pakaian',clothing],['Keperluan',essentials],...extraGroups,...collection];
const kit=[...clothing,...essentials];
export const iconLabels=new Map(iconGroups.flatMap(([,items])=>items).map(([id,label])=>[id,label]));
export const icons=[...iconLabels.keys()];
export const kitIds=new Set(kit.map(([id])=>id));
// Aliases shared by instant recommendations and the searchable picker.
const moreNames=new Map([
 ['bag','beg|bag'],[0,'briefcase|beg kerja'],[1,'beg pakaian|luggage|suitcase'],
 [2,'barang dapur|groceries'],[3,'folder|fail'],[4,'kad pengenalan|identity card|ic|mykad|my kad|lesen|passport|pasport|kad bank|salinan mykad|salinan ic|salinan kad pengenalan'],
 [5,'dokumen|salinan|borang|surat tawaran|resit|tiket|letter'],
 [6,'shirt|t shirt|tshirt|kemeja'],[7,'trousers|pants'],[8,'shoes|shoe'],
 [9,'charger|pengecas telefon|charger hp|charger handphone|cas phone|phone charger|charger phone|caj|cas|adapter|adaptor|fast charger|kepala charger'],
 [10,'box|parcel'],[11,'camera|dslr'],['travel','travel'],
 ['polo','t shirt berkolar|baju t berkolar|tshirt berkolar|t shirt kolar|kemeja t berkolar'],['pen-serlah','pen highlight'],['marker','pen kekal|pen marker|pen permanent'],
 ['sah-salinan','salinan sah|salinan diakui sah|cop sah|sahkan salinan|salinan dokumen|pengesahan salinan|sign copy doc'],
 ['foto-pasport','gambar pasport|gambar passport|passport photo|photo passport|foto pasport'],
 ['ubat','ubat|ubatan|medicine|medication|ubat demam|panadol|tablet ubat|tablet vitamin'],
 ['pakaian-solat','kain pelikat|sembahyang'],['buku-rujukan','buku|book'],
 ['kabel-usb','type c cable|wayar type c|kabel type c|cable type c|kabel charger|charger cable|cable charger|phone cable|usb c cable|kabel iphone|kabel usb type c']
]);
const phrases=new Map(), index=[];
for(const [group,items] of iconGroups){
 for(const [id,label,alias] of items){
  const names=[label,typeof alias==='string'?alias:'',moreNames.get(id)||''].join('|').split('|').map(cleanName).filter(Boolean);
  index.push({id,words:[cleanName(group),typeof id==='string'?cleanName(id):'',...names].join(' ')});
  for(const word of names)phrases.set(word,id);
 }
}
// Match complete words, so "pen" never wins inside "pengecas". Multi-word
// matches take precedence over broad labels (e.g. "bawang putih" or "ubat mata").
const byLength=[...phrases].sort(([a],[b])=>b.length-a.length);
const devices='(?:telefon|handphone|phone|hp|smartphone|laptop|komputer(?: riba)?|tablet|iphone|android|ipad|macbook)';
const charger=new RegExp('\\b(?:(?:pengecas|charger|cas|caj|caser|charger untuk|pengecas untuk) '+devices+'|'+devices+' (?:charger|pengecas))\\b');
export function suggestKitIcon(name){
 const text=cleanName(name);
 if(!text)return;
 if(phrases.has(text))return phrases.get(text);
 const padded=' '+text+' ';
 if(/\b(?:salinan sijil|salinan borang)\b/.test(text))return 5;
 if(/\b(?:kabel|cable|wayar)\b/.test(text)&&/\b(?:charger|cas|charging|pengecas|usb)\b/.test(text))return 'kabel-usb';
 if(charger.test(text))return 9;
 const label=byLength.find(([key])=>padded.includes(' '+key+' '));
 if(label?.[0].includes(' '))return label[1];
 const specific=kit.find(([, ,pattern])=>pattern.test(text))?.[0];
 if(specific!==undefined)return specific;
 if(label)return label[1];
 // Suggest on partial input only when all matching phrases point to one icon.
 if(text.length>=3){
  let only;
  for(const [key,id] of byLength)if(key.startsWith(text)){
   if(only!==undefined&&id!==only)return;
   only=id;
  }
  return only;
 }
}
export function searchIcons(query){
 const text=cleanName(query),terms=text.split(' ');
 const matches=new Set(index.filter(entry=>terms.every(t=>entry.words.includes(t))).map(entry=>entry.id));
 const suggested=suggestKitIcon(text);
 if(suggested!==undefined)matches.add(suggested);
 return matches;
}
