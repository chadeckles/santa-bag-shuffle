import { questions } from "./questions.js";
import { makeDeck, parsePlayers, randomStopDelay } from "./game.js";
import { ringBell } from "./bell.js";
import { loadMusicKit, connectAppleMusic } from "./apple-music.js";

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
let musicMode = "playlist";
let bellContext;
let totalBoxes = 0;
let appleMusic;
let appleConnecting = false;
let appleSettingsVersion = 0;

async function prepareBell() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) throw new Error("This browser does not support the bell. Try a different browser or use audio files.");
  if (!bellContext || bellContext.state === "closed") bellContext = new AudioContext();
  if (bellContext.state !== "running") await bellContext.resume();
  if (bellContext.state !== "running") throw new Error("The browser could not enable audio. Check your sound settings and try again.");
}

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

function setSong(index) {
  audio.pause();
  if (songUrl) URL.revokeObjectURL(songUrl);
  songIndex = index;
  songUrl = URL.createObjectURL(songs[songIndex]);
  audio.src = songUrl;
  $("now-playing").textContent = `♫  ${songs[songIndex].name}`;
}

async function resetMusic() {
  playbackGeneration++;
  clearTimeout(stopTimeout);
  audio.pause();
  if (musicMode === "apple" && appleMusic) await appleMusic.pause();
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
    if (player.boxes < 2) {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = player.name;
      $("current-player").append(option);
    }
  });
}

async function stopRound() {
  if (roundState !== "playing") return;
  roundState = "stopping";
  const generation = ++playbackGeneration;
  clearTimeout(stopTimeout);
  let bellError = "";
  if (musicMode === "playlist") {
    try {
      ringBell(bellContext);
    } catch (error) {
      bellError = `The bell could not play: ${error.message} Stop passing now and pause the playlist. Test the bell before the next round.`;
    }
  } else if (musicMode === "apple") {
    try {
      await appleMusic.pause();
    } catch (error) {
      bellError = `Could not pause Apple Music: ${error.message}. Stop passing now and pause it manually.`;
    }
  } else {
    audio.pause();
  }
  if (generation !== playbackGeneration || roundState !== "stopping") return;
  roundState = "selecting";
  $("phase-label").textContent = musicMode === "playlist" ? "BELL SIGNAL" : "MUSIC STOPPED";
  $("round-badge").textContent = musicMode === "playlist" ? "STOP PASSING!" : "THE MUSIC STOPPED!";
  $("round-title").textContent = "Who's holding the bag?";
  $("round-description").textContent = musicMode === "playlist"
    ? "Stop passing at the bell and pause the playlist yourself. Select the player who had the bag at the bell, then draw a card."
    : "Select the player holding the bag, then draw a challenge card. Leave the prize boxes in the bag for now.";
  show("start-music", false);
  show("stop-music", false);
  show("choose-player", true);
  populatePlayers();
  setError(bellError);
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
    ? `Draw a prize box and keep it closed. ${currentPlayer.boxes === 2 ? "You have two boxes, so leave the passing circle." : "Stay in the circle; you can win one more."} ${musicMode === "playlist" ? "Restart your playlist before the next round." : "Get ready for the next round."}`
    : `Leave the prize boxes in the bag. Stay in the circle and try again later.${musicMode === "playlist" ? " Restart your playlist before the next round." : ""}`;
  show("start-music", true);
  setError();
}

$("music").addEventListener("change", event => {
  const files = event.target.files;
  $("file-summary").textContent = files.length
    ? `${files.length} ${files.length === 1 ? "song" : "songs"} selected.`
    : "No songs selected yet. Choose one or more files.";
});

document.querySelectorAll('input[name="music-mode"]').forEach(input => {
  input.addEventListener("change", () => {
    const playlist = $("mode-playlist").checked;
    show("playlist-setup", playlist);
    show("file-setup", $("mode-files").checked);
    show("apple-setup", $("mode-apple").checked);
    $("setup-error").textContent = "";
  });
});

$("connect-apple").addEventListener("click", async () => {
  if (appleConnecting) return;
  appleConnecting = true;
  $("connect-apple").disabled = true;
  $("apple-status").textContent = "Connecting to Apple Music…";
  $("setup-error").textContent = "";
  appleMusic = undefined;
  const version = appleSettingsVersion;
  try {
    const sdk = await loadMusicKit();
    const music = await connectAppleMusic(sdk, $("apple-token").value, $("apple-url").value);
    if (version !== appleSettingsVersion) throw new Error("Playlist settings changed while connecting. Connect again.");
    appleMusic = music;
    $("apple-token").value = "";
    $("apple-status").textContent = "Connected! Your playlist is ready.";
  } catch (error) {
    $("apple-status").textContent = "";
    $("setup-error").textContent = `Could not connect Apple Music: ${error.message || String(error)}`;
  } finally {
    appleConnecting = false;
    $("connect-apple").disabled = false;
  }
});

for (const id of ["apple-token", "apple-url"]) {
  $(id).addEventListener("input", () => {
    appleSettingsVersion++;
    if (appleMusic) $("apple-status").textContent = "Playlist settings changed. Connect again before playing.";
    appleMusic = undefined;
  });
}

$("test-bell").addEventListener("click", async () => {
  try {
    await prepareBell();
    ringBell(bellContext);
    $("setup-error").textContent = "";
  } catch (error) {
    $("setup-error").textContent = `Could not play the bell: ${error.message}`;
  }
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
  const boxes = Number($("box-count").value);
  if (!Number.isSafeInteger(boxes) || boxes < 1 || boxes > names.length * 2) {
    $("setup-error").textContent = `Enter a whole number of prize boxes from 1 to ${names.length * 2}.`;
    return;
  }
  musicMode = $("mode-apple").checked ? "apple" : $("mode-playlist").checked ? "playlist" : "files";
  if (musicMode === "apple" && !appleMusic) {
    $("setup-error").textContent = "Connect Apple Music and your playlist before starting.";
    return;
  }
  if (musicMode === "files" && !files.length) {
    $("setup-error").textContent = "Choose at least one audio file to play.";
    return;
  }
  $("setup-error").textContent = "";
  players = names.map(name => ({ name, boxes: 0, swapped: false }));
  totalBoxes = boxes;
  songs = files;
  deck = makeDeck(questions);
  if (musicMode === "files") {
    setSong(0);
  } else if (musicMode === "playlist") {
    $("now-playing").textContent = "♫  External playlist: start and pause it yourself";
  } else {
    $("now-playing").textContent = "♫  Apple Music playlist connected";
  }
  updatePlayers();
  roundState = "ready";
  $("phase-label").textContent = "READY TO PLAY";
  $("start-music").textContent = musicMode === "playlist" ? "START THE ROUND  →" : "START THE MUSIC  ♫";
  $("round-description").textContent = musicMode === "playlist"
    ? "Start your playlist separately, then start the round and pass the bag. Stop passing at the bell."
    : "Everyone with fewer than two boxes joins the circle. Start the music and pass the bag.";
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
  $("round-badge").textContent = musicMode === "playlist" ? "LISTEN FOR THE BELL" : "MUSIC IS PLAYING";
  $("round-title").textContent = "Pass that Santa bag!";
  $("round-description").textContent = musicMode === "playlist"
    ? "Keep passing until the bell rings, then pause your playlist. Nobody knows when!"
    : "Keep passing until the music stops. Nobody knows when!";
  if (musicMode === "playlist") {
    try {
      await prepareBell();
      if (generation === playbackGeneration && roundState === "playing") {
        stopTimeout = setTimeout(stopRound, randomStopDelay());
      }
    } catch (error) {
      if (generation === playbackGeneration) {
        roundState = "ready";
        show("start-music", true);
        show("stop-music", false);
        $("phase-label").textContent = "READY TO PLAY";
        $("round-badge").textContent = "BELL UNAVAILABLE";
        $("round-title").textContent = "Let's try that again.";
        $("round-description").textContent = "Check your browser sound settings and start the round again.";
        setError(`Could not enable the bell: ${error.message}`);
      }
    }
  } else if (musicMode === "apple") {
    try {
      await appleMusic.play();
      if (generation === playbackGeneration && roundState === "playing") stopTimeout = setTimeout(stopRound, randomStopDelay());
    } catch (error) {
      if (generation === playbackGeneration) {
        roundState = "ready";
        show("start-music", true);
        show("stop-music", false);
        $("phase-label").textContent = "READY TO PLAY";
        $("round-badge").textContent = "MUSIC UNAVAILABLE";
        $("round-title").textContent = "Let's try that again.";
        $("round-description").textContent = "Check your Apple Music connection and try again.";
        setError(`Could not play Apple Music: ${error.message || String(error)}`);
      }
    }
  } else if (await playAudio(generation)) {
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
$("reset-game").addEventListener("click", async () => {
  if (!confirm("Start a new game? Current player progress will be lost.")) return;
  try {
    await resetMusic();
  } catch (error) {
    setError(`Could not pause Apple Music: ${error.message || String(error)}. Pause it manually before starting a new game.`);
    return;
  }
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
  $("round-description").textContent = "Start your playlist separately, then start the round and pass the bag. Stop passing at the bell.";
  $("now-playing").textContent = "♫  Your playlist is ready";
  setError();
});
