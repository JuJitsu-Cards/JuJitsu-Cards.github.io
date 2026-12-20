// Team page: the page itself is in team.html, this file only draws the cards and handles clicks
function teamInit(){
  const y=window.scrollY,sel=teamIdx();
  $("teamMsg").textContent=store.get("jc_msg","");store.set("jc_msg","");
  $("teamCount").textContent=sel.length;
  $("teamOpeners").innerHTML=O.map((o,i)=>card(o,"o",{tag:"button",cls:sel.includes(i)?" selected":"",attr:`onclick="pick(${i})"`})).join("");
  $("teamEndings").innerHTML=E.map(c=>card(c,"e")).join("");
  window.scrollTo(0,y);
}
function pick(i){
  let s=teamIdx();
  if(s.includes(i))s=s.filter(x=>x!==i);
  else if(s.length<5)s.push(i);
  else store.set("jc_msg","Your team already has 5 openers. Tap a picked card to remove it first.");
  store.set("jc_team",s);teamInit();
}
function rand(){store.set("jc_team",shuf([...O.keys()]).slice(0,5));teamInit()}
function strong(){store.set("jc_team",[...O.keys()].sort((a,b)=>score(O[b])-score(O[a])).slice(0,5));teamInit()}
if(!window.SPA)teamInit();
