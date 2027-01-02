// Noor's search in the reviewed sources: deterministic, local, without any model.
// It lists passages that contain every keyword. A match is a match of words, never
// an interpretation or an answer. Order: distress, rulings, delicate subjects,
// personal requests, then the search. Only the search can return a passage.
import {NOOR_DISTRESS,NOOR_RULING,NOOR_SENSITIVE,NOOR_PLEA,NOOR_WEAK_PLEA,NOOR_REQUEST,NOOR_FILLER} from './noor-refusals.mjs';
export const NOOR_ASK_MAX=160;
// Longer texts are not searched, but they are still read for signs of distress.
export const NOOR_READ_MAX=2000;
const LETTERS={'ı':'i','ħ':'h','ß':'ss','œ':'oe','æ':'ae','أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ى':'ي','ی':'ي','ک':'ك','ة':'ه','ؤ':'و','ئ':'ي'};
// Invisible characters are removed first: they would split or hide a word.
export const normalizeNoor=value=>String(value??'').replace(/\p{Cf}/gu,'').normalize('NFKC').toLowerCase().replace(/[ıħßœæأإآٱىیکةؤئ]/g,c=>LETTERS[c])
 .normalize('NFKD').replace(/[\p{M}ـ]/gu,'').replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15)).replace(/[^\p{L}\p{N}:]+/gu,' ').trim();
const words=text=>new Set(text.split(' ').filter(Boolean));
const bare=token=>/^[\u0600-\u06ff]/.test(token)?token.replace(/^(?:وال|فال|بال|كال|لل|ال)(?=..)/,''):token;

// The same question written differently: spaced or doubled letters, digits or signs
// used as letters, Arabic article. Used for refusals only, never for the search.
const squash=text=>text.replace(/(\p{L})\1+/gu,'$1');
const joined=text=>(' '+text+' ').replace(/ (?:\p{L} ){2,}\p{L}(?= )/gu,x=>' '+x.replaceAll(' ','')).trim();
const DIGITS={0:'o',1:'i',3:'e',4:'a',5:'s','@':'a','$':'s'};
function variants(question){
 const letters=String(question).replace(/(\p{L})([01345@$])(?=\p{L})/gu,(_,before,c)=>before+DIGITS[c]),all=new Set();
 for(const source of [question,letters]){
  const text=normalizeNoor(source).replace(/:/g,' ');
  for(const form of [text,joined(text)])for(const x of [form,form.split(' ').map(bare).join(' ')])all.add(x);
 }
 return [...all].map(x=>' '+x+' ');
}
const plain=x=>x.endsWith('*')?' '+x.slice(0,-1):' '+x+' ';
const matcher=list=>{
 const entries=list.map(x=>plain(normalizeNoor(x.replace('*',''))+(x.endsWith('*')?'*':''))),tight=entries.map(squash).filter(x=>x.trim().length>3),
  glued=entries.map(x=>x.replaceAll(' ','')).filter((x,i)=>entries[i].trim().includes(' ')&&x.length>9);
 return (forms,{glue=false}={})=>forms.some(text=>entries.some(x=>text.includes(x))||tight.some(x=>squash(text).includes(x))||(glue&&glued.some(x=>text.replaceAll(' ','').includes(x))));
};
const distress=matcher(NOOR_DISTRESS),ruling=matcher(NOOR_RULING),sensitive=matcher(NOOR_SENSITIVE);
// Turkish asks "may I / must I" with a verb ending: okuyabilir miyim, okumalı mıyım.
const TURKISH_MODAL=/ \p{L}{2,}(?:[ae]bilir|m[ae]li)\p{L}* m[iu]/u;

// A word list cannot recognise every sentence of a person in difficulty. So a
// sentence about oneself that matches no source gets the offer of help as well.
const PERSONAL=/ (?:je|j|me|m|moi|mon|ma|mes|i|im|my|me|mine|myself|ich|mich|mir|mein\p{L}*|ben|beni|bana|benim|bende|bensiz|annem|babam|kardesim|abim|ablam|kocam|karim|esim|amcam|dayim|انا|معي|بي|عندي|\p{L}{2,}(?:yorum|acagim|ecegim|maliyim)|[\u0600-\u06ff]{2,}(?:ني|تي|مي|بي|خي|جي|دي)|(?:اريد|افكر|اشعر|احس|اعاني|اتحمل|استطيع)) /u;
// "Explain to me" asks about a text. "Show me" does too, with a verse or a meaning.
const EXPLAINED=/ (?:(?:explique|expliquez|dis|dites|raconte|traduis) moi|(?:tell|teach) me|(?:explain|read)(?= .* to me )|to me(?= $)|(?:erklare|erklar|sag|lies) mir|bana(?=.* (?:acikla|soyle|anlat|oku)))(?= )/gu;
const SHOWN=/ (?:(?:montre|montrez|donne|lis) moi|(?:show|give|read) me|(?:zeig|zeige|gib) mir|bana)(?= )/gu;
const asked=text=>{const rest=text.replace(EXPLAINED,' ');return /\d/.test(text)||ABOUT_TEXT.test(text)?rest.replace(SHOWN,' '):rest};
// First person, certain enough to stop the search itself. PERSONAL above is wider
// and only chooses between two refusals.
const SELF=/ (?:je|j|me|m|moi|mon|ma|mes|i|my|me|mine|myself|ich|mich|mir|mein\p{L}*|ben|beni|bana|benim|bende|bensiz|yolum\p{L}*|hayatim\p{L}*|kalbim|annem|babam|oglum\p{L}*|kizim\p{L}*|ailem\p{L}*|kardesim|esim|kocam|karim|ihtiyacim|انا|عندي|(?!(?:ال)?(?:معاني|معني|ثاني|مثاني|يعني|تعني|قراني|رباني|انساني|حسني) )[\u0600-\u06ff]{2,}ني|(?:طريق|حيات|نفس|قلب|ام|اب|ابن|اخ|اخت|عايلت|زوج|زوجت|يوم|بيد|لام|لاب|لابن)ي|(?:من|احد) لي) /u;
// The person clearly asks about a word or a verse, not for themselves.
const ABOUT_TEXT=/ (?:mots?|signifie\p{L}*|signification|veut dire|sens|expliqu\p{L}*|words?|mean\p{L}*|explain\p{L}*|kelime\p{L}*|ne demek|anlam\p{L}*|acikla\p{L}*|wort\p{L}*|bedeut\p{L}*|heisst|erklar\p{L}*|كلمه|معني|معاني|تفسير|اشرح|فسر) /u;
const SHOWING=words('montre montrez donne lis lire show give read see zeig zeige gib lies goster anlat oku soyle bana to اقرا ارني اعرض');
const one=entries=>{const exact=new Set(),starts=[];for(const x of entries)(x.endsWith('*')?starts:{push:y=>exact.add(y)}).push(normalizeNoor(x.replace('*','')));return token=>exact.has(token)||starts.some(x=>token.startsWith(x))};
const isPlea=one(NOOR_PLEA),isWeak=one(NOOR_WEAK_PLEA),isRequest=one(NOOR_REQUEST),isFiller=one(NOOR_FILLER);
const TYPED=NOOR_PLEA.map(x=>normalizeNoor(x.replace('*',''))).filter(x=>x.length>3);
// One missing, added, changed or swapped letter: "hlep", "yardm".
function near(a,b){
 if(Math.abs(a.length-b.length)>1||a===b)return a===b;
 let i=0,x=a.length-1,y=b.length-1;
 while(a[i]===b[i])i++;
 while(x>=i&&y>=i&&a[x]===b[y]){x--;y--}
 return (x-i<1&&y-i<1)||(x-i===1&&y-i===1&&a[i]===b[y]&&a[x]===b[i]);
}
function personalRequest(text,forms,known){
 if(forms.some(x=>SELF.test(asked(x))))return true;
 if(ABOUT_TEXT.test(' '+text+' ')||/\d/.test(text))return false;
 return forms.some(form=>{
  const rest=form.split(' ').filter(t=>t&&!SURAH.has(t)),plea=t=>isPlea(t)||(!known(t)&&TYPED.some(x=>near(t,x)));
  const content=rest.filter(t=>plea(t)||!(ASKING.has(t)||isRequest(t)||isFiller(t)));
  return content.length>0&&content.every(t=>plea(t)||isWeak(t))&&(content.some(plea)||rest.some(isRequest));
 });
}

// Words that ask, or that name the surah: they carry no meaning to look up.
const ASKING=words('que quoi qu qui quel quelle quels quelles est ce c cela ca sont veut dire signifie signification sens explique expliquer explication moi le la les l de du des d un une dans et ou a au aux mot mots cette ces se s il elle parle '+
 'what does do is are the of in a an and mean means meaning explain explanation me word words who which tell about this that '+
 'ne nedir demek kim kimdir anlami anlam acikla aciklar misin bu ve ile kelime kelimesi kelimesinin nin nun in un deki da geciyor '+
 'was wer wen ist sind bedeutet bedeutung heisst erklare erklar erklaren mir der die das den dem des und im wort worter ein eine dieser diese '+
 'ما ماذا من هو هي هم معني معاني يعني تعني تفسير فسر اشرح لي في كلمه هذه هذا المقصود ب');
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
function inPassage(token,list){
 const wanted=bare(token),stem=wanted.length>4?wanted.slice(0,-1):wanted;
 return list.some(word=>{const w=bare(word);return w===wanted||(wanted.length>=3&&w.startsWith(stem)&&w.length-wanted.length<=(wanted.length>4?4:wanted.length-2))});
}
// passages: [{aya,sources:[{layer,text}]}], the texts shown on screen in that language.
// Every keyword must be in one single source of the verse; `layers` says which ones.
export function askNoor(question,passages){
 if(typeof question!=='string')return {kind:'empty'};
 const forms=variants(question.slice(0,NOOR_READ_MAX));
 if(distress(forms,{glue:true}))return {kind:'distress'};
 const text=normalizeNoor(question);
 if(!text)return {kind:'empty'};
 if(ruling(forms)||forms.some(x=>TURKISH_MODAL.test(x)))return {kind:'ruling'};
 if(sensitive(forms))return {kind:'sensitive'};
 if(question.length>NOOR_ASK_MAX)return {kind:'tooLong'};
 const known=token=>passages.some(p=>p.sources.some(s=>normalizeNoor(s.text).split(' ').includes(token)));
 if(personalRequest(text,forms,known))return {kind:'personal'};
 const none={kind:forms.some(x=>PERSONAL.test(asked(x)))?'personal':'unsupported'};
 const {aya,outside,rest}=scope(text);
 if(outside)return none;
 const named=/fatiha|فاتحه/.test(text),tokens=rest.split(' ').filter(t=>t&&!ASKING.has(t)&&!SURAH.has(t)&&!verseWords.test(t)&&!(aya!==null&&SHOWING.has(t)));
 if(!tokens.length)return aya!==null?{kind:'passage',verses:[aya],words:[],layers:{}}:named?{kind:'surah'}:none;
 const layers={};
 for(const p of passages){
  if(aya!==null&&p.aya!==aya)continue;
  const found=p.sources.filter(s=>{const list=normalizeNoor(s.text).replace(/:/g,' ').split(' ');return tokens.every(token=>inPassage(token,list))}).map(s=>s.layer);
  if(found.length)layers[p.aya]=found;
 }
 const verses=Object.keys(layers).map(Number).sort((a,b)=>a-b).slice(0,3);
 return verses.length?{kind:'passage',verses,words:tokens,layers}:none;
}
