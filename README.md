# Run Di Fare

A Jamaican trivia road trip. You drive a route taxi through eight stops to the airport. At each stop you get one question, 30 seconds and one answer. The rarer the right answer, the more people pile in and the bigger the fare. Fares buy your ticket abroad.

Everyone gets the same 8 questions each day, one play per day. A new 8 arrives at midnight in Jamaica.

Plain HTML, CSS and JavaScript. No framework and no packages to install.

![Run Di Fare](assets/og.png)

## Run it

Needs Node 20 or newer.

```sh
npm start        # http://localhost:5173
npm test         # checks the questions, matching and daily routes
npm run build    # writes dist/run-di-fare.html, the whole game in one file
```

## Put it online

Vercel: import the repo and deploy. It runs `npm run build` and serves the `public` folder with no settings to change. Every push to `main` updates the site.

Any other static host works too: run `npm run build` and upload `public`.

If the address changes from rundifare.com, update `SITE` in `src/config.js`, and `og:image` and `og:url` in `index.html`.

## Add or change questions

Edit `src/questions.js`. Each question is a prompt and four groups of answers, obvious to genius:

```js
['Name a type of mango', 'Julie|st julian,East Indian', 'Bombay,Hairy', 'Robin,Keitt', 'Milly|millie,Beefy'];
```

- Commas separate answers. `|` adds other accepted spellings; the first one is shown.
- Capitals, accents, punctuation and small typos are already forgiven.
- Keep the total a multiple of 8.
- The groups are the four fares: Obvious ($500), Decent ($1,000), Rare ($2,000) and Genius ($3,500). Each has a fruit picture in `src/fruit.js`. Don't use the fruit names as labels: players took them for the answer.
- Run `npm test`. It catches missing tiers and one spelling pointing to two answers. It can't tell whether an answer is true.

Adding, removing or reordering questions changes today's set too, so publish changes just after midnight in Jamaica.

## How the daily 8 works

`src/daily.js` picks each day from the date, so every player gets the same set with no server. The 80 questions are dealt out over 10 days before any repeat, in a new order each time. Every 8 you add gives another day.

The one-play limit is kept in the player's browser, so clearing site data resets it.

## Sharing, challenges and crews

- **The message** players send is in `src/share.js`. The dare always names the next place up from the player's score.
- **Challenge links** look like `rundifare.com/?beat=6500&g=3`. Whoever opens one sees the score to beat before they play and who won after. Nothing about the sender is in the link.
- **Game numbers** count from `FIRST_DAY` in `src/config.js`.
- **Crews** are private boards joined by link. They're off until `CREWS` in `src/config.js` is `true`. Deploy the new `backend/Code.gs` first.

## Where things are

| File                            | What it does                                   |
| ------------------------------- | ---------------------------------------------- |
| `src/questions.js`              | The 80 questions and their answers             |
| `src/rules.js`                  | Timer, fares, prizes and routes                |
| `src/daily.js`                  | Builds each day's 8 questions                  |
| `src/match.js`                  | Checks answers and autocorrects spelling       |
| `src/game.js`                   | Game flow, screens and the moving world        |
| `src/art.js`                    | Taxi, people, landmarks and sky colours        |
| `src/share.js`                  | The shared message, dares and links            |
| `src/audio.js`                  | Sound effects and music, all generated in code |
| `src/cloud.js`, `src/config.js` | Sends suggestions and totals, once switched on |
| `src/stats.js`                  | Counts routes started, finished and posted     |
| `backend/`                      | The Google Sheet script and how to set it up   |
| `privacy.html`                  | The privacy policy                             |
| `styles.css`                    | Layout and interface animation                 |

## Not built yet

- **Real rarity.** Tiers are estimates. Counting real answers needs a server.
- **Cheat-proof leaderboard.** Scores come from the player's device, so don't give prizes from the board.
- **Fact check.** Some answers have been checked against sources, but the full list needs a review by people who know the topics.

Fonts are Bowlby One and Outfit, under the SIL Open Font License (see `assets/fonts`).
