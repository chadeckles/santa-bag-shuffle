import { questions } from "./questions.js?v=expanded-deck";
import { makeDeck, parsePlayers } from "./game.js";
import { loadYouTubeApi, youtubeVideoId, randomStopDelay } from "./youtube.js";

const $ = id => document.getElementById(id);
let players = [];
let deck;
let currentPlayer;
let countdownInterval;
let roundState = "setup";
let totalBoxes = 0;
let youtubePlayer;
let playerGeneration = 0;
let stopTimeout;
let pauseTimeout;
let playerReadyTimeout;

function show(id, visible) {
  $(id).hidden = !visible;
}

function setError(message = "") {
  $("play-error").textContent = message;
}

function updatePlayers() {
  const won = players.reduce((total, player) => total + player.boxes, 0);
  $("progress-text").textContent = `${won} / ${totalBoxes}`;
  $("progress-bar").style.width = `${won / totalBoxes * 100}%`;
  $("empty-players").hidden = players.length > 0;
  $("player-list").replaceChildren(...players.map(player => {
    const item = document.createElement("li");
    const name = document.createElement("strong");
    const status = document.createElement("span");
    const controls = document.createElement("div");
    controls.className = "box-controls";
    name.textContent = player.name;
    status.textContent = `${player.boxes} / 2`;
    for (const [delta, label] of [[-1, "Remove"], [1, "Add"]]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = delta < 0 ? "−" : "+";
      button.setAttribute("aria-label", `${label} a box ${delta < 0 ? "from" : "for"} ${player.name}`);
      button.disabled = !["ready", "finished"].includes(roundState)
        || (delta < 0 && player.boxes === 0)
        || (delta > 0 && (player.boxes === 2 || won === totalBoxes));
      button.addEventListener("click", () => adjustBoxes(player, delta));
      controls.append(button);
      if (delta < 0) controls.append(status);
    }
    item.classList.toggle("won", player.boxes === 2);
    item.append(name, controls);
    return item;
  }));
}

function setRoundState(state) {
  roundState = state;
  if (players.length) updatePlayers();
}

function adjustBoxes(player, delta) {
  const awarded = players.reduce((total, person) => total + person.boxes, 0);
  if (!["ready", "finished"].includes(roundState)) {
    setError("Finish the current turn before correcting a player's box count.");
    return;
  }
  if ((delta < 0 && player.boxes === 0) || (delta > 0 && (player.boxes === 2 || awarded >= totalBoxes))) {
    setError("That change would exceed the available boxes or the two-box limit.");
    return;
  }
  const instruction = delta < 0
    ? `Return one of ${player.name}'s boxes to the bag.`
    : `Give ${player.name} one box from the bag.`;
  if (!confirm(`${instruction} Update the count?`)) return;
  player.boxes += delta;
  const remaining = totalBoxes - players.reduce((total, person) => total + person.boxes, 0);
  if (remaining === 0 || players.every(person => person.boxes === 2)) {
    setRoundState("finished");
    $("phase-label").textContent = "ALL DONE";
    $("finish-description").textContent = remaining === 0
      ? "All boxes have been awarded. Open your boxes, collect the matching numbered gifts, and unwrap together!"
      : `Everyone has reached the two-box limit; ${remaining} ${remaining === 1 ? "box remains" : "boxes remain"} in the bag. Decide together what to do with the extras, then reveal your gifts!`;
    show("round-area", false);
    show("finish", true);
  } else {
    setRoundState("ready");
    $("phase-label").textContent = "READY TO PLAY";
    $("round-badge").textContent = "COUNT UPDATED";
    $("round-title").textContent = "Ready for the next round.";
    $("round-description").textContent = "Box count updated. Make sure the physical boxes match, then start the music.";
    show("finish", false);
    show("round-area", true);
    show("start-round", true);
    show("music-stopped", false);
  }
  setError();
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
  const awarded = players.reduce((total, player) => total + player.boxes, 0);
  const remaining = totalBoxes - awarded;
  if (remaining === 0 || players.every(player => player.boxes === 2)) {
    setRoundState("finished");
    $("phase-label").textContent = "ALL DONE";
    $("finish-description").textContent = remaining === 0
      ? `${currentPlayer.name}, choose the last prize box and keep it closed. Then everyone can open their boxes, collect the matching numbered gifts, and unwrap together!`
      : `${currentPlayer.name}, choose your second prize box and keep it closed. Everyone has reached the two-box limit; ${remaining} ${remaining === 1 ? "box remains" : "boxes remain"} in the bag. Decide together what to do with the extras, then reveal your gifts!`;
    show("round-area", false);
    show("finish", true);
    return;
  }
  setRoundState("ready");
  $("phase-label").textContent = "READY TO PLAY";
  $("round-badge").textContent = won ? "BOX EARNED!" : "KEEP PLAYING";
  $("round-title").textContent = won ? `${currentPlayer.name}, choose a box!` : "There's always the next round.";
  $("round-description").textContent = won
    ? `Draw a prize box and keep it closed. ${currentPlayer.boxes === 2 ? "You have two boxes, so leave the passing circle." : "Stay in the circle; you can win one more."} Start the music for the next round.`
    : "Leave the prize boxes in the bag. Stay in the circle and try again later. Start the music for the next round.";
  show("start-round", true);
  setError();
}

function musicStopped() {
  if (!["playing", "starting", "pausing"].includes(roundState)) return;
  clearTimeout(stopTimeout);
  clearTimeout(pauseTimeout);
  setRoundState("selecting");
  $("phase-label").textContent = "MUSIC STOPPED";
  $("round-badge").textContent = "THE MUSIC STOPPED!";
  $("round-title").textContent = "Who's holding the bag?";
  $("round-description").textContent = "Select the player holding the bag, then draw a challenge card. Leave the prize boxes in the bag for now.";
  show("start-round", false);
  show("music-stopped", false);
  show("choose-player", true);
  populatePlayers();
  setError();
}

function pauseForRound() {
  if (roundState !== "playing") return;
  clearTimeout(stopTimeout);
  setRoundState("pausing");
  pauseTimeout = setTimeout(() => {
    if (roundState !== "pausing") return;
    setRoundState("playing");
    setError("YouTube did not confirm the pause. Use the player controls to pause the video, then try again.");
  }, 3000);
  youtubePlayer.pauseVideo();
}

function playerStateChanged(state) {
  if (state === 1) {
    if (["ready", "starting", "playing"].includes(roundState)) {
      setRoundState("playing");
      clearTimeout(stopTimeout);
      clearTimeout(pauseTimeout);
      $("phase-label").textContent = "PASS THE BAG";
      $("round-badge").textContent = "MUSIC IS PLAYING";
      $("round-title").textContent = "Pass that Santa bag!";
      $("round-description").textContent = "Keep passing until the game pauses the music. Nobody knows when!";
      show("start-round", false);
      show("music-stopped", true);
      setError();
      stopTimeout = setTimeout(pauseForRound, randomStopDelay());
    } else {
      youtubePlayer.pauseVideo();
    }
  } else if (state === 3 && roundState === "playing") {
    clearTimeout(stopTimeout);
    $("round-description").textContent = "The video is buffering. Resume passing when the music plays.";
  } else if ((state === 2 || state === 0) && ["playing", "starting", "pausing"].includes(roundState)) {
    musicStopped();
  }
}

function playerFailed(message) {
  clearTimeout(stopTimeout);
  clearTimeout(pauseTimeout);
  clearTimeout(playerReadyTimeout);
  setRoundState("player-error");
  $("start-round").disabled = true;
  show("music-stopped", false);
  $("phase-label").textContent = "VIDEO UNAVAILABLE";
  $("round-badge").textContent = "VIDEO UNAVAILABLE";
  $("round-title").textContent = "Let's try another video.";
  $("round-description").textContent = "Start a new game and choose an embeddable YouTube video.";
  setError(message);
}

$("start-game").addEventListener("click", async () => {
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
  if (!Number.isSafeInteger(boxes) || boxes < 1) {
    $("setup-error").textContent = "Enter a whole number of prize boxes greater than zero.";
    return;
  }
  let videoId;
  try {
    videoId = youtubeVideoId($("youtube-url").value);
  } catch (error) {
    $("setup-error").textContent = error.message;
    return;
  }
  $("setup-error").textContent = "";
  players = names.map(name => ({ name, boxes: 0, swapped: false }));
  totalBoxes = boxes;
  deck = makeDeck(questions);
  updatePlayers();
  setRoundState("loading");
  $("phase-label").textContent = "LOADING VIDEO";
  show("setup", false);
  show("play", true);
  $("start-round").disabled = true;
  const generation = ++playerGeneration;
  try {
    const YT = await loadYouTubeApi();
    if (generation !== playerGeneration) return;
    youtubePlayer = new YT.Player("youtube-player", {
      videoId,
      playerVars: { playsinline: 1, origin: window.location.origin },
      events: {
        onReady: () => {
          if (generation !== playerGeneration) return;
          clearTimeout(playerReadyTimeout);
          setRoundState("ready");
          $("start-round").disabled = false;
          $("phase-label").textContent = "READY TO PLAY";
          $("round-badge").textContent = "READY WHEN YOU ARE";
          $("round-description").textContent = "Start the music and pass the bag. The game will pause it at a surprise moment.";
        },
        onStateChange: event => {
          if (generation === playerGeneration) playerStateChanged(event.data);
        },
        onError: event => {
          if (generation === playerGeneration) playerFailed(`YouTube could not play this video (error ${event.data}). It may be unavailable or embedding may be disabled.`);
        },
        onAutoplayBlocked: () => {
          if (generation !== playerGeneration || roundState !== "starting") return;
          clearTimeout(stopTimeout);
          setRoundState("ready");
          $("phase-label").textContent = "READY TO PLAY";
          show("start-round", true);
          show("music-stopped", false);
          setError("Your browser blocked playback. Press play in the YouTube player to start the round.");
        }
      }
    });
    playerReadyTimeout = setTimeout(() => {
      if (generation === playerGeneration && roundState === "loading") playerFailed("The YouTube player did not load. Check your connection and try again.");
    }, 15000);
  } catch (error) {
    if (generation === playerGeneration) playerFailed(error.message);
  }
});

$("start-round").addEventListener("click", () => {
  if (roundState !== "ready") return;
  setRoundState("starting");
  $("phase-label").textContent = "STARTING MUSIC";
  $("round-description").textContent = "Starting YouTube. Begin passing when the music plays.";
  show("start-round", false);
  setError();
  stopTimeout = setTimeout(() => {
    if (roundState !== "starting") return;
    setRoundState("ready");
    $("phase-label").textContent = "READY TO PLAY";
    show("start-round", true);
    setError("YouTube has not started playback. Try the play control in the video, or start a new game with another video.");
  }, 15000);
  youtubePlayer.playVideo();
});
$("music-stopped").addEventListener("click", pauseForRound);

$("draw-question").addEventListener("click", () => {
  if (roundState !== "selecting") return;
  if ($("current-player").value === "") {
    setError("Select the player holding the bag before drawing.");
    return;
  }
  setError();
  currentPlayer = players[Number($("current-player").value)];
  setRoundState("question");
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
  playerGeneration++;
  clearTimeout(stopTimeout);
  clearTimeout(pauseTimeout);
  clearTimeout(playerReadyTimeout);
  if (youtubePlayer) {
    youtubePlayer.destroy();
    youtubePlayer = undefined;
    const target = document.createElement("div");
    target.id = "youtube-player";
    document.querySelector(".youtube-frame").replaceChildren(target);
  }
  clearInterval(countdownInterval);
  players = [];
  currentPlayer = undefined;
  roundState = "setup";
  $("player-list").replaceChildren();
  show("empty-players", true);
  show("play", false);
  show("setup", true);
  show("round-area", true);
  show("finish", false);
  show("question-card", false);
  show("choose-player", false);
  show("music-stopped", false);
  show("start-round", true);
  $("start-round").disabled = true;
  $("phase-label").textContent = "GET READY";
  $("round-badge").textContent = "READY WHEN YOU ARE";
  $("round-title").textContent = "Let's get this bag moving.";
  $("round-description").textContent = "Loading the YouTube player...";
  setError();
});
