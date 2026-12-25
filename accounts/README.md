# Turning on player accounts

People can still play without an account. They need one for the leaderboard and passport. Everything stays off until step 6.

## Before you start

- Register with Jamaica's Office of the Information Commissioner, and ask them what applies to you. Players abroad may be covered by their own country's rules too.
- Read `privacy.html` and make sure every line is true for you.
- Turn on two-step verification for every login below. Whoever gets into Supabase can see every player's email address.

## Steps

1. **Make a project** at supabase.com, in the owner's name. Keep the database password somewhere safe.
2. **Make the tables.** Open **SQL Editor**, paste in all of `schema.sql` and click **Run**.
3. **Send codes, not links.** In **Authentication > Email Templates**, change both **Confirm signup** and **Magic Link** so the message is `Your Run Di Fare code is {{ .Token }}`. Take the link out.
4. **Set up email sending** in **Authentication > SMTP Settings**. Supabase's own sender is for testing. Check its current limits.
5. **Google sign-in (optional).** Turn on Google under **Authentication > Providers** and follow the steps there. Under **URL Configuration**, add the game's address, including the final `/`. Then set `GOOGLE` to `true` in `src/config.js`.
6. **Connect the game.** In `src/config.js`, set `URL` to the project address and `KEY` to the **publishable** key. Never use a secret or `service_role` key: the code is public.
7. Sign up with your own email, finish a route, check the leaderboard, then use **Delete mi account** and check that you're gone.

The first time accounts are on, the leaderboard starts empty, because the old one lives in the Google Sheet.

## Seeing your players

In Supabase, use **SQL Editor**:

| Run this                                | You get                                                  |
| --------------------------------------- | -------------------------------------------------------- |
| `select * from private.sponsor_totals;` | Players by parish or country. Safe to show a sponsor     |
| `select * from private.players_by_day;` | Signed-in players each day                               |
| `select * from private.news_list;`      | People who agreed to news from you                       |
| `select * from private.offers_list;`    | People who agreed to sponsor offers. Send these yourself |

Never give a sponsor the last two. Get a fresh list each time you send, because people can change their mind. Every email needs a way to stop.

To take a score off the board, tick `hidden` for it in `private.scores`.

Scores are worked out on the player's own device, so they can be faked. Pick prize winners by random draw.
