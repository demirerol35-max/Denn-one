// An absent list is a new reading; malformed or pending storage is not.
export function normalizeKhatmPages(pages){
 return [...new Set(pages.filter(n=>Number.isInteger(n)&&n>=1&&n<=604))];
}
export function readKhatmPages(storage){
 try{
  if(storage.getItem('deen-quran-khatm-pending')!==null)return null;
  const raw=storage.getItem('deen-quran-plan-pages');
  if(raw===null)return [];
  const pages=JSON.parse(raw);
  return Array.isArray(pages)?normalizeKhatmPages(pages):null;
 }catch{return null;}
}
