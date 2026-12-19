// REPLACE WITH YOUR REAL CLOUDFLARE WORKER URL
const API_URL = 'https://workers.dev';

const USER_ID = localStorage.getItem('gdx_uid') || ('player_' + Math.floor(Math.random() * 999999));
localStorage.setItem('gdx_uid', USER_ID);

let currentCategory = 'ALL';
let activeTimer = null;
let selectedAvatar = localStorage.getItem('gdx_avatar') || '🎮';
let userXP = parseInt(localStorage.getItem('gdx_xp') || '0', 10);
let localMins = parseInt(localStorage.getItem('gdx_mins') || '4', 10);

// Direct Game Launch Deep Links & Playable In-App Game Endpoints
let GAMES_LIBRARY = [
  // 1. PRO SERVER (4-Minute Trial -> Direct Xbox Cloud Game Player)
  {
    id: 'cloud_fc27',
    title: 'EA Sports FC 27',
    mode: 'PRO',
    provider: 'Pro Server',
    bg: 'linear-gradient(135deg, #0b4f32, #16a34a)',
    icon: '⚽',
    launchUrl: 'https://xbox.com'
  },
  {
    id: 'cloud_gtav',
    title: 'Grand Theft Auto V',
    mode: 'PRO',
    provider: 'Pro Server',
    bg: 'linear-gradient(135deg, #4c1d95, #db2777)',
    icon: '🏎️',
    launchUrl: 'https://xbox.com'
  },

  // 2. INSTANT IN-APP PLAYABLE GAMES (Direct WebGL/HTML5 Game Builds)
  {
    id: 'inst_hexgl',
    title: 'HexGL 3D Futuracer',
    mode: 'INSTANT',
    provider: 'Instant 3D',
    bg: 'linear-gradient(135deg, #0f172a, #0284c7)',
    icon: '🚀',
    embedUrl: 'https://bkcore.com'
  },
  {
    id: 'inst_polytrack',
    title: 'PolyTrack Drift',
    mode: 'INSTANT',
    provider: 'Instant 3D',
    bg: 'linear-gradient(135deg, #7c2d12, #f97316)',
    icon: '🏁',
    embedUrl: 'https://kodub.com'
  },
  {
    id: 'inst_clumsy',
    title: 'Clumsy Bird Arcade',
    mode: 'INSTANT',
    provider: 'Instant Play',
    bg: 'linear-gradient(135deg, #065f46, #10b981)',
    icon: '🦅',
    embedUrl: 'https://github.io'
  },
  {
    id: 'inst_2048',
    title: '2048 Cyber Puzzle',
    mode: 'INSTANT',
    provider: 'Instant Play',
    bg: 'linear-gradient(135deg, #311042, #7c3aed)',
    icon: '🧩',
    embedUrl: 'https://play2048.co'
  },

  // 3. GEFORCE NOW DIRECT GAME DEEP LINKS (Launches straight into NVIDIA's player)
  {
    id: 'gfn_cod',
    title: 'Call of Duty HQ / Warzone',
    mode: 'FREE',
    provider: 'GeForce NOW',
    bg: 'linear-gradient(135deg, #1f2937, #ea580c)',
    icon: '🎯',
    launchUrl: 'https://geforcenow.com'
  },
  {
    id: 'gfn_fortnite',
    title: 'Fortnite Battle Royale',
    mode: 'FREE',
    provider: 'GeForce NOW',
    bg: 'linear-gradient(135deg, #1d4ed8, #06b6d4)',
    icon: '🪂',
    launchUrl: 'https://geforcenow.com'
  },
  {
    id: 'gfn_apex',
    title: 'Apex Legends',
    mode: 'FREE',
    provider: 'GeForce NOW',
    bg: 'linear-gradient(135deg, #7f1d1d, #ef4444)',
    icon: '🔥',
    launchUrl: 'https://geforcenow.com'
  },
  {
    id: 'gfn_rocket',
    title: 'Rocket League',
    mode: 'FREE',
    provider: 'GeForce NOW',
    bg: 'linear-gradient(135deg, #1e3a8a, #3b82f6)',
    icon: '🚗',
    launchUrl: 'https://geforcenow.com'
  },
  {
    id: 'gfn_genshin',
    title: 'Genshin Impact',
    mode: 'FREE',
    provider: 'GeForce NOW',
    bg: 'linear-gradient(135deg, #4338ca, #8b5cf6)',
    icon: '⚔️',
    launchUrl: 'https://geforcenow.com'
  }
];


async function initApp() {
  loadProfileUI();
  updateBalanceUI(localMins);
  checkDailyBtn();
  renderGames();

  // Sync live NVIDIA game-ids from your Cloudflare Worker when online
  try {
    const res = await fetch(`${API_URL}/catalog`);
    if (res.ok) {
      const workerGames = await res.json();
      workerGames.forEach(wg => {
        const match = GAMES_LIBRARY.find(g => wg.title.toLowerCase().includes(g.title.split(':')[0].toLowerCase()));
        if (match && wg.launchUrl) match.launchUrl = wg.launchUrl;
      });
    }
  } catch (e) {
    // Uses built-in direct deep links seamlessly when offline
  }
}

function loadProfileUI() {
  const savedName = localStorage.getItem('gdx_name') || 'Player_X';
  document.getElementById('gamerTagDisplay').textContent = savedName;
  document.getElementById('gamerTagInput').value = savedName;
  document.getElementById('userAvatar').textContent = selectedAvatar;
  const level = Math.floor(userXP / 100) + 1;
  document.getElementById('xpDisplay').textContent = `LVL ${level} • ${userXP} XP`;
}

function addXP(points) {
  userXP += points;
  localStorage.setItem('gdx_xp', String(userXP));
  loadProfileUI();
}

function updateBalanceUI(mins) {
  localMins = mins;
  localStorage.setItem('gdx_mins', String(mins));
  const badge = document.getElementById('balanceBadge');
  badge.textContent = `${mins} Mins`;
  badge.className = mins <= 4 ? 'balance-pill low' : 'balance-pill';
  document.getElementById('sessionText').textContent = `Pro Session Active: ${mins} min(s) left`;
}

// Daily +2 Mins Bonus
function checkDailyBtn() {
  const today = new Date().toDateString();
  if (localStorage.getItem('gdx_daily') === today) {
    const btn = document.getElementById('dailyBtn');
    btn.textContent = '✓ Claimed';
    btn.classList.add('claimed');
  }
}

function claimDailyBonus() {
  const today = new Date().toDateString();
  if (localStorage.getItem('gdx_daily') === today) {
    alert('You already claimed today’s free +2 minutes! Come back tomorrow.');
    return;
  }
  localStorage.setItem('gdx_daily', today);
  updateBalanceUI(localMins + 2);
  addXP(50);
  checkDailyBtn();
  alert('🎁 Daily Bonus Claimed! +2 Pro Minutes & +50 XP added!');
}

function setCategory(cat, btn) {
  currentCategory = cat;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  renderGames();
}

function filterGames() {
  renderGames();
}

function renderGames() {
  const query = document.getElementById('searchInput').value.toLowerCase();
  const grid = document.getElementById('gameGrid');
  grid.innerHTML = '';

  const filtered = GAMES_LIBRARY.filter(g => {
    const matchesSearch = g.title.toLowerCase().includes(query);
    if (currentCategory === 'ALL') return matchesSearch;
    return matchesSearch && g.mode === currentCategory;
  });

  filtered.forEach(game => {
    const card = document.createElement('div');
    card.className = 'game-card';

    let chipClass = '';
    let btnClass = 'free-btn';
    let btnLabel = '▶ Play Free';

    if (game.mode === 'PRO') {
      chipClass = 'pro';
      btnClass = 'pro-btn';
      btnLabel = '▶ Play (Trial)';
    } else if (game.mode === 'INSTANT') {
      chipClass = 'instant';
      btnClass = 'instant-btn';
      btnLabel = '⚡ Play Now';
    }

    card.innerHTML = `
      <div class="cover-wrap" style="background: ${game.bg};">
        <span>${game.icon}</span>
        <span class="provider-chip ${chipClass}">${game.provider}</span>
      </div>
      <div class="card-info">
        <div class="game-title">${game.title}</div>
        <button class="play-btn ${btnClass}">${btnLabel}</button>
      </div>
    `;
    card.querySelector('button').onclick = () => handlePlay(game);
    grid.appendChild(card);
  });
}

function launchFeatured() {
  handlePlay(GAMES_LIBRARY[0]);
}

function handlePlay(game) {
  addXP(25);

  // 1. INSTANT PLAY INSIDE THE APP
  if (game.mode === 'INSTANT') {
    document.getElementById('nowPlayingTitle').textContent = game.title;
    document.getElementById('gameFrame').src = game.embedUrl;
    document.getElementById('playerOverlay').classList.remove('hidden');
    return;
  }

  // 2. PRO SERVER LIMIT CHECK
  if (game.mode === 'PRO') {
    if (localMins <= 0) {
      openModal('Trial Limit Reached!');
      return;
    }
    const ok = confirm(`Pro Server Warning: ${localMins} min(s) left before session lock.\n\nTap OK to connect to ${game.title}!`);
    if (!ok) return;
    startSessionTimer();
  }

  // 3. CHIKII-STYLE CONNECTING TOAST & DIRECT DEEP LINK LAUNCH
  const bar = document.getElementById('sessionBar');
  const txt = document.getElementById('sessionText');
  bar.classList.remove('hidden');
  txt.textContent = `⚡ Connecting to ${game.provider} for ${game.title}...`;

  setTimeout(() => {
    window.open(game.launchUrl, '_blank');
    if (game.mode !== 'PRO') bar.classList.add('hidden');
  }, 1000);
}

function closeGamePlayer() {
  document.getElementById('gameFrame').src = '';
  document.getElementById('playerOverlay').classList.add('hidden');
}

function openCurrentExternal() {
  const url = document.getElementById('gameFrame').src;
  if (url) window.open(url, '_blank');
}

function startSessionTimer() {
  document.getElementById('sessionBar').classList.remove('hidden');
  if (activeTimer) clearInterval(activeTimer);

  activeTimer = setInterval(() => {
    const nextMins = Math.max(0, localMins - 1);
    updateBalanceUI(nextMins);

    if (nextMins === 1) {
      alert('Warning: Only 1 minute left before your Pro session locks!');
    }
    if (nextMins <= 0) {
      clearInterval(activeTimer);
      document.getElementById('sessionBar').classList.add('hidden');
      openModal('4-Minute Trial Ended!');
    }
  }, 60000);
}

// Profile Modal Controls
function openProfileModal() {
  document.getElementById('profileModal').classList.add('open');
}

function closeProfileModal() {
  document.getElementById('profileModal').classList.remove('open');
}
function selectAvatar(emoji) {
  selectedAvatar = emoji;
}

function saveProfile() {
  const name = document.getElementById('gamerTagInput').value.trim() || 'Player_X';
  localStorage.setItem('gdx_name', name);
  localStorage.setItem('gdx_avatar', selectedAvatar);
  loadProfileUI();
  closeProfileModal();
}

// Payment Modal Controls
function openModal(title) {
  if (title) document.getElementById('modalTitle').textContent = title;
  document.getElementById('payModal').classList.add('open');
}

function closeModal() {
  document.getElementById('payModal').classList.remove('open');
}

function comingSoonPack(packName) {
  alert(`${packName} pack selected! Payments via MTN MoMo, Airtel Money & USD will go live right here.`);
}

initApp();
