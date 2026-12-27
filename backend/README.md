# Connecting the game to the Google Sheet

`Code.gs` is a small script that lives inside the "Run Di Fare: answer reviews" sheet. The game sends it suggestions and totals, and it gives back the answers and questions that have been reviewed.

## Switch it on (about 5 minutes)

1. Open the sheet, then **Extensions > Apps Script**.
2. Delete what's there, paste in all of `Code.gs`, and save.
3. Click **Deploy > New deployment**. Choose the type **Web app**.
4. Set **Execute as** to **Me** and **Who has access** to **Anyone**. Click **Deploy** and allow the permissions.
5. Copy the **Web app URL**, which ends in `/exec`.
6. Put it in `API` in `src/config.js`, and add contact details to `privacy.html`.

"Anyone" lets players' games reach the script. It doesn't share the sheet. The script can add suggestions and totals, and hands out only reviewed answers and that day's question.

After changing `Code.gs`, use **Deploy > Manage deployments > Edit > New version** so the address stays the same.

## Emails about new suggestions

1. In Apps Script, open **Project Settings > Script properties** and add `ALERT_TO`. The value is one or more email addresses with commas between them. Keep them out of the code, which is public.
2. Back in the editor, pick `testAlert` next to **Run**, click **Run** and tick every permission box Google shows. A test email should arrive.
3. Deploy a new version.

Each new suggestion is emailed straight away, up to 40 a day. Repeats aren't emailed. To stop the emails, delete `ALERT_TO`.

## Leaderboard

The script makes a "Leaderboard" tab the first time it's needed. To take a name off, type anything in its **Hide** column. It's gone within a minute.

Bad words are blocked by the two lists near the top of `Code.gs`. Add to them any time, then deploy a new version. Entries are deleted after about a week.

Scores are worked out on the player's own device, so a determined person can fake one. Don't give prizes from this board.

## Crews

Private boards that friends join with a link. To switch them on:

1. Paste the new `Code.gs` into Apps Script and deploy a **New version**, so the address stays the same.
2. Set `CREWS` to `true` in `src/config.js` and publish the site.

The script makes three tabs the first time they're needed: "Crews", "Crew members" and "Crew scores". To take down a crew or a nickname, type anything in its **Hide** column. Scores are deleted after about a week. As with the leaderboard, a determined person can fake a score.

## Email sign-up

Off by default. Before turning it on, register with Jamaica's Office of the Information Commissioner, then set `EMAILS` in `src/config.js` and `EMAILS_ON` in `Code.gs` to `true` and deploy a new version.

## How reviews reach the game

| Tab                 | Status                        | What happens                                |
| ------------------- | ----------------------------- | ------------------------------------------- |
| Suggested answers   | Accepted, Corrected           | Counts in the game within about 5 minutes   |
| Suggested answers   | Rejected                      | Stays out, and repeats only raise the count |
| Suggested questions | Ready, with an "Airs on" date | Takes stop 5 in that day's route            |
| Either              | Needs you                     | Waits for a person to change the status     |
