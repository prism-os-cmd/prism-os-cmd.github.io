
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

    // Resolve game URL
    const url = new URL(g.src, document.baseURI);

    // Download the actual game file
    const response = await fetch(url.href);

    if (!response.ok) {
      throw new Error(
        'Game file could not be downloaded: ' + response.status
      );
    }

    // Read HTML source
    let html = await response.text();

    // Make sure relative game assets use the correct directory
    if (!/<base\b/i.test(html)) {

      const baseTag =
        '<base href="' + new URL('.', url).href + '">';

      if (/<head[^>]*>/i.test(html)) {

        html = html.replace(
          /<head[^>]*>/i,
          match => match + baseTag
        );

      } else if (/<html[^>]*>/i.test(html)) {

        html = html.replace(
          /<html[^>]*>/i,
          match => match + '<head>' + baseTag + '</head>'
        );

      } else {

        html =
          '<!DOCTYPE html>' +
          '<html>' +
          '<head>' +
          '<meta charset="UTF-8">' +
          baseTag +
          '</head>' +
          '<body>' +
          html +
          '</body>' +
          '</html>';

      }

    }

    // Make sure the player hasn't changed
    if (token !== openToken || gamePlayer.hidden) return;

    // Create iframe
    const iframe = document.createElement('iframe');

    iframe.allow = 'fullscreen; autoplay; gamepad';

    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = 'none';

    iframe.setAttribute('title', g.title);

    // Execute HTML instead of displaying source code
    iframe.srcdoc = html;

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
