
/* Games tab: loads games.json, search, player, fullscreen */

// ---------- GAMES ----------

// games.json format:
// [
//   {
//     "name": "Game",
//     "file": "games/game.html",
//     "img": "images/game.png"
//   }
// ]

const PLACEHOLDER_IMG = 'https://cdn.jsdelivr.net/gh/ToxicBurstXZ/img@main/place-holder.png';

const GAMES = [];

let gamesState = 'loading'; // loading | ok | failed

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

function openGame(g) {

  const token = ++openToken;

  gameTitle.textContent = g.title;

  gameStage.innerHTML = '';

  gamesList.hidden = true;
  gamePlayer.hidden = false;

  // Check if a file exists in the JSON entry
  if (!g.src) {
    showError();
    return;
  }

  try {

    // Resolve the file path from games.json
    const url = new URL(g.src, document.baseURI);

    // Create game iframe
    const iframe = document.createElement('iframe');

    iframe.allow = 'fullscreen; autoplay; gamepad';

    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = 'none';

    iframe.setAttribute('title', g.title);

    // Load the HTML file directly.
    // The browser interprets HTML, CSS and JavaScript automatically.
    iframe.src = url.href;

    // Prevent an outdated game from being inserted
    if (token !== openToken || gamePlayer.hidden) {
      return;
    }

    gameStage.appendChild(iframe);

  } catch (error) {

    console.error('Failed to load game:', error);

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

  // Invalidate the current game session
  openToken++;

  // Exit fullscreen if active
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  }

  // Remove game iframe
  gameStage.innerHTML = '';

  // Return to games list
  gamePlayer.hidden = true;
  gamesList.hidden = false;

}


// ---------- SEARCH ----------

gameSearch.addEventListener('input', renderGames);


// ---------- BACK BUTTON ----------

document.getElementById('gameBack').addEventListener('click', closeGame);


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

  .then(r => {

    if (!r.ok) {
      throw new Error('Could not load games.json');
    }

    return r.json();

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

    console.error('Games loading error:', error);

    gamesState = 'failed';

    GAMES.length = 0;

    renderGames();

  });
