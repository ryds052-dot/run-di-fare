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

## Email sign-up

Off by default. Before turning it on, register with Jamaica's Office of the Information Commissioner, then set `EMAILS` in `src/config.js` and `EMAILS_ON` in `Code.gs` to `true` and deploy a new version.

## How reviews reach the game

| Tab                 | Status                        | What happens                                |
| ------------------- | ----------------------------- | ------------------------------------------- |
| Suggested answers   | Accepted, Corrected           | Counts in the game within about 5 minutes   |
| Suggested answers   | Rejected                      | Stays out, and repeats only raise the count |
| Suggested questions | Ready, with an "Airs on" date | Takes stop 5 in that day's route            |
| Either              | Needs you                     | Waits for a person to change the status     |
