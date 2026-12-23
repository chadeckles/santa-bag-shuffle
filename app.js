import { questions } from "./questions.js";
import { makeDeck, parsePlayers, randomStopDelay } from "./game.js";

const $ = id => document.getElementById(id);
const audio = new Audio();
audio.preload = "auto";
let players = [];
let songs = [];
let songIndex = 0;
let songUrl = "";
let deck;
let currentPlayer;
let stopTimeout;
let countdownInterval;
let roundState = "setup";
let playbackGeneration = 0;

function show(id, visible) {
  $(id).hidden = !visible;
}

function setError(message = "") {
  $("play-error").textContent = message;
}

function updatePlayers() {
  const won = players.filter(player => player.won).length;
  $("player-count").textContent = `${won} / ${players.length}`;
  $("progress-text").textContent = `${won} / ${players.length}`;
  $("progress-bar").style.width = `${won / players.length * 100}%`;
  $("empty-players").hidden = players.length > 0;
  $("player-list").replaceChildren(...players.map(player => {
    const item = document.createElement("li");
    const name = document.createElement("strong");
    const status = document.createElement("span");
    name.textContent = player.name;
    status.textContent = player.won ? "● HAS A BOX" : "○ PLAYING";
    item.classList.toggle("won", player.won);
    item.append(name, status);
    return item;
  }));
}

function setSong(index) {
  audio.pause();
  if (songUrl) URL.revokeObjectURL(songUrl);
  songIndex = index;
  songUrl = URL.createObjectURL(songs[songIndex]);
  audio.src = songUrl;
  $("now-playing").textContent = `♫  ${songs[songIndex].name}`;
}

function resetMusic() {
  playbackGeneration++;
  clearTimeout(stopTimeout);
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
  if (songUrl) URL.revokeObjectURL(songUrl);
  songUrl = "";
}

function musicFailed(message) {
  if (roundState !== "playing" && roundState !== "starting") return;
  playbackGeneration++;
  clearTimeout(stopTimeout);
  audio.pause();
  roundState = "ready";
  show("start-music", true);
  show("stop-music", false);
  $("round-badge").textContent = "MUSIC PAUSED";
  $("round-title").textContent = "Let's try that again.";
  $("round-description").textContent = "Check your audio file, then restart the music when everyone is ready.";
  setError(message);
}

async function playAudio(generation) {
  try {
    await audio.play();
    return generation === playbackGeneration && roundState === "playing";
  } catch (error) {
    if (generation === playbackGeneration) {
      musicFailed(`Could not play "${songs[songIndex].name}". Try a different browser-supported, unprotected audio file. ${error.message}`);
    }
    return false;
  }
}

function populatePlayers() {
  $("current-player").replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Select a player";
  $("current-player").append(placeholder);
  players.forEach((player, index) => {
    if (!player.won) {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = player.name;
      $("current-player").append(option);
    }
  });
}

function stopRound() {
  if (roundState !== "playing") return;
  playbackGeneration++;
  clearTimeout(stopTimeout);
  audio.pause();
  roundState = "selecting";
  $("phase-label").textContent = "MUSIC STOPPED";
  $("round-badge").textContent = "THE MUSIC STOPPED!";
  $("round-title").textContent = "Who's holding the bag?";
  $("round-description").textContent = "Select the player holding the bag, then draw a challenge card. Leave the prize boxes in the bag for now.";
  show("start-music", false);
  show("stop-music", false);
  show("choose-player", true);
  populatePlayers();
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
  if (won) currentPlayer.won = true;
  updatePlayers();
  show("question-card", false);
  if (players.every(player => player.won)) {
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
    ? "Draw a prize box from the bag, keep it closed, and leave the passing circle. Everyone else, get ready to pass the bag."
    : "Leave the prize boxes in the bag. Stay in the circle and try again later.";
  show("start-music", true);
  setError();
}

$("music").addEventListener("change", event => {
  const files = event.target.files;
  $("file-summary").textContent = files.length
    ? `${files.length} ${files.length === 1 ? "song" : "songs"} selected.`
    : "No songs selected yet. Choose one or more files.";
});

$("start-game").addEventListener("click", () => {
  const names = parsePlayers($("players").value);
  const files = Array.from($("music").files);
  if (!names.length) {
    $("setup-error").textContent = "Add at least one player to start.";
    return;
  }
  if (new Set(names.map(name => name.toLocaleLowerCase())).size !== names.length) {
    $("setup-error").textContent = "Please use a different name for each player.";
    return;
  }
  if (!files.length) {
    $("setup-error").textContent = "Choose at least one audio file to play.";
    return;
  }
  $("setup-error").textContent = "";
  players = names.map(name => ({ name, won: false, swapped: false }));
  songs = files;
  deck = makeDeck(questions);
  setSong(0);
  updatePlayers();
  roundState = "ready";
  $("phase-label").textContent = "READY TO PLAY";
  show("setup", false);
  show("play", true);
});

$("start-music").addEventListener("click", async () => {
  if (roundState !== "ready") return;
  setError();
  roundState = "playing";
  const generation = ++playbackGeneration;
  show("start-music", false);
  show("stop-music", true);
  $("phase-label").textContent = "PASS THE BAG";
  $("round-badge").textContent = "MUSIC IS PLAYING";
  $("round-title").textContent = "Pass that Santa bag!";
  $("round-description").textContent = "Keep passing until the music stops. Nobody knows when!";
  if (await playAudio(generation)) {
    stopTimeout = setTimeout(stopRound, randomStopDelay());
  }
});

$("stop-music").addEventListener("click", stopRound);
audio.addEventListener("ended", async () => {
  if (roundState !== "playing") return;
  const generation = playbackGeneration;
  setSong((songIndex + 1) % songs.length);
  await playAudio(generation);
});
audio.addEventListener("error", () => {
  if (roundState === "playing" && audio.error) {
    musicFailed(`Could not play "${songs[songIndex].name}". Try a different browser-supported, unprotected audio file.`);
  }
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
  resetMusic();
  clearInterval(countdownInterval);
  players = [];
  songs = [];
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
  show("start-music", true);
  show("stop-music", false);
  $("phase-label").textContent = "GET READY";
  $("round-badge").textContent = "READY WHEN YOU ARE";
  $("round-title").textContent = "Let's get this bag moving.";
  $("round-description").textContent = "Everyone without a box joins the circle. Start the music and pass the bag.";
  $("now-playing").textContent = "♫  Your playlist is ready";
  setError();
});
