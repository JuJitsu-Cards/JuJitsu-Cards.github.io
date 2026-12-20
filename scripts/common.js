// Helpers shared by the Team and Play pages
const $=id=>document.getElementById(id),pc=x=>Math.round(x*100)+"%",rnd=a=>a[Math.floor(Math.random()*a.length)];
const shuf=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
const score=o=>o.e*o.i*(1+Math.min(1,o.s*2)/2); // average damage with the same-belt Style x2 bonus
// Go to another page
function go(p){if(window.SPA)location.hash=p;else location.href=(p==="menu"?"index":p)+".html"}
// Small saved state (the team) that survives moving between pages
const mem={},store={
  get(k,d){try{const v=localStorage.getItem(k);if(v!==null)return JSON.parse(v)}catch(e){}return k in mem?mem[k]:d},
  set(k,v){mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const teamIdx=()=>store.get("jc_team",[]).filter(i=>O[i]);
// Rule: an ending is not allowed if the opener already ends with the same type, or if the position does not fit
function bad(o,en){
  if(o.en!=="N"&&o.en===en.t)return"Already ends with a "+TN[o.en].toLowerCase();
  if(en.f==="S"&&o.po!=="S")return"Needs opponent standing";
  if(en.f==="G"&&o.po!=="G")return"Needs opponent on the ground";
  return"";
}
// Draws one card. k = "o" opener or "e" ending. x = {tag, attr, cls, note}
function card(c,k,x={}){
  const e=k==="e",st=(l,v,sc)=>`<div class="stat"><span>${l}</span><i><b style="width:${Math.min(100,Math.round(v*sc*100))}%"></b></i><em>${pc(v)}</em></div>`;
  const tag=e?`Ending · ${TN[c.t]} · from ${FN[c.f]}`:`Opener · ends: ${TN[c.en]} · leaves: ${c.po==="S"?"Standing":"Ground"}`;
  const t=x.tag||"div";
  return`<${t} class="card${e?" ending":""}${x.cls||""}" ${x.attr||""}><h3>${c.n}</h3><div class="art">${e?IC[c.t]:"🥋"}</div><div class="tag">${tag}</div>${st("EFF",c.e,1)}${st("STY",c.s,2)}${st("IMP",c.i,e?6:2.5)}${x.note?`<div class="tag">✗ ${x.note}</div>`:""}</${t}>`;
}
