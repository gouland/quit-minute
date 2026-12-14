# quit-minute

Predict when you’ll abandon a movie using survival analysis and your own watch history.

<!-- Replace this comment with ![quit-minute demo](docs/demo.gif) once recorded. -->
**Demo GIF** · Coming soon  
**Live demo** · [GitHub Pages placeholder](https://YOUR-USERNAME.github.io/quit-minute/)

## Setup

1. Use Node.js 22 and run `npm ci`.
2. Copy `.env.example` to `.env` and set `VITE_TMDB_API_KEY` to your [TMDB v3 API key](https://developer.themoviedb.org/docs/getting-started).
3. Run `npm run dev`. Choose **Try demo data** to explore 40 fictional watches and sample recommendations without a key. Demo edits reset when you exit demo mode or reload.
4. Run `npm test` for the Vitest suite and `npm run build` for the production site.

The app runs in the browser and saves personal watch logs to localStorage. On the hosted site, open **Watch log → Connect TMDB** with a v3 API key. **Remember this browser** saves the key on this browser profile until you disconnect or clear site data. Uncheck it for a tab-only connection. Demo data works without a key. Keep `.env` out of Git and leave the Pages build key unset. Vite bundles any `VITE_TMDB_API_KEY` provided during the build into the public JavaScript.

Log a movie quit in minutes or in hours and minutes. For a TV show, pick the season where you stopped. Both appear in Watch history. The quit curve and recommendations use movie entries.

To deploy on GitHub Pages, select **GitHub Actions** under **Settings → Pages** and push to `main`. The workflow tests, builds, and deploys the site.

## How the math works

At each quit minute, Kaplan–Meier multiplies the previous chance of still watching by the fraction of the watches still in progress that make it through that minute. A finish is **right-censored** at the movie’s runtime. It counts as a watch that made it to the end and leaves the risk set there. When quits and finishes share a minute, the quits use the risk set just before those watches leave.

Median survival is the first minute the curve reaches 50%. Greenwood’s formula estimates uncertainty, and the chart shows pointwise 95% log–log confidence intervals. The tests use the [Freireich 6-MP example from an NUS survival analysis chapter](https://cpb-us-w2.wpmucdn.com/blog.nus.edu.sg/dist/a/853/files/2010/12/ch2.pdf#page=2) and check published estimates and standard errors against the [CDC worked tables](https://stacks.cdc.gov/view/cdc/23208/cdc_23208_DS1.pdf#page=277).

**For your taste** ranks unwatched movies mostly by genre preference, with quit risk as a second signal. The taste profile learns from how much of each movie you watched and gives more weight to **Liked it** and **Not for me** reactions. You can add or change reactions in Watch history. TMDB Discover uses your top genres as filters and also samples a broader pool.

**Lowest quit risk** ranks by estimated quit risk across each movie’s runtime. Each score blends genre and runtime curves, with smaller groups pulled toward the overall estimate. When a segment lacks follow-up, the overall curve supplies its estimate. For movies longer than the observed history, the app labels the estimate and carries the last observed survival value forward.

## Good first issues

- Add a CSV export for personal watch logs.
- Add a censor mark to the overall curve when a watch finishes.
- Add a sort menu to the watch history.
- Add alternate layouts for the PNG share card.
- Add a plain-language glossary for the chart and recommendation scores.

## Credits and license

This product uses the TMDB API but is not endorsed or certified by TMDB. The app code is [MIT licensed](LICENSE).
