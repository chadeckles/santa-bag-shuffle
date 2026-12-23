# Santa Bag Shuffle

A Christmas party game for passing a bag of mystery boxes, answering trivia, and revealing presents together. Built as a static site for GitHub Pages. Separate-playlist and local-file modes require no account or server; Apple Music integration requires Apple accounts and developer setup.

## Get ready

1. Prepare wrapped, numbered gifts and matching number slips in closed mini boxes in the Santa bag.
2. Enter everyone's names, one per line, and the number of boxes in the bag. Each player can win at most two, so the box count cannot exceed twice the number of players.
3. Choose a music mode: connect Apple Music in the game (see below); play a separate playlist and use the bell; or choose local audio files for automatic playback.
4. Start the round and pass the bag. The game signals at a random time between 8 and 20 seconds. In separate-playlist mode stop at the bell and pause the playlist yourself; in the other modes the game pauses the music. The holder draws a virtual card and has 15 seconds to answer.
5. On a correct answer, the player selects a closed box. They remain in the circle after their first box and leave after their second. On an incorrect answer, the boxes remain in the bag and the player keeps playing. Each person can swap one question before revealing its answer.
6. When the bag is empty, reveal the gifts together. A player can win two before another wins one, so a gift for everyone is not guaranteed. Any swapping afterward is informal and outside the game.

The answer examples for Pick Three are suggestions, not a complete list; accept any three different, reasonable answers. Someone in the group judges answers. The timer applies to all card types and is a guide: the group decides whether the response counts. The 45-card virtual deck rotates between Pick Three, multiple-choice trivia, and fill-in-the-blank cards, including when a player swaps a question. Cards are shuffled within each category and do not repeat until the full deck is exhausted. If a player is struggling, the group can agree to help or award their box so the game keeps moving. The in-app FAQ provides the full rules for easy reference.

Separate-playlist mode requires Web Audio and an audible output for the bell. Test it over the playlist; manually pause and restart the playlist. Local playback requires browser-supported files; Apple Music subscription downloads are usually protected and cannot be played as local files. A browser may pause playback or delay timers in a background tab, so keep the game visible. Progress and selected files are not saved across reloads.

## Apple Music setup

Direct playback uses [MusicKit on the Web](https://developer.apple.com/musickit/), an Apple Music subscription and an Apple Developer Program membership. In Apple's developer portal, create a MusicKit identifier and private key, then use Apple's [developer-token instructions](https://developer.apple.com/documentation/applemusicapi/generating-developer-tokens) to produce a signed developer token. Tokens expire (maximum six months); Apple recommends restricting their origin to the published site's origin. Never upload or share the private key or commit it to GitHub.

Choose **Apple Music in the game**, paste the signed token and a shareable `music.apple.com` playlist link, and select **Connect Apple Music**. Sign in and authorize the app when Apple prompts you. The token is held only in the current page's memory, not saved in this repository or in the browser's storage. Playlist availability and browser playback depend on Apple Music and the account; if connecting fails, use the separate-playlist bell mode. This integration cannot be verified without a real token, account, and playlist.

## Run locally

Serve this directory over HTTP (JavaScript modules do not reliably run directly from a `file://` URL):

```sh
python3 -m http.server 8000
```

Visit `http://localhost:8000`. To run the lightweight tests, use `npm test` with Node.js installed. No packages need to be installed.

## Update and publish

The game uses plain HTML, CSS, and JavaScript. Push changes to the `main` branch to publish automatically using the GitHub Pages workflow. The repository and question deck are public; avoid opening `questions.js` before the party if you want to keep the questions a surprise. No copyrighted music should be committed to the repository.
