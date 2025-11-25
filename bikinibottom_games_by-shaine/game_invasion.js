const container = document.getElementById("container");
const gameArea  = document.getElementById("gameArea");
const messageLayer = document.getElementById("messageLayer");

const roundLabel = document.getElementById("roundLabel");
const scoreLabel = document.getElementById("scoreLabel");
const livesLabel = document.getElementById("livesLabel");

// boss bar
const bossBarWrap = document.getElementById("bossBarWrap");
const bossBarFill = document.getElementById("bossBarFill");

// audio
const bgmusic        = document.getElementById("bgmusic");
const sfxShoot       = document.getElementById("sfxShoot");
const sfxCatch       = document.getElementById("sfxCatch");
const sfxHit         = document.getElementById("sfxHit");
const sfxShield      = document.getElementById("sfxShield");
const sfxShieldBreak = document.getElementById("sfxShieldBreak");
const sfxCombo       = document.getElementById("sfxCombo");
const sfxBossHit     = document.getElementById("sfxBossHit");
const sfxBossPhase   = document.getElementById("sfxBossPhase");
const sfxWin         = document.getElementById("sfxWin");
const sfxLose        = document.getElementById("sfxLose");

// game state
let player = null;
let jellyfishList = [];
let bullets = [];
let enemyBullets = [];
let capturedBubbles = [];

let roundNumber = 1;
let score = 0;
let lives = 3;
let comboCount = 0;
let comboTimer = null;
let perRoundLivesLost = 0;

let isPaused = false;
let gameOver = false;

let lastTimestamp = 0;

// boss
let boss = null;
let inBossFight = false;

// constants player and jellyfish
const PLAYER_SPEED = 7;
const BULLET_SPEED = 10;
const ENEMY_BULLET_SPEED = 5;

const CAPTURED_FALL_SPEED = 2;
const JELLY_BASE_SPEED = 1.0;
const JELLY_EXTRA_SPEED = 0.5;

const MAX_LIVES = 3;

// to adjust for UI height
const BOTTOM_UI_OFFSET = (window.innerWidth <= 1024 ? 140 : 0);

function getPlayAreaHeight() {
  const rect = gameArea.getBoundingClientRect();
  return rect.height - BOTTOM_UI_OFFSET;
}

// jelly filters & points
const JELLY_MOODS = [
  {
    name: "pink",
    filter: "",
    basePoints: 5,
    speedFactor: 1.0
  },
  {
    name: "blue",
    filter: "hue-rotate(180deg)",
    basePoints: 10,
    speedFactor: 0.9
  },
  {
    name: "purple",
    filter: "hue-rotate(280deg)",
    basePoints: 15,
    speedFactor: 1.3
  }
];

// game initialize
function initGame() {
  createPlayer();
  setupKeyboardControls();
  setupTouchControls();
  setupMouseControls();
  startRound(1);
  lastTimestamp = performance.now();
  requestAnimationFrame(loop);
}

// spongebob player
function createPlayer() {
  const el = document.createElement("div");
  el.className = "player";
  gameArea.appendChild(el);

  const areaRect = gameArea.getBoundingClientRect();

  const baseBottomOffset = (window.innerWidth <= 1014) ? 290 : 150;

  player = {
    el,
    x: areaRect.width / 2 - 70,
    y: areaRect.height - baseBottomOffset,
    width: 140,
    height: 140,
    speed: PLAYER_SPEED,
    movingLeft: false,
    movingRight: false,
    hasShield: false,
    shieldHits: 0
  };

  updatePlayerPosition();
  updateHUD();
}

function updatePlayerPosition() {
  if (!player) return;
  player.el.style.left = player.x + "px";
  player.el.style.top  = player.y + "px";
}

// round setup & progression
function startRound(n) {
  roundNumber = n;
  inBossFight = false;
  boss = null;
  perRoundLivesLost = 0;
  clearEntities();

  if (roundNumber <= 3) {
    spawnJellyWave(roundNumber);
  } else {
    startBossFight();
  }

  updateHUD();
  showFloatingText(
    `Round ${roundNumber}!`,
    container.clientWidth / 2 - 40,
    container.clientHeight / 2 - 40
  );
}

function clearEntities() {
  jellyfishList.forEach(j => j.el.remove());
  bullets.forEach(b => b.el.remove());
  enemyBullets.forEach(b => b.el.remove());
  capturedBubbles.forEach(b => b.el.remove());

  jellyfishList = [];
  bullets = [];
  enemyBullets = [];
  capturedBubbles = [];
}

function spawnJellyWave(round) {
  const areaRect = gameArea.getBoundingClientRect();

  let count;
  if (round === 1) count = 10;
  else if (round === 2) count = 14;
  else count = 18;

  for (let i = 0; i < count; i++) {
    const mood = pickRandomMood(round);
    const el = document.createElement("div");
    el.className = "jelly";
    el.style.filter = mood.filter;
    gameArea.appendChild(el);

    const x = 60 + Math.random() * (areaRect.width - 120);
    const y = -40 - Math.random() * 200;

    const jelly = {
      el,
      x,
      y,
      width: 80,
      height: 80,
      vy: JELLY_BASE_SPEED * mood.speedFactor + Math.random() * 0.6,
      vx: Math.random() * 1.8 - 0.9,
      mood,
      state: "normal",
      wigglePhase: Math.random() * Math.PI * 2
    };

    jellyfishList.push(jelly);
    updateJellyPosition(jelly);
  }
}

function pickRandomMood(round) {
  if (round === 1) {
    const r = Math.random();
    if (r < 0.7) return JELLY_MOODS[0];
    if (r < 0.9) return JELLY_MOODS[1];
    return JELLY_MOODS[2];
  } else if (round === 2) {
    const idx = Math.floor(Math.random() * JELLY_MOODS.length);
    return JELLY_MOODS[idx];
  } else {
    const idx = Math.floor(Math.random() * JELLY_MOODS.length);
    return JELLY_MOODS[idx];
  }
}

// boss setup
function startBossFight() {
  inBossFight = true;
  roundLabel.textContent = "Boss: Queen Medusa";
  bossBarWrap.style.display = "block";

  const el = document.createElement("div");
  el.className = "boss";
  gameArea.appendChild(el);

  const areaRect = gameArea.getBoundingClientRect();

  boss = {
    el,
    width: 220,
    height: 180,
    x: areaRect.width / 2 - 110,
    y: 80,
    vx: 2.2,
    vy: 0,
    maxHp: 40,
    hp: 40,
    phase: 1,
    shotCooldown: 0
  };

  updateBossPosition();
  updateBossHPBar();
  showFloatingText("Queen Medusa Approaches!", areaRect.width / 2 - 60, 140);
}

function updateBossHPBar() {
  if (!boss) {
    bossBarWrap.style.display = "none";
    return;
  }
  bossBarWrap.style.display = "block";
  const pct = Math.max(0, boss.hp / boss.maxHp);
  bossBarFill.style.width = pct * 100 + "%";
}

function updateBossPosition() {
  boss.el.style.left = boss.x + "px";
  boss.el.style.top  = boss.y + "px";
}

// main loop
function loop(timestamp) {
  if (gameOver) return;

  const dt = (timestamp - lastTimestamp) / 16.67;
  lastTimestamp = timestamp;

  if (!isPaused) {
    update(dt);
  }

  requestAnimationFrame(loop);
}

function update(dt) {
  updatePlayer(dt);
  updateBullets(dt);
  updateJellyfish(dt);
  updateCapturedBubbles(dt);
  updateEnemyBullets(dt);

  if (inBossFight && boss) {
    updateBoss(dt);
  }

  checkRoundCompletion();
}

// player
function updatePlayer(dt) {
  if (!player) return;

  const areaRect = gameArea.getBoundingClientRect();

  if (player.movingLeft) {
    player.x -= player.speed * dt;
  }
  if (player.movingRight) {
    player.x += player.speed * dt;
  }

  if (player.x < 0) player.x = 0;
  if (player.x + player.width > areaRect.width) {
    player.x = areaRect.width - player.width;
  }

  updatePlayerPosition();
}

// jellyfish
function updateJellyfish(dt) {
  const areaRect = gameArea.getBoundingClientRect();

  for (const jelly of jellyfishList) {
    if (jelly.state !== "normal") continue;

    jelly.wigglePhase += 0.03 * dt;
    jelly.y += jelly.vy * dt;
    jelly.x += jelly.vx * dt + Math.sin(jelly.wigglePhase) * 0.6 * dt;

    if (jelly.x < 10) {
      jelly.x = 10;
      jelly.vx *= -1;
    } else if (jelly.x + jelly.width > areaRect.width - 10) {
      jelly.x = areaRect.width - 10 - jelly.width;
      jelly.vx *= -1;
    }

    updateJellyPosition(jelly);

    if (checkCollisionPlayerRect(jelly.x, jelly.y, jelly.width, jelly.height)) {
      handlePlayerHit();
      jelly.state = "done";
      jelly.el.style.display = "none";
      continue;
    }

    if (jelly.y > areaRect.height + 40) {
      jelly.state = "done";
      jelly.el.style.display = "none";
      resetCombo();
    }

    if (!inBossFight && roundNumber >= 2) {
      if (Math.random() < 0.002 * dt) {
        spawnEnemyBullet(jelly.x + jelly.width / 2, jelly.y + jelly.height);
      }
    }
  }
}

function updateJellyPosition(j) {
  j.el.style.left = j.x + "px";
  j.el.style.top  = j.y + "px";
}

// bullets (player)
function spawnBullet() {
  if (!player || gameOver || isPaused) return;

  const el = document.createElement("div");
  el.className = "bubble-net";
  gameArea.appendChild(el);

  const x = player.x + player.width / 2 - 13;
  const y = player.y - 26;

  const bullet = {
    el,
    x,
    y,
    width: 26,
    height: 26,
    vy: -BULLET_SPEED
  };

  bullets.push(bullet);
  updateBulletPosition(bullet);

  if (sfxShoot) sfxShoot.play().catch(() => {});
}

function updateBullets(dt) {
  const areaRect = gameArea.getBoundingClientRect();

  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.y += b.vy * dt;
    updateBulletPosition(b);

    if (b.y + b.height < -50) {
      b.el.remove();
      bullets.splice(i, 1);
      continue;
    }

    let hit = false;
    for (const jelly of jellyfishList) {
      if (jelly.state !== "normal") continue;
      if (
        rectsOverlap(
          b.x,
          b.y,
          b.width,
          b.height,
          jelly.x,
          jelly.y,
          jelly.width,
          jelly.height
        )
      ) {
        hit = true;
        convertJellyToCaptured(jelly);
        break;
      }
    }

    if (!hit && boss && inBossFight) {
      if (
        rectsOverlap(
          b.x,
          b.y,
          b.width,
          b.height,
          boss.x,
          boss.y,
          boss.width,
          boss.height
        )
      ) {
        hit = true;
        damageBoss();
      }
    }

    if (hit) {
      b.el.remove();
      bullets.splice(i, 1);
    }
  }
}

function updateBulletPosition(b) {
  b.el.style.left = b.x + "px";
  b.el.style.top  = b.y + "px";
}

// captured bubbles
function convertJellyToCaptured(jelly) {
  if (jelly.state !== "normal") return;

  jelly.state = "captured";
  jelly.el.style.display = "none";

  const bubbleEl = document.createElement("div");
  bubbleEl.className = "captured-bubble";

  const innerJelly = jelly.el.cloneNode(true);
  innerJelly.style.display = "block";
  innerJelly.style.position = "static";
  bubbleEl.appendChild(innerJelly);

  gameArea.appendChild(bubbleEl);

  const bubble = {
    el: bubbleEl,
    jelly,
    x: jelly.x + jelly.width / 2 - 40,
    y: jelly.y,
    width: 80,
    height: 80,
    vy: CAPTURED_FALL_SPEED
  };

  capturedBubbles.push(bubble);
  updateCapturedBubblePosition(bubble);
}

function updateCapturedBubbles(dt) {
  const areaRect = gameArea.getBoundingClientRect();

  for (let i = capturedBubbles.length - 1; i >= 0; i--) {
    const bubble = capturedBubbles[i];
    bubble.y += bubble.vy * dt;
    updateCapturedBubblePosition(bubble);

    if (checkCollisionPlayerRect(bubble.x, bubble.y, bubble.width, bubble.height)) {
      handleCatch(bubble.jelly);
      bubble.el.remove();
      capturedBubbles.splice(i, 1);
      continue;
    }

    if (bubble.y + bubble.height > areaRect.height + 20) {
      bubble.jelly.state = "done";
      bubble.el.remove();
      capturedBubbles.splice(i, 1);
      resetCombo();
    }
  }
}

function updateCapturedBubblePosition(b) {
  b.el.style.left = b.x + "px";
  b.el.style.top  = b.y + "px";
}

// enemy bullets
function spawnEnemyBullet(x, y) {
  const el = document.createElement("div");
  el.className = "enemy-bullet";
  gameArea.appendChild(el);

  const bullet = {
    el,
    x: x - 4,
    y,
    width: 8,
    height: 24,
    vy: ENEMY_BULLET_SPEED
  };

  enemyBullets.push(bullet);
  updateEnemyBulletPosition(bullet);
}

function updateEnemyBullets(dt) {
  const areaRect = gameArea.getBoundingClientRect();

  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const b = enemyBullets[i];
    b.y += b.vy * dt;
    updateEnemyBulletPosition(b);

    if (checkCollisionPlayerRect(b.x, b.y, b.width, b.height)) {
      handlePlayerHit();
      b.el.remove();
      enemyBullets.splice(i, 1);
      continue;
    }

    if (b.y > areaRect.height + 40) {
      b.el.remove();
      enemyBullets.splice(i, 1);
    }
  }
}

function updateEnemyBulletPosition(b) {
  b.el.style.left = b.x + "px";
  b.el.style.top  = b.y + "px";
}

// boss logic
function updateBoss(dt) {
  const areaRect = gameArea.getBoundingClientRect();

  boss.x += boss.vx * dt;
  if (boss.x < 20) {
    boss.x = 20;
    boss.vx *= -1;
  } else if (boss.x + boss.width > areaRect.width - 20) {
    boss.x = areaRect.width - 20 - boss.width;
    boss.vx *= -1;
  }

  boss.y = 70 + Math.sin(lastTimestamp / 500) * 10;

  updateBossPosition();

  boss.shotCooldown -= dt;
  if (boss.shotCooldown <= 0) {
    bossShoot();
    boss.shotCooldown = boss.phase === 1 ? 110 : boss.phase === 2 ? 80 : 60;
  }
}

function bossShoot() {
  const centerX = boss.x + boss.width / 2;
  const startY = boss.y + boss.height;

  if (boss.phase === 1) {
    spawnEnemyBullet(centerX, startY);
  } else if (boss.phase === 2) {
    spawnEnemyBullet(centerX - 25, startY);
    spawnEnemyBullet(centerX + 25, startY);
  } else {
    spawnEnemyBullet(centerX, startY);
    spawnEnemyBullet(centerX - 25, startY);
    spawnEnemyBullet(centerX + 25, startY);
  }
}

function damageBoss() {
  if (!boss) return;
  boss.hp -= 1;
  if (sfxBossHit) sfxBossHit.play().catch(() => {});
  updateBossHPBar();

  if (boss.hp <= boss.maxHp * 0.66 && boss.phase === 1) {
    boss.phase = 2;
    showFloatingText("Medusa is getting angry!", boss.x, boss.y - 20);
  } else if (boss.hp <= boss.maxHp * 0.33 && boss.phase === 2) {
    boss.phase = 3;
    boss.vx *= 1.3;
    showFloatingText("Queen Medusa is enraged!", boss.x, boss.y - 20);
  }

  if (boss.hp <= 0) {
    defeatBoss();
  }
}

function defeatBoss() {
  showFloatingText("You caught the Queen!", boss.x, boss.y);
  boss.el.remove();
  boss = null;
  bossBarWrap.style.display = "none";
  inBossFight = false;
  score += 250;
  if (sfxWin) sfxWin.play().catch(() => {});
  updateHUD();
  endGame(true);
}

// scoring & combo
function handleCatch(jelly) {
  if (!jelly || jelly.state === "done") return;
  jelly.state = "done";

  const base = jelly.mood.basePoints;
  comboCount += 1;

  const comboFactor = getComboFactor(comboCount);
  const points = Math.round(base * comboFactor);
  score += points;

  showFloatingText(`+${points}!`, player.x, player.y - 20);

  if (comboCount >= 3 && sfxCombo) {
    sfxCombo.play().catch(() => {});
  }

  if (comboTimer) clearTimeout(comboTimer);
  comboTimer = setTimeout(resetCombo, 2000);

  if (Math.random() < 0.06) {
    grantShield();
    showFloatingText("Bubble Shield!", player.x - 10, player.y - 40);
  }

  updateHUD();
}

function getComboFactor(n) {
  if (n <= 1) return 1.0;
  if (n === 2) return 1.2;
  if (n === 3) return 1.5;
  if (n >= 4) return 2.0;
}

function resetCombo() {
  comboCount = 0;
}

function handlePlayerHit() {
  if (gameOver) return;

  if (player.hasShield && player.shieldHits > 0) {
    player.shieldHits -= 1;
    showFloatingText("Sting blocked!", player.x, player.y - 18);
    if (player.shieldHits <= 0) {
      player.hasShield = false;
      player.el.classList.remove("has-shield");
      if (sfxShieldBreak) sfxShieldBreak.play().catch(() => {});
    }
    updateHUD();
    return;
  }

  lives -= 1;
  perRoundLivesLost += 1;
  if (sfxHit) sfxHit.play().catch(() => {});
  showFloatingText("Stang!", player.x, player.y - 18);

  updateHUD();

  if (lives <= 0) {
    endGame(false);
  }
}

function grantShield() {
  player.hasShield = true;
  player.shieldHits = 3;
  player.el.classList.add("has-shield");
  if (sfxShield) sfxShield.play().catch(() => {});
  updateHUD();
}

// round completion
function checkRoundCompletion() {
  if (inBossFight) return;
  if (roundNumber <= 3) {
    const active = jellyfishList.some(
      j => j.state === "normal" || j.state === "captured"
    );
    if (!active && !inBossFight) {
      if (perRoundLivesLost === 0) {
        showFloatingText(
          "Perfect round!",
          player.x - 40,
          player.y - 40
        );
      } else {
        showFloatingText("Round clear!", player.x - 10, player.y - 40);
      }
      updateHUD();

      if (roundNumber < 3) {
        startRound(roundNumber + 1);
      } else {
        startRound(4);
      }
    }
  }
}

// hud updates
function updateHUD() {
  roundLabel.textContent = inBossFight ? "Boss: Queen Medusa" : `Round ${roundNumber}`;
  scoreLabel.textContent = `Score: ${score}`;

  let hearts = "";
  for (let i = 0; i < lives; i++) {
    hearts += "❤️";
  }
  livesLabel.textContent = `Lives: ${hearts}`;
}

// end game
function endGame(won) {
  if (gameOver) return;
  gameOver = true;
  isPaused = true;

  const playerName = localStorage.getItem("playerName") || "Player";

  if (won) {
    if (sfxWin) sfxWin.play().catch(() => {});
    alert("You caught the Queen! Jellyfishing champion of Bikini Bottom!");
  } else {
    if (sfxLose) sfxLose.play().catch(() => {});
    alert("Game over! The jellyfish got the best of you. Try again!");
  }

  // save to jellyfish invasion leaderboard
  let invasionBoard = JSON.parse(localStorage.getItem("leaderboard_invasion") || "[]");

  if (score > 0) {
    //record every game result
    invasionBoard.push({
      name: playerName,
      score: score
    });

    //sort top → bottom
    invasionBoard.sort((a, b) => b.score - a.score);

    //only the best 20
    invasionBoard = invasionBoard.slice(0, 20);

    localStorage.setItem("leaderboard_invasion", JSON.stringify(invasionBoard));
  }
  // go to jellyfish invasion leaderboard
  window.location.href = "leaderboard_invasion.html";
}

// collision helpers
function rectsOverlap(x1, y1, w1, h1, x2, y2, w2, h2) {
  return !(
    x1 + w1 < x2 ||
    x1 > x2 + w2 ||
    y1 + h1 < y2 ||
    y1 > y2 + h2
  );
}

function checkCollisionPlayerRect(x, y, w, h) {
  if (!player) return false;
  return rectsOverlap(x, y, w, h, player.x, player.y, player.width, player.height);
}

// floating text
function showFloatingText(text, x, y) {
  const el = document.createElement("div");
  el.className = "floating-text";
  el.textContent = text;
  el.style.left = x + "px";
  el.style.top = y + "px";
  messageLayer.appendChild(el);

  setTimeout(() => {
    el.remove();
    // ensure boss stays within bounds if it exists
    if (boss) {
      const areaRectFix = gameArea.getBoundingClientRect();
      boss.x = Math.min(boss.x, areaRectFix.width - boss.width - 20);
      boss.x = Math.max(boss.x, 20);
      updateBossPosition();
    }
  }, 900);
}

// controls on keyboard
function setupKeyboardControls() {
  document.addEventListener("keydown", e => {
    if (gameOver) return;
    const key = e.key;

    if (key === "ArrowLeft" || key === "a" || key === "A") {
      player.movingLeft = true;
    } else if (key === "ArrowRight" || key === "d" || key === "D") {
      player.movingRight = true;
    } else if (key === "Enter") {
      spawnBullet();
    } else if (key === " ") {
      e.preventDefault();
      isPaused = !isPaused;
    } else if (key === "Escape") {
      window.location.href = "index.html";
    }
  });

  document.addEventListener("keyup", e => {
    const key = e.key;
    if (key === "ArrowLeft" || key === "a" || key === "A") {
      player.movingLeft = false;
    } else if (key === "ArrowRight" || key === "d" || key === "D") {
      player.movingRight = false;
    }
  });
}

// mobile with joystick
function setupTouchControls() {
  const joystickArea = document.getElementById("joystickArea");
  const joystick = document.getElementById("joystick");
  const btnFire = document.getElementById("btnFire");

  let active = false;
  let startX = 0;

  joystickArea.addEventListener("touchstart", (e) => {
    e.preventDefault();
    active = true;
    startX = e.touches[0].clientX;
  }, { passive: false });

  joystickArea.addEventListener("touchmove", (e) => {
    if (!active) return;
    e.preventDefault();

    const currentX = e.touches[0].clientX;
    const delta = currentX - startX;

    // Move joystick knob
    const limited = Math.max(-40, Math.min(40, delta));
    joystick.style.transform = `translate(${limited}px, -50%)`;

    // Move player
    if (limited < -10) {
      player.movingLeft = true;
      player.movingRight = false;
    } else if (limited > 10) {
      player.movingRight = true;
      player.movingLeft = false;
    } else {
      player.movingLeft = false;
      player.movingRight = false;
    }
  }, { passive: false });

  joystickArea.addEventListener("touchend", () => {
    active = false;
    joystick.style.transform = "translate(-50%, -50%)";
    player.movingLeft = false;
    player.movingRight = false;
  });

  // Fire button
  btnFire.addEventListener("touchstart", (e) => {
    e.preventDefault();
    spawnBullet();
  }, { passive: false });
}

// mouse controls (desktop)
function setupMouseControls() {
  if (!gameArea) return;

  let isMouseDown = false;

  function movePlayerToMouse(e) {
    if (!player || gameOver) return;
    const rect = gameArea.getBoundingClientRect();
    const x = e.clientX - rect.left;
    let newX = x - player.width / 2;

    if (newX < 0) newX = 0;
    if (newX + player.width > rect.width) {
      newX = rect.width - player.width;
    }

    player.x = newX;
    updatePlayerPosition();
  }

  gameArea.addEventListener("mousedown", e => {
    isMouseDown = true;
    movePlayerToMouse(e);
  });

  gameArea.addEventListener("mouseup", () => {
    isMouseDown = false;
  });

  gameArea.addEventListener("mouseleave", () => {
    isMouseDown = false;
  });

  gameArea.addEventListener("mousemove", e => {
    if (isMouseDown) {
      movePlayerToMouse(e);
    }
  });

  gameArea.addEventListener("click", () => {
    spawnBullet();
  });
}

// start the game when dom is ready
window.addEventListener("load", () => {
  initGame();
});
