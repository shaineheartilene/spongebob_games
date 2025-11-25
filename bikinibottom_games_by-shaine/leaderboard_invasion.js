var leaderboardTable = document.querySelector("#leaderboardTable tbody");
var leaderboardContainer = document.querySelector(".leaderboard-container");

var leaderboard = JSON.parse(localStorage.getItem("leaderboard_invasion") || "[]");
var playerName = localStorage.getItem("playerName") || "Player";

// sort highest → lowest
leaderboard.sort((a, b) => b.score - a.score);

// find first entry that matches current player name
var playerIndex = leaderboard.findIndex(entry => entry.name === playerName);
var playerRank = playerIndex === -1 ? 0 : playerIndex + 1;

// confetti for top 5 (only if player is on the board)
if (playerRank > 0 && playerRank <= 5) {
  triggerConfetti();
}

// display top 10
var topTen = leaderboard.slice(0, 10);
leaderboardTable.innerHTML = "";

topTen.forEach((entry, i) => {
  var row = document.createElement("tr");

  // highlight the player's row if they are within top 10
  if (playerIndex === i) {
    row.style.backgroundColor = "#f3e99dff";
    row.style.color = "#000";
    row.style.fontWeight = "bold";
  }

  row.innerHTML = `<td>#${i + 1}</td><td>${entry.name}</td><td>${entry.score}</td>`;
  leaderboardTable.appendChild(row);
});

// rank message
const rankMessage = document.getElementById("playerRankMessage");

if (playerRank > 10) {
  rankMessage.style.display = "block";
  rankMessage.textContent = `You ranked #${playerRank} with a score of ${leaderboard[playerIndex].score}. Keep playing to reach the top 10!`;
} else if (playerRank === 0 && leaderboard.length > 0) {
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
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 }
    });
  }
}
