var lives = 3;
var score = 0;
var timeLeft;
var flippedCards = [];
var matchedPairs = 0;
var timer;
var playerName = localStorage.getItem("playerName") || "Player";
var startTime = Date.now();

var cardGrid = document.getElementById("cardGrid");
var scoreDisplay = document.getElementById("score");
var timerDisplay = document.getElementById("timer");
var livesDisplay = document.getElementById("lives");
var messageArea = document.getElementById("messageArea");
var playerGreeting = document.getElementById("playerGreeting");
playerGreeting.innerHTML = "Ahoy, " + playerName + "!";

var levelCompleteModal = document.getElementById("levelCompleteModal");
var levelCompleteText = document.getElementById("levelCompleteText");
var confettiCanvas = document.getElementById("confettiCanvas");
var victorySound = new Audio("sounds/victory.mp3");
victorySound.volume = 0.9;

var countdownAudio = new Audio("sounds/spongeyybob.mp3");
countdownAudio.volume = 0.8;
countdownAudio.loop = false;

var cardTypes = [
  "spongebob", "patrick", "sandy", "mr.krabs", "gary",
  "flying-dutchman", "plankton", "bubble-buddy",
  "krabby-patty", "squidward", "jelly-fish", "christmas-bb"
];

var currentLevel = 0;
var levelConfigs = [
  { label: "Basic", size: 4, columns: 2, time: 30 },
  { label: "Easy", size: 6, columns: 3, time: 60 },
  { label: "Medium", size: 12, columns: 4, time: 90 },
  { label: "Hard", size: 16, columns: 4, time: 120 },
  { label: "Challenging", size: 20, columns: 5, time: 150 }
];


function getCurrentLevelConfig() {
  return levelConfigs[currentLevel] || levelConfigs[levelConfigs.length - 1];
}

function startCountdown() {
  var modal = document.getElementById("countdownModal");
  var countdownText = document.getElementById("countdownText");
  var countdown = ["3", "2", "1", "Go!"];
  var i = 0;

  modal.style.display = "flex";
  countdownText.textContent = countdown[i];
  countdownAudio.currentTime = 0;
  countdownAudio.play();

  var interval = setInterval(function () {
    i++;
    if (i < countdown.length) {
      countdownText.textContent = countdown[i];
    } else {
      clearInterval(interval);
      modal.style.display = "none";
      revealCards();
    }
  }, 1000);
}

function revealCards() {
  generateCards(true);
  levelCompleteModal.style.display = "none";
  setTimeout(function () {
    generateCards(false);
    startGame();
  }, 800);
}

function startGame() {
  var config = getCurrentLevelConfig();
  timeLeft = config.time;

  updateHUD();
  timer = setInterval(function () {
    timeLeft--;
    updateHUD();

    if (timeLeft <= 0 || lives <= 0) {
      clearInterval(timer);
      endGame();
    }
  }, 1000);
}

function generateCards(showAll) {
  cardGrid.innerHTML = "";
  var config = getCurrentLevelConfig();
  var size = config.size;
  var columns = config.columns;
  cardGrid.style.gridTemplateColumns = "repeat(" + columns + ", 100px)";

  var pairs = size / 2;
  var deck = [];

  for (var i = 0; i < pairs; i++) {
    var type = cardTypes[i % cardTypes.length];
    deck.push(type, type);
  }
  
  deck = shuffle(deck);

  deck.forEach(function (type) {
    var card = document.createElement("div");
    card.className = "card";
    card.dataset.type = type;

    if (showAll) {
      card.classList.add("flipped");
      card.innerHTML = '<img src="gifs/' + type + '.gif" alt="' + type + '">';
    } else {
      card.innerHTML = "";
      card.onclick = function () {
        flipCard(card);
      };
    }
    cardGrid.appendChild(card);
  });

  if (!showAll) {
    var shuffleSound = new Audio("sounds/shuffle-cards.mp3");
    shuffleSound.volume = 0.7;
    shuffleSound.play();

    var cards = document.querySelectorAll(".card");
    cards.forEach(function (card, i) {
      setTimeout(function () {
        card.style.transform = "rotateY(180deg)";
        setTimeout(function () {
          card.style.transform = "rotateY(0deg)";
        }, 300);
      }, i * 50);
    });
  }
}

function flipCard(card) {
  if (lives <= 0 || flippedCards.length === 2 || card.classList.contains("flipped")) return;

  var clickSound = new Audio("sounds/flipcard.mp3");
  clickSound.volume = 0.8;
  clickSound.play();

  card.classList.add("flipped");
  card.innerHTML = '<img src="gifs/' + card.dataset.type + '.gif" alt="' + card.dataset.type + '">';
  flippedCards.push(card);

  if (flippedCards.length === 2) {
    setTimeout(checkMatch, 500);
  }
}

function checkMatch() {
  var card1 = flippedCards[0];
  var card2 = flippedCards[1];
  var type1 = card1.dataset.type;
  var type2 = card2.dataset.type;

  let preventLifeLoss = type1 === "gary" || type2 === "gary";
  
  if (type1 === type2) {
    matchedPairs++;

    const chaChing = new Audio("sounds/chaching.mp3");
    chaChing.volume = 0.9;
    chaChing.play();

    switch (type1) {
      case "plankton":
        score += 2;
        break;

      case "spongebob":
      case "patrick":
        lives++;
        score += 5;
        showMessage("Bonus life from " + type1 + "!", 1500);
        break;

      case "mr.krabs":
        score += 50;
        showMessage("Mr. Krabs throws you a treasure chest! +50 points!", 1500);
        break;

      case "sandy":
        if (currentLevel >= 2) {
          lives++;
          showMessage("Sandy shares her acorn stash! +1 life", 1500);
        }
        score += 5;
        break;

      case "bubble-buddy":
        let bonus = Math.random() < 0.5 ? "life" : "points";
        if (bonus === "life") {
          lives++;
          showMessage("Bubble Buddy floats you a bonus! +1 life", 1500);
        } else {
          score += 10;
          showMessage("Bubble Buddy floats you a bonus! +10 points", 1500);
        }
        break;

      case "krabby-patty":
        score += 10;
        break;

      case "flying-dutchman":
        if (Math.random() < 0.5) {
          lives++;
          showMessage("The Dutchman spares you… +1 life", 1500);
        } else {
          lives = Math.max(lives - 1, 0);
          showMessage("The Dutchman curses you… -1 life", 1500);
        }
        score += 2;
        break;

      case "squidward":
        score += 2;
        break;

      case "gary":
        score += 5;
        const GaryMeow = new Audio("sounds/gary_meow.mp3");
        GaryMeow.volume = 0.9;
        GaryMeow.play();
        showMessage("Gary gave you a jellyfish hug! +5 points", 1500);
        break;

      case "jelly-fish":
        score += 3;
        break;

      case "christmas-bb":
        score += 10;
        break;

      default:
        score += 5;
    }
    showMessage("Matched " + type1 + "!", 1500);

  } else {
    if (!preventLifeLoss) {
      lives--;
        const failed = new Audio("sounds/failed.mp3");
        failed.volume = 0.9;
        failed.play();
      showMessage("Mismatch! Lost a life.", 1500);
    } else {
      showMessage("Gary protected you from losing a life!", 1000);
    }

    card1.classList.remove("flipped");
    card2.classList.remove("flipped");
    card1.innerHTML = "";
    card2.innerHTML = "";
  }

  flippedCards = [];
  updateHUD();

  var totalPairs = cardGrid.children.length / 2;

  if (timeLeft <= 0 || lives <= 0) {
    clearInterval(timer);
    endGame();
  }
    if (matchedPairs === totalPairs) {
    clearInterval(timer);

    let levelBonus = (currentLevel + 1) * 10;
    score += levelBonus;

    const isLastLevel = (currentLevel === levelConfigs.length - 1);

    if (isLastLevel) {
      // Challenging cleared – final win
      showLevelCompleteModal(
        "Challenging cleared! +" + levelBonus + " bonus points!",
        true  // isFinal
      );
    } else {
      // Normal level clear – proceed to next level
      showLevelCompleteModal(
        "Level complete! +" + levelBonus + " bonus points!",
        false
      );
      currentLevel++;
    }
  }
}

function updateHUD() {
  scoreDisplay.textContent = "Score: " + score;

  let visibleLives = Math.min(lives, 5);
  livesDisplay.textContent = "Lives: " + "🪼".repeat(visibleLives);

  timerDisplay.textContent = "Time: " + timeLeft + "s";

  var progressBar = document.getElementById("progressBar");
  var levelLabel = document.getElementById("levelLabel");

  if (progressBar && levelLabel) {
    progressBar.max = levelConfigs.length - 1;
    progressBar.value = currentLevel;
    levelLabel.textContent = levelConfigs[currentLevel].label;
  }
}

function endGame(isVictory = false) {
  countdownAudio.pause();
  countdownAudio.currentTime = 0;

  if (isVictory) {
    try {
      victorySound.currentTime = 0;
      victorySound.play();
    } catch (e) {}
    alert("You conquered all levels! Bikini Bottom salutes you, " + playerName + "!");
  } else {
    document.getElementById("failSound").play();
    alert("Game Over! Thanks for playing, " + playerName + "!");
  }

  const endTime = Date.now();
  const durationMs = endTime - startTime;
  const durationSec = Math.floor(durationMs / 1000);

  let leaderboard = JSON.parse(localStorage.getItem("leaderboard") || "[]");

  leaderboard = leaderboard.filter(entry => entry.score > 0);

  const existingIndex = leaderboard.findIndex(entry => entry.name === playerName);

  if (score > 0) {
    if (existingIndex !== -1) {
      if (score > leaderboard[existingIndex].score) {
        leaderboard[existingIndex].score = score;
        leaderboard[existingIndex].time = durationSec;
      }
    } else {
      leaderboard.push({
        name: playerName,
        score: score,
        time: durationSec
      });
    }

    leaderboard.sort((a, b) => b.score - a.score);
    localStorage.setItem("leaderboard", JSON.stringify(leaderboard));
  } else {
    alert("You scored 0 points. Try again to earn a spot on the leaderboard!");
  }

  window.location.href = "leaderboard.html";
}


function showMessage(text, duration = 1500) {
  messageArea.innerHTML = "<div>" + text + "</div>";
  setTimeout(() => {
    messageArea.innerHTML = "";
  }, duration); 
}

function shuffle(arr) {
  return arr.sort(function () {
    return Math.random() - 0.5;
  });
}

function showLevelCompleteModal(message, isFinal = false) {
  levelCompleteText.textContent = message;
  levelCompleteModal.style.display = "flex";
  victorySound.play();
  launchConfetti();

  setTimeout(() => {
    levelCompleteModal.style.display = "none";
    matchedPairs = 0;
    flippedCards = [];

    if (isFinal) {
      endGame(true);
    } else {
      revealCards();
      showMessage("Shuffling cards...");
    }
  }, 1500);
}


function launchConfetti() {
  const canvas = confettiCanvas;
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  let particles = [];

  for (let i = 0; i < 100; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height - canvas.height,
      size: Math.random() * 8 + 4,
      color: `hsl(${Math.random() * 360}, 100%, 50%)`,
      speed: Math.random() * 3 + 2,
      angle: Math.random() * 2 * Math.PI
    });
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, 2 * Math.PI);
      ctx.fill();
    });
  }

  function update() {
    particles.forEach(p => {
      p.y += p.speed;
      p.x += Math.sin(p.angle);
    });
  }

  let duration = 800;
  let start = Date.now();

  function animate() {
    let now = Date.now();
    if (now - start < duration) {
      draw();
      update();
      requestAnimationFrame(animate);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  animate();
}

startCountdown();