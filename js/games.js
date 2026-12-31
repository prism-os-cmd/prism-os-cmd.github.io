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
    im.addEventListener('error',()=>{ if(!fellBack){ fellBack=true; im.src=PLACEHOLDER_IMG; } });   // picture failed: swap in the placeholder
    im.src=g.img||PLACEHOLDER_IMG;                                                                  // no picture given: placeholder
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
// Looks at the game's file and says what it is: 'html' | 'notHtml' | 'unreachable' | 'unknown' (couldn't check)
async function checkGameFile(src){
  if(location.protocol==='file:') return 'unknown';                       // browsers block these checks from file://
  const url=new URL(src,location.href);
  try{
    const r=await fetch(url);                                             // works on your own site and on sites that allow it (GitHub Pages does)
    if(!r.ok){ console.warn('Game file not found:',url.href,r.status); return 'unreachable'; }
    const type=(r.headers.get('content-type')||'').toLowerCase();
    if(type && !/text\/html|application\/xhtml|text\/plain|octet-stream/.test(type)) return 'notHtml';   // json, javascript, css, images...
    let head='';
    if(r.body&&r.body.getReader){                                         // only read the start of the file
      const reader=r.body.getReader(), dec=new TextDecoder();
      while(head.length<4000){ const {done,value}=await reader.read(); if(done) break; head+=dec.decode(value,{stream:true}); }
      reader.cancel();
    } else head=(await r.text()).slice(0,4000);
    return /<!doctype\s+html|<\s*(html|head|body|script|canvas|div|style|meta|title)[\s>]/i.test(head) ? 'html' : 'notHtml';
  }catch(e){
    if(url.origin===location.origin) return 'unreachable';
    try{ await fetch(url,{mode:'no-cors'}); return 'unknown'; }catch(e2){ return 'unreachable'; }   // other site won't let us read it: can't check, try anyway
  }
}

let openToken = 0;

async function openGame(g) {
  const token = ++openToken;

  gameTitle.textContent = g.title;
  gameStage.innerHTML = '';

  gamesList.hidden = true;
  gamePlayer.hidden = false;

  if (!g.src) {
    showError();
    return;
  }

  try {
    const url = new URL(g.src, location.href);

    const iframe = document.createElement('iframe');

    iframe.allow = 'fullscreen; autoplay; gamepad';
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = 'none';

    iframe.addEventListener('error', () => {
      if (token === openToken) showError();
    });

    // Load the HTML file directly.
    // The browser automatically interprets HTML, CSS and JavaScript.
    iframe.src = url.href;

    if (token !== openToken || gamePlayer.hidden) return;

    gameStage.innerHTML = '';
    gameStage.appendChild(iframe);

  } catch (error) {
    console.error('Failed to load game:', error);
    if (token === openToken) showError();
  }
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
  // games.json missing or broken: still show buttons (no image, no file) so the layout works
  GAMES.length=0;
  for(let i=1;i<=14;i++) GAMES.push({title:'Game '+i});
  gamesState='ok'; renderGames();
});
