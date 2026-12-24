# Run Di Fare

A Jamaican trivia road trip. You drive a route taxi through eight stops to the airport. At each stop you get one question, 30 seconds and one answer. The rarer the right answer, the more people pile in and the bigger the fare. Fares buy your ticket abroad or, coming home, fill the barrel.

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

The repo root is the website. Any static host works, with no build command. On GitHub Pages, choose Settings > Pages > Deploy from a branch > `main` / root. A private repo needs a paid GitHub plan for Pages.

Once it has an address, change `og:image` in `index.html` to the full URL so WhatsApp can show the preview picture.

## Add or change questions

Edit `src/questions.js`. Each question is a prompt and four groups of answers, obvious to genius:

```js
['Name a type of mango', 'Julie|st julian,East Indian', 'Bombay,Hairy', 'Robin,Keitt', 'Milly|millie,Beefy'];
```

- Commas separate answers. `|` adds other accepted spellings; the first one is shown.
- Capitals, accents, punctuation and small typos are already forgiven.
- Keep the total an even number.
- Run `npm test`. It catches missing tiers and one spelling pointing to two answers. It can't tell whether an answer is true.

Adding, removing or reordering questions changes today's set too, so publish changes just after midnight in Jamaica.

## How the daily 8 works

`src/daily.js` builds each day from the date, so every player gets the same set with no server. Each day has 2 straight questions and 6 with a twist, such as "Must start with S". The 40 topics make about 600 different questions. A twisted one comes back after about three months, a straight one after 20 days, and each cycle is dealt in a new order. Every topic you add makes more.

The one-play limit is kept in the player's browser, so clearing site data resets it.

## Where things are

| File               | What it does                                   |
| ------------------ | ---------------------------------------------- |
| `src/questions.js` | The 40 topics and their answers                |
| `src/rules.js`     | Timer, fares, prizes and routes                |
| `src/daily.js`     | Builds each day's 8 questions                  |
| `src/match.js`     | Decides whether a typed answer counts          |
| `src/game.js`      | Game flow, screens and the moving world        |
| `src/art.js`       | Taxi, people, landmarks and sky colours        |
| `src/audio.js`     | Sound effects and music, all generated in code |
| `styles.css`       | Layout and interface animation                 |

## Not built yet

- **Real rarity.** Tiers are estimates. Counting real answers needs a server.
- **Shared leaderboard and automatic suggestions.** Disputes and new questions stay on the player's device until they send them by WhatsApp.
- **Fact check.** Some answers have been checked against sources, but the full list needs a review by people who know the topics.

Fonts are Bowlby One and Outfit, under the SIL Open Font License (see `assets/fonts`).
