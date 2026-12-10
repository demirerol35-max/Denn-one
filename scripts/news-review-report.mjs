// Read-only editorial freshness report. Does not fetch, translate or publish articles.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {publicationDay,checkPublication} from './check-news-publication.mjs';
import {newsForDay,SOURCES} from '../discover-content.mjs';
const DAY=86400000;
export const REVIEW_SOURCES=Object.freeze([
 {name:'Saudi Press Agency',url:'https://www.spa.gov.sa/en',focus:'Mosquées, pèlerinages, patrimoine, initiatives'},
 {name:'Diyanet',url:'https://www.diyanet.gov.tr/basin-aciklamalari',focus:'Communiqués officiels, calendrier, vie religieuse'},
 {name:'UNESCO',url:'https://www.unesco.org/en/newsroom/news',focus:'Culture, éducation, patrimoine'},
 {name:'UNESCO World Heritage Centre',url:'https://whc.unesco.org/en/syndication',focus:'Patrimoine ; autorisation préalable pour syndication'}
]);
const age=(a,b)=>Math.round((Date.parse(a+'T00:00Z')-Date.parse(b+'T00:00Z'))/DAY);
export function reviewReport(raw,today=publicationDay()){
 checkPublication(raw,null,today);
 const c=JSON.parse(raw),items=newsForDay(today,c.items),recent=items.filter(x=>!x.archived),review=items.filter(x=>age(today,x.checked)>=7);
 return {day:today,revision:c.revision,updated:c.updated,catalogueAge:age(today,c.updated),recent:recent.length,archived:items.length-recent.length,needsReview:review.map(x=>({id:x.id,url:x.url,source:SOURCES[x.source].name,checked:x.checked})),sources:REVIEW_SOURCES,needsNewArticles:recent.length<2};
}
export function formatReport(r){
 const lines=['# Deen One — veille éditoriale', '', 'Date civile (Paris) : '+r.day,'Révision : '+r.revision+' · dernière mise à jour : '+r.updated+' ('+r.catalogueAge+' j)','Articles récents : '+r.recent+' · archives : '+r.archived,'',r.needsNewArticles?'**À traiter : moins de deux articles récents.**':'Catalogue : au moins deux articles récents.','','## Sources à consulter'];
 for(const s of r.sources)lines.push('- '+s.name+' : '+s.url+' — '+s.focus);
 lines.push('','## Sources à revérifier (7 jours ou plus)');
 if(!r.needsReview.length)lines.push('Aucune selon le seuil de sept jours.');
 for(const item of r.needsReview)lines.push('- '+item.id+' — '+item.source+' — '+item.checked+' — '+item.url);
 lines.push('','Ce rapport ne confirme pas la disponibilité des liens ni la véracité des articles. Vérifier les sources et rédiger des résumés originaux dans les cinq langues avant toute publication. Aucune publication automatique ni modification du catalogue.','');
 return lines.join('\n');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{console.log(formatReport(reviewReport(readFileSync('data/discover-news.json','utf8'))))}catch(e){console.error('Editorial report failed:',e.message);process.exitCode=1}
}
