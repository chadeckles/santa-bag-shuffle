import { questions } from "./questions.js?v=adult-deck";
import { makeDeck, parsePlayers } from "./game.js";

const $ = id => document.getElementById(id);
let players = [];
let deck;
let currentPlayer;
let countdownInterval;
let roundState = "setup";
let totalBoxes = 0;

function show(id, visible) {
  $(id).hidden = !visible;
}

function setError(message = "") {
  $("play-error").textContent = message;
}

function updatePlayers() {
  const won = players.reduce((total, player) => total + player.boxes, 0);
  $("player-count").textContent = `${players.filter(player => player.boxes === 2).length} / ${players.length} MAXED`;
  $("progress-text").textContent = `${won} / ${totalBoxes}`;
  $("progress-bar").style.width = `${won / totalBoxes * 100}%`;
  $("empty-players").hidden = players.length > 0;
  $("player-list").replaceChildren(...players.map(player => {
    const item = document.createElement("li");
    const name = document.createElement("strong");
    const status = document.createElement("span");
    name.textContent = player.name;
    status.textContent = `${player.boxes === 2 ? "●" : "○"} ${player.boxes} / 2 BOXES`;
    item.classList.toggle("won", player.boxes === 2);
    item.append(name, status);
    return item;
  }));
}

function populatePlayers() {
  $("current-player").replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Select a player";
  $("current-player").append(placeholder);
  players.forEach((player, index) => {
    if (player.boxes < 2) {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = player.name;
      $("current-player").append(option);
    }
  });
}

function beginCountdown() {
  clearInterval(countdownInterval);
  const deadline = Date.now() + 15000;
  const update = () => {
    const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    $("timer").textContent = seconds ? `${seconds} SEC` : "TIME'S UP!";
    if (!seconds) clearInterval(countdownInterval);
  };
  update();
  countdownInterval = setInterval(update, 250);
}

function drawQuestion() {
  const question = deck.draw();
  $("question-type").textContent = question.type.toUpperCase();
  $("timer").classList.toggle("pick-three-timer", question.type === "Pick Three");
  $("question-text").textContent = question.question;
  $("question-options").replaceChildren(...(question.options || []).map(option => {
    const item = document.createElement("li");
    item.textContent = option;
    return item;
  }));
  $("question-tip").textContent = question.type === "Pick Three"
    ? "Name three different, reasonable answers. Examples are guidance, not the only valid answers."
    : "Give your answer before revealing the answer key.";
  $("answer-text").textContent = question.answer;
  show("answer", false);
  show("reveal-answer", true);
  $("skip-question").hidden = currentPlayer.swapped;
  beginCountdown();
}

function readyNextRound(won) {
  clearInterval(countdownInterval);
  if (won) currentPlayer.boxes++;
  updatePlayers();
  show("question-card", false);
  if (players.reduce((total, player) => total + player.boxes, 0) === totalBoxes) {
    roundState = "finished";
    $("phase-label").textContent = "ALL DONE";
    $("finish-description").textContent = `${currentPlayer.name}, choose the last prize box and keep it closed. Then everyone can open their boxes, collect the matching numbered gifts, and unwrap together!`;
    show("round-area", false);
    show("finish", true);
    return;
  }
  roundState = "ready";
  $("phase-label").textContent = "READY TO PLAY";
  $("round-badge").textContent = won ? "BOX EARNED!" : "KEEP PLAYING";
  $("round-title").textContent = won ? `${currentPlayer.name}, choose a box!` : "There's always the next round.";
  $("round-description").textContent = won
    ? `Draw a prize box and keep it closed. ${currentPlayer.boxes === 2 ? "You have two boxes, so leave the passing circle." : "Stay in the circle; you can win one more."} Resume your music and pass the bag.`
    : "Leave the prize boxes in the bag. Stay in the circle, resume your music, and try again later.";
  show("music-stopped", true);
  setError();
}

$("start-game").addEventListener("click", () => {
  const names = parsePlayers($("players").value);
  if (!names.length) {
    $("setup-error").textContent = "Add at least one player to start.";
    return;
  }
  if (new Set(names.map(name => name.toLocaleLowerCase())).size !== names.length) {
    $("setup-error").textContent = "Please use a different name for each player.";
    return;
  }
  const boxes = Number($("box-count").value);
  if (!Number.isSafeInteger(boxes) || boxes < 1 || boxes > names.length * 2) {
    $("setup-error").textContent = `Enter a whole number of prize boxes from 1 to ${names.length * 2}.`;
    return;
  }
  $("setup-error").textContent = "";
  players = names.map(name => ({ name, boxes: 0, swapped: false }));
  totalBoxes = boxes;
  deck = makeDeck(questions);
  updatePlayers();
  roundState = "ready";
  $("phase-label").textContent = "READY TO PLAY";
  show("setup", false);
  show("play", true);
});

$("music-stopped").addEventListener("click", () => {
  if (roundState !== "ready") return;
  roundState = "selecting";
  $("phase-label").textContent = "MUSIC STOPPED";
  $("round-badge").textContent = "THE MUSIC STOPPED!";
  $("round-title").textContent = "Who's holding the bag?";
  $("round-description").textContent = "Select the player holding the bag, then draw a challenge card. Leave the prize boxes in the bag for now.";
  show("music-stopped", false);
  show("choose-player", true);
  populatePlayers();
  setError();
});

$("draw-question").addEventListener("click", () => {
  if (roundState !== "selecting") return;
  if ($("current-player").value === "") {
    setError("Select the player holding the bag before drawing.");
    return;
  }
  setError();
  currentPlayer = players[Number($("current-player").value)];
  roundState = "question";
  $("phase-label").textContent = "QUESTION TIME";
  $("round-badge").textContent = `${currentPlayer.name.toUpperCase()}'S TURN`;
  $("round-title").textContent = "Here's your challenge.";
  $("round-description").textContent = "Your virtual card is drawn! Give your answer, then reveal the answer key.";
  show("choose-player", false);
  show("question-card", true);
  drawQuestion();
});

$("reveal-answer").addEventListener("click", () => {
  clearInterval(countdownInterval);
  show("answer", true);
  show("reveal-answer", false);
  show("skip-question", false);
});
$("skip-question").addEventListener("click", () => {
  if (roundState !== "question" || currentPlayer.swapped) return;
  currentPlayer.swapped = true;
  drawQuestion();
});
$("correct").addEventListener("click", () => {
  if (roundState === "question") readyNextRound(true);
});
$("incorrect").addEventListener("click", () => {
  if (roundState === "question") readyNextRound(false);
});
$("reset-game").addEventListener("click", () => {
  if (!confirm("Start a new game? Current player progress will be lost.")) return;
  clearInterval(countdownInterval);
  players = [];
  currentPlayer = undefined;
  roundState = "setup";
  $("player-list").replaceChildren();
  $("player-count").textContent = "0 / 0";
  show("empty-players", true);
  show("play", false);
  show("setup", true);
  show("round-area", true);
  show("finish", false);
  show("question-card", false);
  show("choose-player", false);
  show("music-stopped", true);
  $("phase-label").textContent = "GET READY";
  $("round-badge").textContent = "READY WHEN YOU ARE";
  $("round-title").textContent = "Let's get this bag moving.";
  $("round-description").textContent = "Play your music separately and pass the bag. When it stops, tap the button below.";
  setError();
});
