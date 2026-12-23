# Yaad Road

A Jamaican trivia road trip. You drive a route taxi through eight stops to the airport. At each stop you get one question, 30 seconds and one answer. The rarer the right answer, the more people pile in and the bigger the fare. Fares buy your ticket abroad or, coming home, fill the barrel.

Plain HTML, CSS and JavaScript. No framework and no packages to install.

![Yaad Road](assets/og.png)

## Run it

Needs Node 20 or newer.

```sh
npm start        # http://localhost:5173
npm test         # checks the questions, matching and daily routes
npm run build    # writes dist/yaad-road.html, the whole game in one file
```

## Put it online

The repo root is the website. Any static host works, with no build command. On GitHub Pages, choose Settings > Pages > Deploy from a branch > `main` / root. A private repo needs a paid GitHub plan for Pages.

Once it has an address, change `og:image` in `index.html` to the full URL so WhatsApp can show the preview picture.

## Add or change questions

Edit `src/questions.js`. Each question is a prompt and four groups of answers, obvious to genius:

```js
["Name a type of mango", "Julie|st julian,East Indian", "Bombay,Hairy", "Robin,Keitt", "Milly|millie,Beefy"]
```

- Commas separate answers. `|` adds other accepted spellings; the first one is shown.
- Capitals, accents, punctuation and small typos are already forgiven.
- Keep the total a multiple of 8, so the daily route uses every question before repeating.
- Run `npm test`. It catches missing tiers and one spelling pointing to two answers. It can't tell whether an answer is true.

Adding or reordering questions changes upcoming daily routes.

## Where things are

| File | What it does |
| --- | --- |
| `src/questions.js` | The 40 questions and their answers |
| `src/rules.js` | Timer, fares, prizes, routes, daily picks |
| `src/match.js` | Decides whether a typed answer counts |
| `src/game.js` | Game flow, screens and the moving world |
| `src/art.js` | Taxi, people, landmarks and sky colours |
| `src/audio.js` | Sound effects and music, all generated in code |
| `styles.css` | Layout and interface animation |

## Not built yet

- **Real rarity.** Tiers are estimates. Counting real answers needs a server.
- **Shared leaderboard and automatic suggestions.** Disputes and new questions stay on the player's device until they send them by WhatsApp.
- **Fact check.** Some answers have been checked against sources, but the full list needs a review by people who know the topics.

Fonts are Bowlby One and Outfit, under the SIL Open Font License (see `assets/fonts`).
