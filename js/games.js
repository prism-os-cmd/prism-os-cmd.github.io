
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
    b.title = g.title;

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
    nm.title = g.title;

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

  fitTitles();

}


// ---------- FIT TITLES ----------

const MIN_TITLE_PX = 9;

function fitTitles() {

  gameGrid.querySelectorAll('.name').forEach(el => {

    el.style.fontSize = '';

    if (!el.clientWidth) return;

    const base = parseFloat(
      getComputedStyle(el).fontSize
    );

    let size = base;

    while (
      el.scrollWidth > el.clientWidth &&
      size > MIN_TITLE_PX
    ) {

      size -= 0.25;
      el.style.fontSize = size + 'px';

    }

  });

}


// Re-fit when grid changes size
let lastGridWidth = 0;

if (window.ResizeObserver) {

  new ResizeObserver(() => {

    const w = gameGrid.clientWidth;

    if (w !== lastGridWidth) {
      lastGridWidth = w;
      fitTitles();
    }

  }).observe(gameGrid);

} else {

  window.addEventListener('resize', fitTitles);

}

// Re-fit when fonts finish loading
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(fitTitles);
}


// ---------- CHECK GAME FILE ----------

// Checks whether a game file exists without running it.
// Same-origin files can be checked with HEAD requests.
// Cross-origin files may be blocked by CORS.

async function checkFile(url) {

  if (location.protocol === 'file:') {
    return true;
  }

  try {

    const response = await fetch(url.href, {
      method: 'HEAD'
    });

    return response.ok;

  } catch (error) {

    console.warn('Could not check game file:', url.href, error);

    // Cross-origin servers may block HEAD requests.
    // Let the player perform its own check when opening.
    return url.origin !== location.origin;

  }

}


// ---------- GAME PLAYER ----------

const HTML_RE =
  /<!doctype\s+html|<\s*(html|head|body|script|canvas|div|style|meta|title)[\s>]/i;


// Checks the game's link without running it.
// Returns { kind: 'html' | 'notHtml' | 'unreachable' | 'unknown', text }

async function checkGame(url) {

  if (location.protocol === 'file:') {
    return { kind: 'unknown' };
  }

  try {

    const r = await fetch(url.href);

    if (!r.ok) {
      console.warn('Game file not found:', url.href, r.status);
      return { kind: 'unreachable' };
    }

    const type = (r.headers.get('content-type') || '').toLowerCase();

    if (/text\/html|application\/xhtml/.test(type)) {

      if (r.body && r.body.cancel) r.body.cancel();

      return { kind: 'html' };

    }

    if (type && !/text\/plain|octet-stream/.test(type)) {
      return { kind: 'notHtml' };
    }

    const text = await r.text();

    return HTML_RE.test(text.slice(0, 4000))
      ? { kind: 'html', text }
      : { kind: 'notHtml' };

  } catch (e) {

    if (url.origin === location.origin) {
      return { kind: 'unreachable' };
    }

    // Cross-origin pages may prevent reading their content.
    return { kind: 'unknown' };

  }

}


// Fix relative links in plain-text HTML responses

function withBase(html, url) {

  if (/<base\b/i.test(html)) return html;

  const baseTag = '<base href="' + new URL('.', url).href + '">';

  if (/<head[^>]*>/i.test(html)) {

    return html.replace(
      /<head[^>]*>/i,
      m => m + baseTag
    );

  }

  if (/<html[^>]*>/i.test(html)) {

    return html.replace(
      /<html[^>]*>/i,
      m => m + '<head>' + baseTag + '</head>'
    );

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

      iframe.srcdoc = withBase(res.text, url);

    } else {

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

  openToken++;

  if (document.fullscreenElement) {

    document.exitFullscreen().catch(() => {});

  }

  gameStage.innerHTML = '';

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

async function loadGames() {

  try {

    const response = await fetch('games.json');

    if (!response.ok) {
      throw new Error('Could not load games.json');
    }

    const list = await response.json();

    if (!Array.isArray(list)) {
      throw new Error('games.json must contain an array');
    }

    // Check all game files before displaying the menu
    const checkedGames = await Promise.all(

      list.map(async g => {

        const file = String(g.file || g.src || '').trim();

        // No filename = don't show the game
        if (!file) return null;

        let url;

        try {

          url = new URL(file, document.baseURI);

        } catch (error) {

          console.warn('Invalid game URL:', file);
          return null;

        }

        // Missing file = don't show the game
        const exists = await checkFile(url);

        if (!exists) {
          console.warn('Game excluded because its file is missing:', file);
          return null;
        }

        return {

          title: g.name || g.title || 'Untitled Game',

          img: g.img || PLACEHOLDER_IMG,

          src: file,

          soon: !!g.soon

        };

      })

    );

    GAMES.length = 0;

    GAMES.push(...checkedGames.filter(Boolean));

    gamesState = 'ok';

    renderGames();

  } catch (error) {

    console.error('Games JSON loading error:', error);

    gamesState = 'failed';

    GAMES.length = 0;

    renderGames();

  }

}


// Initial render and loading
renderGames();
loadGames();
