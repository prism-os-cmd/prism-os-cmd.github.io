/* Games tab: loads games.json, search, player, fullscreen */

// ---------- GAMES ----------

const PLACEHOLDER_IMG =
  'https://cdn.jsdelivr.net/gh/ToxicBurstXZ/img@main/place-holder.png';

const GAMES = [];

let gamesState = 'loading';

const gameGrid = document.getElementById('gameGrid');
const gameSearch = document.getElementById('gameSearch');

const gamesList = document.getElementById('gamesList');
const gamePlayer = document.getElementById('gamePlayer');

const gameStage = document.getElementById('gameStage');
const gameTitle = document.getElementById('gameTitle');


// ---------- RENDER GAMES ----------

function renderGames() {

  const q = gameSearch.value.trim().toLowerCase();

  const list = GAMES.filter(g =>
    g.title.toLowerCase().includes(q)
  );

  gameGrid.innerHTML = '';

  list.forEach(g => {

    const b = document.createElement('button');

    b.type = 'button';
    b.className = 'game';
    b.disabled = !!g.soon;

    // Thumbnail
    const th = document.createElement('div');
    th.className = 'thumb';

    const im = document.createElement('img');

    im.alt = g.title;

    let fellBack = false;

    im.addEventListener('error', () => {

      if (!fellBack) {
        fellBack = true;
        im.src = PLACEHOLDER_IMG;
      }

    });

    im.src = g.img || PLACEHOLDER_IMG;

    th.appendChild(im);

    // Game name
    const nm = document.createElement('div');

    nm.className = 'name';
    nm.textContent = g.title;

    b.append(th, nm);

    // Open game
    if (!g.soon) {
      b.addEventListener('click', () => openGame(g));
    }

    gameGrid.appendChild(b);

  });

  // Empty state
  const em = document.getElementById('gameEmpty');

  if (gamesState === 'failed') {

    em.textContent = 'Error! Something went wrong...';
    em.hidden = false;

  } else {

    em.textContent = 'No games found.';
    em.hidden = gamesState === 'loading' || list.length > 0;

  }

}


// ---------- GAME PLAYER ----------

const HTML_RE =
  /<!doctype\s+html|<\s*(html|head|body|script|canvas|div|style|meta|title)[\s>]/i;

// Looks at the game's link WITHOUT running it.
// Returns { kind: 'html' | 'notHtml' | 'unreachable' | 'unknown', text }
//   "text" is only filled in when the server sends the page as plain text,
//   so it can be rendered instead of being shown as code.
async function checkGame(url) {

  // Browsers block these checks from file://, so just try to open it
  if (location.protocol === 'file:') return { kind: 'unknown' };

  try {

    const r = await fetch(url.href);

    if (!r.ok) {
      console.warn('Game file not found:', url.href, r.status);
      return { kind: 'unreachable' };
    }

    const type = (r.headers.get('content-type') || '').toLowerCase();

    // A normal web page: it will be opened from its real address below,
    // so it runs exactly like it does on its own (no text reading needed)
    if (/text\/html|application\/xhtml/.test(type)) {
      if (r.body && r.body.cancel) r.body.cancel();
      return { kind: 'html' };
    }

    // JSON, JavaScript, CSS, images... are not games
    if (type && !/text\/plain|octet-stream/.test(type)) {
      return { kind: 'notHtml' };
    }

    // Plain text: only a game if it really contains a web page
    const text = await r.text();

    return HTML_RE.test(text.slice(0, 4000))
      ? { kind: 'html', text }
      : { kind: 'notHtml' };

  } catch (e) {

    if (url.origin === location.origin) return { kind: 'unreachable' };

    // Another site that won't let us read it: can't check, so just try to open it
    try {
      await fetch(url.href, { mode: 'no-cors' });
      return { kind: 'unknown' };
    } catch (e2) {
      return { kind: 'unreachable' };
    }

  }

}

// Only used for pages the server sent as plain text:
// makes the page's own relative files (scripts, images, sounds) use the right folder
function withBase(html, url) {

  if (/<base\b/i.test(html)) return html;

  const baseTag = '<base href="' + new URL('.', url).href + '">';

  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head[^>]*>/i, m => m + baseTag);
  }

  if (/<html[^>]*>/i.test(html)) {
    return html.replace(/<html[^>]*>/i, m => m + '<head>' + baseTag + '</head>');
  }

  return '<!DOCTYPE html><html><head><meta charset="UTF-8">' +
    baseTag + '</head><body>' + html + '</body></html>';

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

    const url = new URL(g.src, document.baseURI);

    const res = await checkGame(url);

    // Make sure the player hasn't changed
    if (token !== openToken || gamePlayer.hidden) return;

    if (res.kind === 'notHtml' || res.kind === 'unreachable') {
      showError();
      return;
    }

    const iframe = document.createElement('iframe');

    iframe.allow = 'fullscreen; autoplay; gamepad';

    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = 'none';

    iframe.setAttribute('title', g.title);

    if (res.text) {
      // Server sent the page as plain text: run it instead of showing its code
      iframe.srcdoc = withBase(res.text, url);
    } else {
      // Normal page: open the real link, so the game runs as it does on its own
      iframe.src = url.href;
    }

    gameStage.innerHTML = '';
    gameStage.appendChild(iframe);

  } catch (error) {

    console.error('Game loading error:', error);

    if (token === openToken) {
      showError();
    }

  }

}


// ---------- ERROR SCREEN ----------

function showError() {

  gameStage.innerHTML = '';

  const d = document.createElement('div');

  d.className = 'game-error';

  d.textContent = 'Error! Something went wrong...';

  gameStage.appendChild(d);

}


// ---------- CLOSE GAME ----------

function closeGame() {

  // Cancel any pending game download
  openToken++;

  // Exit fullscreen
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  }

  // Remove game
  gameStage.innerHTML = '';

  // Return to game list
  gamePlayer.hidden = true;
  gamesList.hidden = false;

}


// ---------- SEARCH ----------

gameSearch.addEventListener('input', renderGames);


// ---------- BACK BUTTON ----------

document.getElementById('gameBack').addEventListener(
  'click',
  closeGame
);


// ---------- FULLSCREEN ----------

document.getElementById('gameFull').addEventListener('click', () => {

  if (document.fullscreenElement) {

    document.exitFullscreen().catch(() => {});
    return;

  }

  const req =
    gameStage.requestFullscreen ||
    gameStage.webkitRequestFullscreen;

  if (req) {

    const p = req.call(gameStage);

    if (p && p.catch) {
      p.catch(() => {});
    }

  }

});


// ---------- LOAD GAMES.JSON ----------

renderGames();

fetch('games.json')

  .then(response => {

    if (!response.ok) {
      throw new Error('Could not load games.json');
    }

    return response.json();

  })

  .then(list => {

    if (!Array.isArray(list)) {
      throw new Error('games.json must contain an array');
    }

    list.forEach(g => {

      GAMES.push({

        title: g.name || g.title || 'Untitled Game',

        img: g.img || PLACEHOLDER_IMG,

        src: g.file || g.src || null,

        soon: !!g.soon

      });

    });

    gamesState = 'ok';

    renderGames();

  })

  .catch(error => {

    console.error('Games JSON loading error:', error);

    gamesState = 'failed';

    GAMES.length = 0;

    renderGames();

  });
