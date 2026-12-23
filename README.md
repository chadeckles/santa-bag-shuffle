# Santa Bag Shuffle

A Christmas party game for passing a bag of mystery boxes, answering trivia, and revealing presents together. Built as a static site for GitHub Pages; no account or server is required to play.

## Get ready

1. Prepare wrapped, numbered gifts and matching number slips in closed mini boxes in the Santa bag.
2. Enter everyone's names, one per line, and the number of boxes in the bag. Each player can win at most two, so the box count cannot exceed twice the number of players.
3. Play music separately, using a playlist or a hot-potato video with built-in stops. If it doesn't stop on its own, have someone pause it during each round.
4. Pass the bag while music plays. When it stops, tap **The music stopped!** in the game. Select the holder, who draws a virtual card and has 15 seconds to answer.
5. On a correct answer, the player selects a closed box. They remain in the circle after their first box and leave after their second. On an incorrect answer, the boxes remain in the bag and the player keeps playing. Each person can swap one question before revealing its answer.
6. When the bag is empty, reveal the gifts together. A player can win two before another wins one, so a gift for everyone is not guaranteed. Any swapping afterward is informal and outside the game.

The answer examples for Pick Three are suggestions, not a complete list; accept any three different, reasonable answers. Someone in the group judges answers. The timer applies to all card types and is a guide: the group decides whether the response counts. The 45-card virtual deck is aimed at a mixed teen-and-adult group with moderately challenging questions, and rotates between Pick Three, multiple-choice trivia, and fill-in-the-blank cards, including when a player swaps a question. Cards are shuffled within each category and do not repeat until the full deck is exhausted. If a player is struggling, the group can agree to help or award their box so the game keeps moving. The in-app FAQ provides the full rules for easy reference.

The game does not play, pause, or signal the music. A browser may delay the question timer in a background tab, so keep the game visible during challenges. Progress is not saved across reloads.

## Run locally

Serve this directory over HTTP (JavaScript modules do not reliably run directly from a `file://` URL):

```sh
python3 -m http.server 8000
```

Visit `http://localhost:8000`. To run the lightweight tests, use `npm test` with Node.js installed. No packages need to be installed.

## Update and publish

The game uses plain HTML, CSS, and JavaScript. Push changes to the `main` branch to publish automatically using the GitHub Pages workflow. The repository and question deck are public; avoid opening `questions.js` before the party if you want to keep the questions a surprise. No copyrighted music should be committed to the repository.
