// Fight: the screen is in play.html, this file runs the rules and updates it. G holds the state of the fight.
let G=null;
function playInit(){
  if(teamIdx().length<5){store.set("jc_msg","Pick your team first: 5 openers, or press Random or Strongest.");go("team");return}
  start();
}
function start(){
  G={teams:[{o:teamIdx().map(i=>O[i]),e:[...E]},{o:shuf(O).slice(0,5),e:[...E]}],hp:[100,100],st:Math.random()<.5?0:1,t:0,last:false,over:false,pick:null,res:"",log:[]};
  G.bonus=[0,1].map(p=>new Set(G.teams[p].o.map(o=>o.belt)).size===1); // same-belt team: Style x2
  G.log.unshift("Coin flip: "+(G.st?"the computer starts.":"you start."));
  nxt();
}
function nxt(){
  if(G.over){render();return}
  G.p=G.t%2===0?G.st:1-G.st;
  render();
  if(G.p===1)setTimeout(ai,1000);
}
function ai(){
  if(G.over)return;
  const t=G.teams[1],o=rnd(t.o),c=t.e.filter(e=>!bad(o,e));
  mv(1,o,c.length?rnd(c):null);
}
function mv(p,o,en){
  const t=G.teams[p],q=1-p,who=p?"Computer":"You";
  t.o=t.o.filter(x=>x!==o);if(en)t.e=t.e.filter(x=>x!==en);
  const e=en?(o.e+en.e)/2:o.e;let s=en?Math.max(o.s,en.s):o.s;if(G.bonus[p])s=Math.min(1,s*2);
  const i=o.i+(en?en.i:0),hit=Math.random()<e,crit=hit&&Math.random()<s,d=hit?Math.round(i*100*(crit?1.5:1)):0;
  G.hp[q]=Math.max(0,G.hp[q]-d);G.t++;G.pick=null;
  G.log.unshift(`${who}: ${o.n}${en?" + "+en.n:""}: ${hit?(crit?"flashy finish! ":"")+d+" damage":"it fails"}`);
  if(G.last){
    G.over=true;
    G.res=G.hp[G.st]<=0?"Draw: the last move knocked out the starter.":(G.st===0?"You win: the computer’s last move was not enough.":"The computer wins: your last move was not enough.");
  }else if(G.hp[q]===0){
    if(q===G.st){G.over=true;G.res=p===0?"You win by knockout.":"The computer wins by knockout."}
    else{G.last=true;G.log.unshift((q?"The computer":"You")+" got knocked out and get one last move!")}
  }else if(G.t>=10){
    G.over=true;const[a,b]=G.hp;
    G.res=a===b?"Draw: equal HP.":(a>b?"You win on HP.":"The computer wins on HP.");
  }
  nxt();
}
function pk(i){G.pick=G.teams[0].o[i];render()}
function en(i){mv(0,G.pick,G.teams[0].e[i])}
function back(){G.pick=null;render()}
function alone(){mv(0,G.pick,null)}
// Show only one of the four sections that are in play.html
function show(id){["waiting","openerStep","endingStep","result"].forEach(s=>$(s).hidden=s!==id)}
function render(){
  [0,1].forEach(p=>{$("hp"+p).textContent=G.hp[p];$("bar"+p).style.width=G.hp[p]+"%";$("st"+p).textContent=G.st===p?" (started)":""});
  $("turn").textContent=Math.min(G.t+1,10);
  $("left").textContent=G.teams[1].o.length+" openers and "+G.teams[1].e.length+" endings";
  $("log").innerHTML=G.log.map(x=>`<div>${x}</div>`).join("");
  if(G.over){$("resText").textContent=G.res;show("result")}
  else if(G.p===1){$("waitText").textContent=G.last?"The computer gets one last move…":"The computer is choosing…";show("waiting")}
  else if(!G.pick){
    $("openerPrompt").textContent=(G.last?"One last move! ":"")+"Your turn: choose an opener";
    $("handOpeners").innerHTML=G.teams[0].o.map((o,i)=>card(o,"o",{tag:"button",attr:`onclick="pk(${i})"`})).join("");
    show("openerStep");
  }else{
    const o=G.pick,t=G.teams[0];
    $("pickName").textContent=o.n;
    $("handEndings").innerHTML=t.e.map((e,i)=>{const r=bad(o,e);return card(e,"e",{tag:"button",attr:`${r?"disabled":""} onclick="en(${i})"`,note:r})}).join("");
    $("aloneBtn").disabled=t.e.some(e=>!bad(o,e)); // only allowed when no ending fits
    show("endingStep");
  }
}
if(!window.SPA)playInit();
