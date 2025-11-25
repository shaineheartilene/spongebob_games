var leaderboardTable = document.querySelector("#leaderboardTable tbody");
var leaderboardContainer = document.querySelector(".leaderboard-container");

var leaderboard = JSON.parse(localStorage.getItem("leaderboard") || "[]");
var playerName = localStorage.getItem("playerName") || "Player";
var lastScore = localStorage.getItem("last_match_score");

// safety filter
leaderboard = leaderboard.filter(entry => entry && typeof entry.score === "number");

// sort highest → lowest
leaderboard.sort((a, b) => b.score - a.score);

// hanapin current player (try name + last score, fallback to name lang)
var playerIndex = -1;
if (lastScore !== null) {
  playerIndex = leaderboard.findIndex(
    entry => entry.name === playerName && entry.score == lastScore
  );
} else {
  playerIndex = leaderboard.findIndex(entry => entry.name === playerName);
}

var playerRank = playerIndex + 1;

// confetti kung nasa top 5 at nakita yung entry
if (playerIndex !== -1 && playerRank <= 5) {
  triggerConfetti();
}

// display top 10
var topTen = leaderboard.slice(0, 10);
leaderboardTable.innerHTML = "";

topTen.forEach((entry, i) => {
  var row = document.createElement("tr");

  // highlight row kung ito yung latest game ni player
  if (
    entry.name === playerName &&
    (lastScore === null || entry.score == lastScore)
  ) {
    row.style.backgroundColor = "#f3e99dff";
    row.style.color = "#000";
    row.style.fontWeight = "bold";
  }

  row.innerHTML = `<td>#${i + 1}</td><td>${entry.name}</td><td>${entry.score}</td>`;
  leaderboardTable.appendChild(row);
});

// rank message
const rankMessage = document.getElementById("playerRankMessage");
if (leaderboard.length === 0) {
  rankMessage.style.display = "block";
  rankMessage.textContent = "No scores yet. Play a game to claim the top spot!";
} else if (playerIndex !== -1 && playerRank > 10) {
  rankMessage.style.display = "block";
  rankMessage.textContent = `You ranked #${playerRank} with a score of ${leaderboard[playerIndex].score}. Keep playing to reach the top 10!`;
} else if (playerIndex === -1) {
  rankMessage.style.display = "block";
  rankMessage.textContent = `You're not on the leaderboard yet. Score higher to earn your spot!`;
}

function triggerConfetti() {
  var canvas = document.createElement("canvas");
  canvas.id = "confettiCanvas";
  canvas.style.position = "fixed";
  canvas.style.top = "0";
  canvas.style.left = "0";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.zIndex = "9999";
  canvas.style.pointerEvents = "none";
  document.body.appendChild(canvas);

  if (typeof confetti === "function") {
    confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
  }
}
