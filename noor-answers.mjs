// Noor's answers about a passage: deterministic, local, without any model.
// Noor only shows passages of the reviewed sources that contain every meaningful
// word of the question. It writes no religious text, and says nothing rather than
// guess. Rulings always go to a qualified person, even when a passage matches.
export const NOOR_ASK_MAX=160;
const LETTERS={'ı':'i','ħ':'h','ß':'ss','œ':'oe','æ':'ae','أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ى':'ي','ة':'ه','ؤ':'و','ئ':'ي'};
export const normalizeNoor=value=>String(value??'').toLowerCase().normalize('NFC').replace(/[ıħßœæأإآٱىةؤئ]/g,c=>LETTERS[c])
 .normalize('NFKD').replace(/[\p{M}ـ]/gu,'').replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-0x660)).replace(/[^\p{L}\p{N}:]+/gu,' ').trim();
const words=text=>new Set(text.split(' ').filter(Boolean));
const has=(text,list)=>list.some(x=>x.endsWith('*')?(' '+text).includes(' '+x.slice(0,-1)):(' '+text+' ').includes(' '+x+' '));
const RULING=[
 'haram','halal','fatwa*','makruh','mekruh',
 'interdit*','permis*','autoris*','licite*','illicite*','obligatoire*','obligation*','divorc*','herit*','annul*','invalid*','valable*','doit','dois','devons','faut','puis je','peut on','peux je','ai je le droit','a t on le droit','jugement islamique','kafir*','mecreant*',
 'forbidden','allowed','permissible','permitted','obligatory','mandatory','valid','inherit*','must','should','can i','may i','can we','may we','do i have to','ruling','sinful','is it a sin',
 'helal','caiz*','farz*','vacip','fetva*','gunah*','gecerli*','gecersiz','bosan*','miras*','bozar','bozulur','zorunda*','gerekir*','yapabilir*','okuyabilir*','serbest mi','yasak*',
 'verboten*','erlaubt*','pflicht*','sunde','gultig*','ungultig*','scheidung*','erbe','erben','erbschaft','erbrecht','darf','durfen','muss','mussen','soll','sollte','soll ich',
 'حرام','حلال','يجوز','تجوز','فتوي','الفتوي','يجب','تجب','واجب','واجبه','فرض','مكروه','طلاق','الطلاق','ميراث','الميراث','باطل','باطله','ما حكم','هل علي'
];
const DISTRESS=['suicid*','me tuer','envie de mourir','veux mourir','kill myself','want to die','end my life','intihar*','kendimi oldur*','olmek istiyorum','selbstmord*','suizid*','mich umbringen','will sterben','sterben will','انتحار','الانتحار','انتحر','اقتل نفسي','اريد ان اموت'];
// Words that ask, or that name the surah: they carry no meaning to look up.
const ASKING=words('que quoi qu qui quel quelle quels quelles est ce c cela ca sont veut dire signifie signification sens explique expliquer explication moi le la les l de du des d un une dans et ou a au aux mot mots cette ces se s il elle parle '+
 'what does do is are the of in a an and mean means meaning explain explanation me word words who which tell about this that '+
 'ne nedir demek kim kimdir anlami anlam acikla aciklar misin bu ve ile kelime kelimesi kelimesinin nin nun in un deki da geciyor '+
 'was wer wen ist sind bedeutet bedeutung heisst erklare erklar erklaren mir der die das den dem des und im wort worter ein eine dieser diese '+
 'ما ماذا من هو هي هم معني يعني تعني تفسير فسر اشرح لي في كلمه هذه هذا المقصود ب');
const SURAH=words('fatiha fatihah fatihat al el ul sourate surah sura sure suresi suresinin suresinde سوره الفاتحه فاتحه allah الله');
const VERSE='versets?|verses?|vers|verse|ayat|ayah|ayet|ayeti|ayetin|ayetini|ايه|الايه|آيه';

function scope(text){
 let rest=' '+text.replace(/(\d+)\s*:\s*(\d+)/g,(_,s,a)=>'surah '+s+' verse '+a).replace(/:/g,' ')+' ',aya=null,outside=false;
 rest=rest.replace(/ (?:sourate|surah|sura|sure|suresi|سوره) (\d+)(?= )/g,(_,n)=>{if(Number(n)!==1)outside=true;return ' '});
 const take=(_,n)=>{const value=Number(n);if(value<1||value>7||(aya!==null&&aya!==value))outside=true;aya=value;return ' '};
 rest=rest.replace(new RegExp(' (?:'+VERSE+') (\\d+)(?= )','g'),take).replace(new RegExp(' (\\d+) (?:'+VERSE+')(?= )','g'),take);
 if(/\d/.test(rest))outside=true;
 return {aya,outside,rest:rest.trim()};
}
const verseWords=new RegExp('^(?:'+VERSE+')$');
const bare=token=>/^[\u0600-\u06ff]/.test(token)?token.replace(/^(?:وال|فال|بال|كال|لل|ال)(?=..)/,''):token;
function inPassage(token,list){
 const wanted=bare(token),stem=wanted.length>4?wanted.slice(0,-1):wanted;
 return list.some(word=>{const w=bare(word);return w===wanted||(wanted.length>=3&&w.startsWith(stem)&&w.length-wanted.length<=(wanted.length>4?4:wanted.length-2))});
}
// passages: [{aya,texts:[...]}] from the sources shown on screen, in that language.
export function askNoor(question,passages){
 const text=normalizeNoor(question);
 if(!text||typeof question!=='string'||question.length>NOOR_ASK_MAX)return {kind:'empty'};
 if(has(text,DISTRESS))return {kind:'distress'};
 if(has(text,RULING))return {kind:'ruling'};
 const {aya,outside,rest}=scope(text);
 if(outside)return {kind:'unsupported'};
 const named=/fatiha|فاتحه/.test(text),tokens=rest.split(' ').filter(t=>t&&!ASKING.has(t)&&!SURAH.has(t)&&!verseWords.test(t));
 if(!tokens.length)return aya!==null?{kind:'passage',verses:[aya],words:[]}:named?{kind:'surah'}:{kind:'unsupported'};
 const verses=passages.filter(p=>aya===null||p.aya===aya).filter(p=>{
  const list=p.texts.flatMap(t=>normalizeNoor(t).replace(/:/g,' ').split(' '));
  return tokens.every(token=>inPassage(token,list));
 }).map(p=>p.aya);
 return verses.length?{kind:'passage',verses:verses.slice(0,3),words:tokens}:{kind:'unsupported'};
}
