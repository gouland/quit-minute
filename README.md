# quit-minute

Predict when you’ll abandon a movie using survival analysis and your own watch history.

<!-- Replace this comment with ![quit-minute demo](docs/demo.gif) once recorded. -->
**Demo GIF** · Coming soon  
**Live demo** · [GitHub Pages placeholder](https://YOUR-USERNAME.github.io/quit-minute/)

## Setup

1. Use Node.js 22 and run `npm ci`.
2. Run `npm run dev`. Enter a title and runtime in **Watch log**, then log the outcome or add the movie to your watchlist. **Try demo data** loads 40 fictional watches and a sample watchlist. Demo edits reset when you exit demo mode or reload.
3. Run `npm test` for the Vitest suite and `npm run build` for the production site.

Watch history and watchlists stay in browser localStorage. The static app ranks unwatched movies on your watchlist using your taste and quit curve.

Log a movie quit in minutes or in hours and minutes. For a TV show, pick the season where you stopped. Both appear in Watch history. The quit curve and recommendations use movie entries.

## Deploy the static app

In GitHub, select **GitHub Actions** under **Settings → Pages**, then run **Deploy quit-minute to Pages**. The default deployment supports manual logging and watchlist recommendations without any API key.

## Optional self-hosted search and posters

The included Node server hosts the app and keeps the TMDB key on your own server. It enables automatic movie and TV search, posters, and TMDB Discover recommendations. Visitors use the same Watch log and need no credentials.

1. On your server, copy `.env.example` to `.env` and set `TMDB_API_KEY` to your [TMDB v3 API key](https://developer.themoviedb.org/docs/getting-started). Keep `.env` out of Git.
2. Run `npm ci`, `npm run build`, and `npm run serve` with Node.js 22.16 or later.
3. Open `http://127.0.0.1:4173`. Set `QUIT_MINUTE_HOST` and `QUIT_MINUTE_PORT` to match your server setup. For a public site, serve it over HTTPS through your reverse proxy.

To keep using GitHub Pages as the frontend with your own backend, set `TMDB_ALLOWED_ORIGIN` on the Node server to your Pages origin, such as `https://YOUR-USERNAME.github.io`. In GitHub, set the Actions repository variable `VITE_TMDB_API_URL` to the HTTPS URL of your server’s `/api/tmdb` route and run the Pages workflow again. Only the endpoint URL goes into the public build.

## Optional accounts and device sync

1. Create a Supabase project and run [the library migration](supabase/migrations/001_library_sync.sql) in its SQL Editor. Signed-in users can read and write their own library entries through row-level security.
2. In **Authentication → URL Configuration**, set **Site URL** to your exact GitHub Pages URL, with the trailing slash. Add the same address to **Redirect URLs**, plus `http://localhost:5173/` for local testing. Enable email sign-in. For sign-ups beyond your project team, [configure custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp).
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as GitHub Actions repository variables and run **Deploy quit-minute to Pages**. For local development, put those same values in `.env`. Use the `sb_publishable_` key from the Supabase project. A secret or service-role key belongs only on a trusted server.
4. Choose **Sign up** to create an account with an email address and password. Open the confirmation link in the same browser, then use **Sign in** on each new device. The app keeps the session in that browser. If you previously used email links to sign in, choose **Forgot password?** for the same email or **Set or change password** from your existing account session.
5. From **Account**, choose **Import from this browser** to add existing device data to your account. The import preserves existing account entries and can be run again when another browser has saved items to add.

### Optional Vercel backend

The Vercel configuration deploys the `/api/tmdb` Node function from this repository. Set `TMDB_API_KEY` as a sensitive Production environment variable on the Vercel project. Set `TMDB_ALLOWED_ORIGIN` to the GitHub Pages origin, for example `https://YOUR-USERNAME.github.io`. After deploying the backend, set the GitHub Actions repository variable `VITE_TMDB_API_URL` to the deployed `/api/tmdb` URL and run **Deploy quit-minute to Pages**. GitHub Pages continues to serve the frontend and watch history stays in the user’s browser.

## How the math works

At each quit minute, Kaplan–Meier multiplies the previous chance of still watching by the fraction of the watches still in progress that make it through that minute. A finish is **right-censored** at the movie’s runtime. It counts as a watch that made it to the end and leaves the risk set there. When quits and finishes share a minute, the quits use the risk set just before those watches leave.

Median survival is the first minute the curve reaches 50%. Greenwood’s formula estimates uncertainty, and the chart shows pointwise 95% log–log confidence intervals. The tests use the [Freireich 6-MP example from an NUS survival analysis chapter](https://cpb-us-w2.wpmucdn.com/blog.nus.edu.sg/dist/a/853/files/2010/12/ch2.pdf#page=2) and check published estimates and standard errors against the [CDC worked tables](https://stacks.cdc.gov/view/cdc/23208/cdc_23208_DS1.pdf#page=277).

**For your taste** ranks unwatched movies mostly by genre preference, with quit risk as a second signal. The taste profile learns from how much of each movie you watched and gives more weight to **Liked it** and **Not for me** reactions. You can add or change reactions in Watch history. With the optional backend, TMDB Discover adds candidates from your top genres and a broader pool.

**Lowest quit risk** ranks by estimated quit risk across each movie’s runtime. Each score blends genre and runtime curves, with smaller groups pulled toward the overall estimate. When a segment lacks follow-up, the overall curve supplies its estimate. For movies longer than the observed history, the app labels the estimate and carries the last observed survival value forward.

## Good first issues

- Add a CSV export for personal watch logs.
- Add a censor mark to the overall curve when a watch finishes.
- Add a sort menu to the watch history.
- Add alternate layouts for the PNG share card.
- Add a plain-language glossary for the chart and recommendation scores.

## Credits and license

This product uses the TMDB API but is not endorsed or certified by TMDB. The app code is [MIT licensed](LICENSE).
