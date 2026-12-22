// Laboratory-only snapshot for independent review of the experimental successor.
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {loadNoorIndependentSnapshot,verifyNoorFrozenBytes} from './noor-intent-independent.mjs';
import {noorPrototypeTextKey} from './noor-intent-prototype.mjs';

const ROOT=new URL('../',import.meta.url);
const readRepo=path=>readFile(new URL(path,ROOT));
const sha256=value=>createHash('sha256').update(value).digest('hex');
const MANIFEST='scripts/noor-successor-independent-manifest.json';
const regressionPath='tests/fixtures/noor-successor-regressions.json';
const files=['scripts/noor-mic-candidate.mjs','scripts/noor-practice-candidate.mjs',regressionPath];
const exactKeys=(value,expected)=>value&&typeof value==='object'&&!Array.isArray(value)&&
 Object.keys(value).length===expected.length&&expected.every(key=>Object.hasOwn(value,key));

export function successorKnownQuestions(data){
 const {microphone:m,practice:p,personalScope:s}=data;
 return [
  ...[...m.development,...m.evaluation].map(row=>row[1]),...m.rejected,...m.extraRejected,
  ...m.controls.flatMap(([lang,report,enable,restart],index)=>[
   report,report+', '+enable,report+' '+restart,report+', '+m.record[index]
  ]),
  ...[...p.development,...p.evaluation].map(row=>row[2]),...p.rejected,...p.extraRejected,
  ...[...s.development,...s.evaluation].map(row=>row[1]),...s.personal
 ];
}

export async function loadNoorSuccessorSnapshot(){
 // Reuse and verify the full original snapshot, including all 13 known corpora.
 const base=await loadNoorIndependentSnapshot();
 const bytes=await readRepo(MANIFEST),manifest=JSON.parse(bytes);
 if(!exactKeys(manifest,['version','candidateCommit','baseManifestSha256','files'])||
    manifest.version!==1||!(/^[a-f0-9]{40}$/).test(manifest.candidateCommit)||
    manifest.baseManifestSha256!==base.manifestSha256||!exactKeys(manifest.files,files)){
  throw Error('Invalid successor manifest');
 }
 const contents=new Map();
 for(const path of files){
  const content=await readRepo(path);
  verifyNoorFrozenBytes(content,manifest.files[path]);
  contents.set(path,content);
 }
 const known=new Set(base.known);
 for(const q of successorKnownQuestions(JSON.parse(contents.get(regressionPath)))){
  if(typeof q!=='string'||!noorPrototypeTextKey(q))throw Error('Invalid successor regression text');
  known.add(noorPrototypeTextKey(q));
 }
 const {composeNoorPracticeCandidate}=await import('./noor-practice-candidate.mjs');
 return {
  candidateCommit:manifest.candidateCommit,manifestSha256:sha256(bytes),known,
  profile:'successor',
  candidatePredictions:cases=>cases.map(({id,question})=>({id,topic:composeNoorPracticeCandidate(question)}))
 };
}
