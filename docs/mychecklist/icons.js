import {extraGroups,cleanName,suggestExtra} from './library.js';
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
 ['pakaian-solat','Pakaian solat',/\b(?:solat|sembahyang|kopiah|kain pelikat)\b/],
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
 ['alat-tulis','Alat tulis',/\b(?:alat(?:an)? tulis|bekas pensel|pensel|stationery)\b/],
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
export const iconGroups=[['Asal',original],['Pakaian',clothing],['Keperluan',essentials],...extraGroups];
const kit=[...clothing,...essentials];
export const iconLabels=new Map(iconGroups.flatMap(([,items])=>items).map(([id,label])=>[id,label]));
export const icons=[...iconLabels.keys()];
export const kitIds=new Set(kit.map(([id])=>id));
export function suggestKitIcon(name){
 const text=name.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 return suggestExtra(text)??kit.find(([, ,pattern])=>pattern.test(text))?.[0];
}
const words=iconGroups.flatMap(([group,items])=>items.map(([id,label,alias])=>({
 id,words:cleanName([group,label,typeof id==='string'?id:'',typeof alias==='string'?alias:''].join(' '))
})));
export function searchIcons(query){
 const text=cleanName(query), terms=text.split(' ');
 const matches=new Set(words.filter(entry=>terms.every(t=>entry.words.includes(t))).map(entry=>entry.id));
 const suggested=suggestKitIcon(text);
 if(suggested!==undefined)matches.add(suggested);
 return matches;
}
