// Visual-only home refinements; prayer timing and navigation stay untouched.
(()=>{
 const labels={fr:'Horaires de prière',en:'Prayer times',tr:'Namaz vakitleri',de:'Gebetszeiten',ar:'مواقيت الصلاة'};
 const heading=document.getElementById('deen-home-prayer-heading');
 function translate(){if(heading)heading.textContent='🕌 '+(labels[document.documentElement.lang.split('-')[0]]||labels.fr);}
 translate();
 new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 const ns='http://www.w3.org/2000/svg';
 function people(glyph){
  if(!glyph||glyph.dataset.peopleIcon==='true')return;
  const svg=document.createElementNS(ns,'svg');
  for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.6','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(k,v);
  const shapes=[['circle',{cx:'9',cy:'7',r:'3'}],['path',{d:'M2 21v-3a7 7 0 0 1 14 0v3M16 4a3 3 0 0 1 0 6m2 3a5 5 0 0 1 4 5v3'}]];
  for(const [tag,attrs] of shapes){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);svg.append(el);}
  glyph.dataset.peopleIcon='true';glyph.replaceChildren(svg);
 }
 const nav=document.getElementById('deen-bottom-nav');
 people(nav?.querySelectorAll('button')[3]?.querySelector('.deen-nav-glyph'));
 const grid=document.getElementById('deen-home-universes');
 function refresh(){people(grid?.querySelectorAll('.deen-universe-trigger')[4]?.querySelector('.deen-universe-glyph'));}
 refresh();
 if(grid)new MutationObserver(refresh).observe(grid,{subtree:true,childList:true});
})();
