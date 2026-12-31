// tools/make-phrases.js
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..');
const H=s=>{let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0,c;i<s.length;i++){c=s.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return(4294967296*(2097151&h2)+(h1>>>0)).toString(36);};
const norm=t=>String(t||'').replace(/___/g,'blank').replace(/\s+/g,' ').trim();
const LABRE=/(?:^|\s)((?:(?:Dr|Mr|Ms|Mrs)\.\s)?[A-Z][a-z]+(?:\s[A-Z][a-z]+)?):\s/g;
function turns(text){const re=new RegExp(LABRE.source,'g'),marks=[];let m;while((m=re.exec(text)))marks.push({who:m[1],s:m.index+m[0].length,e:m.index});
 if(!marks.length)return[{v:0,t:text.trim()}];const learner=marks.some(k=>k.who==='You')?'You':null;
 return marks.map((k,i)=>({v:learner&&k.who===learner?1:0,t:text.slice(k.s,i+1<marks.length?marks[i+1].e:text.length).trim()})).filter(x=>x.t);}
const FEM=new Set('Ruby Emma Kim Tina Mom Nina Sofia Mia Hannah Zoe Chen Gina Alvarez Lily Rosa Naomi Hale Clara Yuki Nadia Mei Vega Priya Carla Reyes Dani Dana Leila Ivy Lena Okafor Dubois Camila Gabi Ito Noa Maya Wren Sofi Hana Bea Kowalski Rosie Pearl Mora Edie Nia Amira Marta Vance Delia Lindqvist Salma Tess Dara Haddad Tanaka Ellery Ayesha Cass Selene Ingrid Linnea Calloway Whitaker Naledi Lindholm Moreau Nakamura Abernathy Petrova Okello Pemberton Dalgaard Ferreira Fairweather'.split(' '));
const gender=n=>{if(/^(Mr\.|Don |Grandpa|Uncle|Dad)/.test(n))return'M';if(/^(Ms\.|Mrs\.|Mom|Aunt|Grandma|Miss)/.test(n))return'F';return n.split(' ').some(p=>FEM.has(p))?'F':'M';};
const POOL={F:['en-US-AriaNeural','en-US-MichelleNeural','en-US-EmmaNeural'],M:['en-US-DavisNeural','en-US-AndrewNeural','en-US-BrianNeural']};
const LEARNER={F:'en-US-GuyNeural',M:'en-US-JennyNeural'};
const w={};w.window=w;vm.createContext(w);
JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8')).files.forEach(f=>vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),w));
const out=new Map();
const add=(text,vi,voice,g)=>{const t=norm(text);if(!t)return;const k=H(t+'|'+(vi?1:0));if(!out.has(k))out.set(k,{k,text:t,vi:vi?1:0,voice,g});};
for(const T of Object.values(w.RZT)){
 const pn=T.mission.persona.name,pg=gender(pn),pv=POOL[pg][parseInt(H(pn),36)%POOL[pg].length];
 const og=pg==='F'?'M':'F',lv=LEARNER[pg];
 const P=t=>add(t,0,pv,pg),L=t=>add(t,1,lv,og);
 turns(T.read.text).forEach(x=>x.v?L(x.t):P(x.t));
 (T.chunks||[]).slice(0,5).forEach(c=>{P(c.ex);P((c.c||'').replace(/…/g,''));});
 if(T.speech)P(T.speech.full);
 (T.say||[]).forEach(s=>P(s.say));
 if(T.listen&&typeof T.listen.audio==='string')P(T.listen.audio);
 if(T.send&&T.send.twist)P(T.send.twist.msg);
}

const X=t=>{const g=parseInt(H(norm(t)),36)%2?'F':'M',pl=POOL[g];add(t,0,pl[parseInt(H(norm(t)+'x'),36)%pl.length],g);};
for(const ex of Object.values(w.RZX||{}))(ex.qs||[]).forEach(q=>{if(q.t==='listen')X(q.audio);else if(q.t==='speak')X(q.say);else if(q.t==='read')X(q.text);else if(q.t==='fix')X(q.s);});
const list=[...out.values()];
fs.writeFileSync(path.join(__dirname,'phrases.json'),JSON.stringify(list));
console.log(list.length+' frases, '+list.reduce((a,x)=>a+x.text.length,0)+' caracteres');
