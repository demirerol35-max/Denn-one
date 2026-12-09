// Original decorative pictograms, not photographs or evidence of current events.
// Fixed local vector data only. No fetched imagery, external URLs or HTML insertion.
const NS='http://www.w3.org/2000/svg';
const motifs=Object.freeze({
 makkah:[['path',{d:'M108 106 108 54 160 31 212 54 212 106 160 130Z',fill:'#142623'}],['path',{d:'M108 54 160 76 212 54 M160 76V130 M108 73 160 95 212 73',stroke:'#e8ca85'}],['path',{d:'M174 101V83L191 76V94Z',fill:'#d9b866'}],['path',{d:'M67 134Q160 151 253 134 M88 147Q160 158 232 147',opacity:'.5'}]],
 madinah:[['path',{d:'M112 115V82Q112 56 160 35Q208 56 208 82V115Z',fill:'#30816a'}],['path',{d:'M103 115H217 M126 115V89H194V115 M160 35V25 M156 24H164'}],['path',{d:'M75 115V49L82 39 89 49V115 M231 115V49L238 39 245 49V115 M72 68H92 M228 68H248'}],['path',{d:'M62 126H258'}]],
 daily:[['path',{d:'M160 66Q128 44 91 56V116Q128 106 160 127Q192 106 229 116V56Q192 44 160 66Z',fill:'#27644e'}],['path',{d:'M160 66V127 M103 73Q130 68 148 80 M103 86Q130 81 148 93 M172 80Q190 68 217 73 M172 93Q190 81 217 86'}],['path',{d:'M104 137H216 M133 127L122 137 M187 127L198 137'}]],
 hadith:[['rect',{x:112,y:43,width:96,height:89,rx:9,fill:'#27644e'}],['path',{d:'M126 43V132 M141 62H192 M141 76H192 M141 90H183 M141 104H176'}],['path',{d:'M180 43V66L188 60 196 66V43',fill:'#d9b866'}]],
 knowledge:[['path',{d:'M160 34 174 59 203 60 189 85 203 110 174 111 160 136 146 111 117 110 131 85 117 60 146 59Z',fill:'#27644e'}],['path',{d:'M160 54 191 85 160 116 129 85Z M160 65V105 M140 85H180'}],['circle',{cx:160,cy:85,r:8,fill:'#d9b866'}]],
 culture:[['path',{d:'M101 132V79Q101 48 160 31Q219 48 219 79V132 M119 132V82Q119 61 160 48Q201 61 201 82V132',fill:'#27644e'}],['path',{d:'M132 132V85Q132 72 160 62Q188 72 188 85V132 M86 132H234 M142 101H178'}]],
 news:[['rect',{x:103,y:42,width:114,height:89,rx:8,fill:'#27644e'}],['rect',{x:116,y:57,width:32,height:29,rx:3,fill:'#c8ae72'}],['path',{d:'M159 58H204 M159 68H204 M159 78H194 M116 99H204 M116 111H204'}]],
 quba:[['path',{d:'M91 125V77H229V125Z',fill:'#356953'}],['path',{d:'M130 77Q130 47 160 36Q190 47 190 77Z',fill:'#c8d8c6'}],['path',{d:'M67 125V49L76 35 85 49V125 M235 125V49L244 35 253 49V125 M64 65H88 M232 65H256'}],['path',{d:'M144 125V99Q160 81 176 99V125 M104 125V95H126V125 M194 125V95H216V125 M54 132H266'}]],
 heritage:[['path',{d:'M85 135V64L125 43V135 M125 135V51L168 29V135 M168 135V67L213 46V135 M213 135V91L246 74V135Z',fill:'#8a7651'}],['path',{d:'M97 82H111 M97 101H111 M139 67H154 M139 87H154 M139 107H154 M181 85H198 M181 105H198 M224 111H236 M66 138H256'}]],
 manuscripts:[['path',{d:'M87 49Q140 39 186 63L178 123Q135 103 80 114Z',fill:'#a78e5e'}],['path',{d:'M100 64L165 75 M98 76L163 87 M96 88L153 98',stroke:'#27392f'}],['path',{d:'M190 46L228 36 246 123 206 130Z',fill:'#634e36'}],['path',{d:'M203 60L224 54 M206 73L227 67 M209 86L230 80 M212 99L233 93'}]],
 events:[['rect',{x:112,y:50,width:96,height:82,rx:8,fill:'#27644e'}],['path',{d:'M112 72H208 M135 40V60 M185 40V60 M130 89H142 M154 89H166 M178 89H190 M130 106H142 M154 106H166 M178 106H190'}],['path',{d:'M165 84 171 100 188 101 175 111 179 128 165 118 151 128 155 111 142 101 159 100Z',fill:'#d9b866',stroke:'none'}]]
});
export const ART_KEYS=Object.freeze(Object.keys(motifs));
export function makeDiscoverArt(doc,key){
 const node=(name,attrs)=>{const n=doc.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n};
 const svg=node('svg',{viewBox:'0 0 320 160',class:'discover-art','aria-hidden':'true',focusable:'false'});
 svg.dataset.art=Object.hasOwn(motifs,key)?key:'news';
 svg.append(node('rect',{width:320,height:160,rx:12,fill:'#102f29'}));
 const ornament=node('g',{fill:'none',stroke:'#d9b866','stroke-width':'.8',opacity:'.19'});
 for(const x of [18,302])for(const y of [16,80,144])ornament.append(node('path',{d:'M'+x+' '+(y-14)+'l14 14-14 14-14-14Z M'+(x-10)+' '+(y-10)+'h20v20h-20Z'}));
 ornament.append(node('circle',{cx:160,cy:80,r:70}),node('circle',{cx:160,cy:80,r:62}));
 svg.append(ornament);
 const scene=node('g',{fill:'none',stroke:'#e5c783','stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round'});
 for(const [name,attrs] of motifs[svg.dataset.art])scene.append(node(name,attrs));
 svg.append(scene);return svg;
}

const articleArt=Object.freeze({'spa-20261208-quba':'quba','spa-20261202-mosques':'makkah','spa-20261129-umrah':'makkah','unesco-20261125-yemen':'heritage','spa-20261208-quran-museum':'manuscripts'});
export function newsArtKey(id){return Object.hasOwn(articleArt,id)?articleArt[id]:'news'}
