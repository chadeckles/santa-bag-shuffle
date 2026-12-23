# Santa Bag Shuffle

A Christmas party game for passing a bag of mystery boxes, answering trivia, and revealing presents together. Built as a static site for GitHub Pages; no account or server is required to play.

## Get ready

1. Prepare wrapped, numbered gifts and matching number slips in closed mini boxes in the Santa bag.
2. Enter everyone's names, one per line, and the actual number of boxes in the bag. Players can win at most two boxes each. You may enter any positive number of boxes; if everyone reaches two, extras remain in the bag.
3. Paste a YouTube video link in setup. Choose an embeddable regular music video without built-in stops; the game cannot detect silence inside a video.
4. Tap **Start the Music** and pass the bag. The embedded player pauses after a random 8–20 seconds of playback. Select the holder, who draws a virtual card and has 15 seconds to answer. Tap **Stop Early** to pause before the random stop if needed.
5. On a correct answer, the player selects a closed box. They remain in the circle after their first box and leave after their second. On an incorrect answer, the boxes remain in the bag and the player keeps playing. Each person can swap one question before revealing its answer.
6. When the bag is empty or everyone has two boxes, reveal the gifts together. Decide what to do with any boxes left over. A player can win two before another wins one, so a gift for everyone is not guaranteed. Any swapping afterward is informal and outside the game.

The answer examples for Pick Three are suggestions, not a complete list; accept any three different, reasonable answers. Someone in the group judges answers. The timer applies to all card types and is a guide: the group decides whether the response counts. The 105-card virtual deck has 35 each of Pick Three, multiple-choice trivia, and fill-in-the-blank cards aimed at a mixed teen-and-adult group. Categories rotate, including when a player swaps a question. Cards are shuffled within each category and do not repeat until the full deck is exhausted. If a player is struggling, the group can agree to help so the game keeps moving. The in-app FAQ provides the full rules for easy reference.

To correct a result, use the minus or plus button beside the player's name between turns or after the game ends. Confirm the change and move the physical box back to or out of the bag. Corrections cannot give a player more than two boxes or award more than the total number of boxes. Removing a box after the game ends reopens the game.

YouTube controls its content and may display ads, block embeds, require sign-in, or make a video unavailable. If playback is blocked, try the YouTube player's play control; if the video cannot be embedded, start a new game with a different video. If the video ends or is paused using its own controls during a round, that ends the round. The game requires an internet connection for YouTube. Keep the game visible: background tabs may delay timers. Progress is not saved across reloads.

## Run locally

Serve this directory over HTTP (JavaScript modules do not reliably run directly from a `file://` URL):

```sh
python3 -m http.server 8000
```

Visit `http://localhost:8000`. To run the lightweight tests, use `npm test` with Node.js installed. No packages need to be installed.

## Update and publish

The game uses plain HTML, CSS, and JavaScript. Push changes to the `main` branch to publish automatically using the GitHub Pages workflow. The repository and question deck are public; avoid opening `questions.js` before the party if you want to keep the questions a surprise. No copyrighted music should be committed to the repository.
