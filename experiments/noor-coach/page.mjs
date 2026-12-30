// Isolated laboratory page. Fictional learners, memory only.
import {decodeModel,understand} from './understand.mjs';
import {chipLabel,reply} from './coach.mjs';
import {LANGS,say} from './copy.mjs';
import {DEMO_SURAH,LEARNERS,demoStorage} from './demo.mjs';
const $=id=>document.getElementById(id),log=$('log'),input=$('question'),params=new URLSearchParams(location.search);
let lang=LANGS.includes(params.get('lang'))?params.get('lang'):'fr',learner=LEARNERS.includes(params.get('learner'))?params.get('learner'):'regular';
let storage,model=null;
const loading=fetch('./model.json').then(r=>r.json()).then(json=>{model=decodeModel(json);});
const s=(key,values)=>say(key,lang,values);
const add=(tag,text,parent,className)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(className)e.className=className;parent.append(e);return e;};
const context=()=>({storage,...DEMO_SURAH,lang});
function chips(parent,topics,other){
 const row=add('div','',parent,'chips');
 for(const topic of topics){const b=add('button',chipLabel(topic,lang),row);b.type='button';b.dataset.topic=topic;
  b.onclick=()=>{mine(b.textContent);show(reply({kind:'topic',topic:topic==='askShort'?'askPlan':topic},context(),topic==='askShort'?b.textContent:''));};}
 if(other){const b=add('button',s('chooseOther'),row);b.type='button';b.dataset.topic='other';b.onclick=()=>{mine(b.textContent);show(reply({kind:'unknown'},context(),''));};}
}
function mine(text){add('p',text,log,'turn mine').dir='auto';}
function show(answer){
 // Older suggestions leave the page: one set of choices at a time.
 for(const old of log.querySelectorAll('.chips'))old.remove();
 const turn=add('section','',log,'turn'),box=add('div','',turn,'coach');box.dataset.topic=answer.topic;
 let main=true;
 for(const block of answer.blocks){
  if(block.type==='text')add('p',block.text,box,block.tone);
  else if(block.type==='steps'||block.type==='list'){const list=add(block.type==='steps'?'ol':'ul','',box);for(const item of block.items)add('li',item,list);}
  else{
   const card=add('div','',box,'exercise');add('strong',block.title,card);add('span',block.why,card);
   const go=add('button',s('prepare'),card,main?'gold':'quiet');go.type='button';go.dataset.exercise=`${block.task.surah}:${block.task.ayah}`;main=false;
   go.setAttribute('aria-label',`${s('prepare')} · ${block.title}`);
   go.onclick=()=>{mine(block.title);show({topic:'prepared',blocks:[{type:'text',text:s('prepared')}],next:['askPlan','askMethod']});};
  }
 }
 chips(turn,answer.next,answer.other);
 // Show the start of a long answer, not its end.
 log.scrollTop=turn.offsetTop-log.offsetTop-64;
}
function start(){
 storage=demoStorage(learner);
 document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
 $('title').textContent=s('title');$('back').setAttribute('aria-label',s('back'));$('send').setAttribute('aria-label',s('send'));
 input.placeholder=s('ask');input.setAttribute('aria-label',s('ask'));$('local').textContent=s('local');
 log.setAttribute('aria-label',s('title'));log.replaceChildren();
 show({topic:'hello',blocks:[{type:'text',text:s(learner==='new'?'helloNew':'hello')}],next:learner==='new'?['askPlan','askMethod','askAbout']:['askPlan','askProgress','askDifficulty','askWeek']});
 log.scrollTop=0;
}
$('form').addEventListener('submit',async event=>{
 event.preventDefault();const question=input.value.trim();if(!question)return;
 input.value='';mine(question);
 try{await loading;}catch{show(reply({kind:'unknown'},context(),''));return;}
 show(reply(understand(model,question),context(),question));
});
$('lang').value=lang;$('learner').value=learner;
$('lang').onchange=e=>{lang=e.target.value;start();};$('learner').onchange=e=>{learner=e.target.value;start();};
const theme=value=>{document.documentElement.dataset.theme=value;$('theme').value=value;};theme(params.get('theme')==='dark'?'dark':'light');$('theme').onchange=e=>theme(e.target.value);
if(params.has('nolab'))document.documentElement.dataset.lab='off';
start();
