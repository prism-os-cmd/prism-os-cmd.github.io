/* Games tab: loads games.json, search, player, fullscreen */
// ---------- games ----------
// The list comes from games.json: [{"name":"Game","file":"path/to/game.html","img":"path/to/icon.png"}, ...]
const PLACEHOLDER_IMG='https://cdn.jsdelivr.net/gh/ToxicBurstXZ/img@main/place-holder.png';
const GAMES=[];
let gamesState='loading';   // loading | ok | failed
const gameGrid=document.getElementById('gameGrid'), gameSearch=document.getElementById('gameSearch');
const gamesList=document.getElementById('gamesList'), gamePlayer=document.getElementById('gamePlayer');
const gameStage=document.getElementById('gameStage'), gameTitle=document.getElementById('gameTitle');
function renderGames(){
  const q=gameSearch.value.trim().toLowerCase();
  const list=GAMES.filter(g=>g.title.toLowerCase().includes(q));
  gameGrid.innerHTML='';
  list.forEach(g=>{
    const b=document.createElement('button');
    b.type='button'; b.className='game'; b.disabled=!!g.soon;
    const th=document.createElement('div'); th.className='thumb';
    const im=document.createElement('img'); im.alt=g.title;
    let fellBack=false;
    im.addEventListener('error',()=>{ if(!fellBack){ fellBack=true; im.src=PLACEHOLDER_IMG; } });   // if : picture failed then : swap in the placeholder
    im.src=g.img||PLACEHOLDER_IMG;
    th.appendChild(im);
    const nm=document.createElement('div'); nm.className='name'; nm.textContent=g.title;
    b.append(th,nm);
    if(!g.soon) b.addEventListener('click',()=>openGame(g));
    gameGrid.appendChild(b);
  });
  const em=document.getElementById('gameEmpty');
  if(gamesState==='failed'){ em.textContent='Error! Something went wrong...'; em.hidden=false; }
  else { em.textContent='No games found.'; em.hidden=gamesState==='loading'||list.length>0; }
}
let openToken=0;
async function openGame(g){
  const token=++openToken;
  gameTitle.textContent=g.title; gameStage.innerHTML='';
  gamesList.hidden=true; gamePlayer.hidden=false;
  let ok=false;
  if(g.src){
    try{
      const url=new URL(g.src,location.href);
      if(location.protocol==='file:'){ ok=true; }
      else if(url.origin===location.origin){
        const r=await fetch(url); ok=r.ok;
        if(!ok) console.warn('Game file not found:',url.href,r.status);
      } else { await fetch(url,{mode:'no-cors'}); ok=true; }
    }catch(e){ ok=false; console.warn('Game could not load:',g.src,e); }
  }
  if(token!==openToken||gamePlayer.hidden) return;
  if(!ok){ showError(); return; }
  const f=document.createElement('iframe'); f.src=g.src; f.allow='fullscreen'; f.addEventListener('error',showError);
  gameStage.innerHTML=''; gameStage.appendChild(f);
}
function showError(){
  gameStage.innerHTML='';
  const d=document.createElement('div'); d.className='game-error';
  d.textContent='Error! Something went wrong...';
  gameStage.appendChild(d);
}
function closeGame(){
  if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  gameStage.innerHTML=''; gamePlayer.hidden=true; gamesList.hidden=false;
}
gameSearch.addEventListener('input',renderGames);
document.getElementById('gameBack').addEventListener('click',closeGame);
document.getElementById('gameFull').addEventListener('click',()=>{
  if(document.fullscreenElement){ document.exitFullscreen().catch(()=>{}); return; }
  const req=gameStage.requestFullscreen||gameStage.webkitRequestFullscreen;
  if(req){ const p=req.call(gameStage); if(p&&p.catch) p.catch(()=>{}); }
});
renderGames();
fetch('games.json').then(r=>r.ok?r.json():Promise.reject()).then(list=>{
  if(!Array.isArray(list)) throw 0;
  list.forEach(g=>GAMES.push({title:g.name||g.title,img:g.img,src:g.file||g.src}));
  gamesState='ok'; renderGames();
}).catch(()=>{
  GAMES.length=0;
  for(let i=1;i<=14;i++) GAMES.push({title:'Game '+i});
  gamesState='ok'; renderGames();
});
