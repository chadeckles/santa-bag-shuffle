# Santa Bag Shuffle

A Christmas party game for passing a bag of mystery boxes, answering trivia, and revealing presents together. Built as a static site for GitHub Pages; no account or server is required to play.

## Get ready

1. Prepare one wrapped, numbered gift per player. Place matching number slips in small boxes, then put the closed boxes in the Santa bag.
2. Open the game on a laptop connected to speakers or a TV. Enter everyone's names, one per line.
3. Choose **Apple Music or another playlist** (the default) and test the bell at party volume. Start the playlist separately; the game does not control it. Alternatively, select **Audio files on this device** and choose one or more unprotected files. Files stay on the device and are not uploaded.
4. Start the game and pass the bag. In playlist mode, the game rings a bell at a random time between 8 and 20 seconds. Stop passing at the bell; someone pauses the playlist manually, and the player holding the bag at the bell answers. Restart the playlist yourself before each new round. In audio-file mode, the game automatically pauses the music instead. Draw a card from the app's virtual deck with 15 seconds to answer. Leave the prize boxes in the bag for now; questions are not inside the boxes.
5. Mark the answer as correct or incorrect. On a correct answer, the player selects a box from the bag, keeps it closed, and leaves the passing circle. On an incorrect answer, the boxes remain in the bag and the player keeps playing. Each person can swap one question before revealing its answer during the game.
6. Once everyone has a box, open them together and collect the corresponding presents. Any gift swapping afterward is informal and outside the game.

The answer examples for Pick Three are suggestions, not a complete list; accept any three different, reasonable answers. Someone in the group judges answers. The timer applies to all card types and is a guide: the group decides whether the response counts. The 45-card virtual deck rotates between Pick Three, multiple-choice trivia, and fill-in-the-blank cards, including when a player swaps a question. Cards are shuffled within each category and do not repeat until the full deck is exhausted. If a player is struggling, the group can agree to help or award their box so the game keeps moving. The in-app FAQ provides the full rules for easy reference.

Playlist mode requires a browser that supports Web Audio and an audible output for the bell. Test it first and make sure it can be heard over the playlist; the visual signal also appears if audio fails. The site cannot pause Apple Music automatically. Local playback requires files supported by your browser (such as MP3 or M4A); Apple Music subscription downloads are usually protected and cannot be played as local files. Use files you have the right to play. If a file fails, restart the game and choose different files. A browser may pause playback or delay timers in a background tab, so keep the game visible. Progress and selected files are not saved across page reloads.

## Run locally

Serve this directory over HTTP (JavaScript modules do not reliably run directly from a `file://` URL):

```sh
python3 -m http.server 8000
```

Visit `http://localhost:8000`. To run the lightweight tests, use `npm test` with Node.js installed. No packages need to be installed.

## Update and publish

The game uses plain HTML, CSS, and JavaScript. Push changes to the `main` branch to publish automatically using the GitHub Pages workflow. The repository and question deck are public; avoid opening `questions.js` before the party if you want to keep the questions a surprise. No copyrighted music should be committed to the repository.
