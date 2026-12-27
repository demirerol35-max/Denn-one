// Validate the visual review bundle, not recitation accuracy or device readiness.
import {readdirSync,readFileSync,lstatSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
export const expected=Object.freeze({
 'noor-visual-01-rubrique-portrait.png':'portrait',
 'noor-visual-02-recherche-simulee-portrait.png':'portrait',
 'noor-visual-03-lecture-simulee-portrait.png':'portrait',
 'noor-visual-04-lecture-simulee-paysage.png':'landscape',
 'noor-visual-05-bilan-coach-simule.png':'panel',
 'noor-visual-06-mode-leger.png':'portrait',
 'noor-visual-07-nouvel-accueil.png':'portrait',
 'noor-visual-LISEZ-MOI.txt':'notice'
});
export function verifyPreview(root){
 const seen=new Set(),dimensions={};
 function visit(dir){
  for(const name of readdirSync(dir)){
   const path=join(dir,name),stat=lstatSync(path);
   if(stat.isDirectory()){visit(path);continue;}
   if(!name.startsWith('noor-visual-'))continue;
   if(!stat.isFile()||!Object.hasOwn(expected,name)||seen.has(name))throw Error('Unexpected or duplicate visual preview file: '+name);
   seen.add(name);
   const type=expected[name],bytes=readFileSync(path);
   if(type==='notice'){
    const content=bytes.toString('utf8');
    if(!content.includes('événements vocaux sont simulés')||!content.includes('pas un Samsung physique'))throw Error('Missing fixture disclosure');
    continue;
   }
   if(bytes.length<100||!bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))||bytes.toString('ascii',12,16)!=='IHDR'||bytes.readUInt32BE(8)!==13)throw Error('Invalid visual PNG: '+name);
   const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);
   if(width<200||height<100||width>2500||height>6000||(type==='portrait'&&width>=height)||(type==='landscape'&&width<=height))throw Error('Unexpected visual dimensions: '+name);
   dimensions[name]={width,height};
  }
 }
 visit(resolve(root));
 for(const name of Object.keys(expected))if(!seen.has(name))throw Error('Missing visual preview: '+name);
 return {files:seen.size,dimensions};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)console.log(JSON.stringify(verifyPreview(process.argv[2]||'test-results'),null,2));
