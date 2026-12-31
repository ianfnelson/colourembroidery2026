# Wistow temperatures

A one-page website that shows the daily high and low temperatures for Wistow, North Yorkshire, one calendar month at a time. Each reading is paired with the embroidery thread it maps to, for a 2026 temperature embroidery.

It succeeds [ColourBlanketWeb](https://github.com/ianfnelson/ColourBlanketWeb), which did the same job for a crochet blanket until Apple bought DarkSky and quietly turned out the lights.

## What it does

- Opens on the current month, showing every complete day up to and including yesterday (UK time).
- Links back to previous months and forward again, as far as the current month. Any month can be bookmarked as `?month=YYYY-MM`.
- For each day, shows the low and high in °C, each with a swatch of the thread for that temperature band.
- Shows a small two-tone preview of the month at the top: the high in the top half of each cell, the low in the bottom half.
- Includes a collapsible thread key listing all 27 bands, hot to cold.
- Puts on a small animated greeting on [special days](#special-days).
- Is built for an iPhone in light mode. It respects the Dynamic Island and safe areas, and installs neatly via **Share → Add to Home Screen**.

No backend, no build step, no API keys, no authentication. The browser calls Open-Meteo directly.

## Files

| File | Purpose |
|---|---|
| `index.html` | The whole site apart from the greetings: markup, styles and script in one file |
| `occasions.js` | The greetings for special days, loaded only when one is due |
| `apple-touch-icon.png` | 180×180 Home Screen icon (a stripe of the thread colours) |
| `Wistow-temperature-DMC-mapping.pdf` | A4 sheet of the thread mapping, with a preview of 2026 as stitched |

## Data

Temperatures come from the [Open-Meteo](https://open-meteo.com/) Historical Weather API (`archive-api.open-meteo.com`), requested for 53.812° N, 1.103° W with `timezone=Europe/London`. Open-Meteo snaps this to its nearest grid point, about 4 km east of the village. The figures come from a weather model, not from a thermometer in a Wistow garden, which is plenty accurate for choosing a thread colour.

The archive can lag real time by a few days. Any missing recent days are filled from the forecast API (`api.open-meteo.com`) and marked **provisional** on the page.

The free API is for non-commercial use only, under fair-use limits of roughly 10,000 calls a day. Each page view makes one call, occasionally two, from the visitor's own browser, so the limits are not a practical concern.

Data © Open-Meteo, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The page footer carries the required attribution.

## Thread mapping

The 27 threads were chosen by Jocelyn and are listed here hot to cold. The band boundaries are fitted so that each thread gets roughly equal use over 2026: 724 readings (each day's high and low, 1 January to 28 December), giving each thread between 24 and 30 readings. Readings arrive to one decimal place, and each range below is inclusive at both ends.

| °C | Thread | Name |
|---|---|---|
| 25.0 or above | DMC 606 | Bright Orange-Red |
| 22.7 to 24.9 | DMC 335 | Rose |
| 21.1 to 22.6 | DMC 891 | Dark Carnation |
| 19.3 to 21.0 | DMC 3706 | Medium Melon |
| 17.7 to 19.2 | DMC 608 | Bright Orange |
| 16.6 to 17.6 | DMC 740 | Tangerine |
| 15.3 to 16.5 | DMC 741 | Medium Tangerine |
| 14.3 to 15.2 | DMC 3852 | Very Dark Straw |
| 13.6 to 14.2 | DMC 972 | Deep Canary |
| 12.9 to 13.5 | DMC 973 | Bright Canary |
| 12.3 to 12.8 | DMC 445 | Light Lemon |
| 11.8 to 12.2 | DMC 907 | Light Parrot Green |
| 11.2 to 11.7 | DMC 906 | Medium Parrot Green |
| 10.5 to 11.1 | DMC 701 | Light Christmas Green |
| 9.7 to 10.4 | DMC 3813 | Light Blue Green |
| 8.9 to 9.6 | 7170 (brand unknown) | Dark Turquoise |
| 8.2 to 8.8 | DMC 3844 | Dark Bright Turquoise |
| 7.5 to 8.1 | DMC 3846 | Light Bright Turquoise |
| 6.8 to 7.4 | Anchor 167 | Light Blue |
| 6.2 to 6.7 | DMC 809 | Delft Blue |
| 5.3 to 6.1 | DMC 798 | Dark Delft Blue |
| 4.7 to 5.2 | DMC 995 | Dark Electric Blue |
| 3.6 to 4.6 | DMC 796 | Dark Royal Blue |
| 2.8 to 3.5 | DMC 550 | Very Dark Violet |
| 2.1 to 2.7 | DMC 208 | Very Dark Lavender |
| 0.7 to 2.0 | DMC 211 | Light Lavender |
| 0.6 or below | DMC 3865 | Winter White |

Because the bands give equal use rather than equal width, they are narrow in the middle (about half a degree around 12 °C) and wide at the ends. The swatch hex values are screen approximations; those for 167 and 7170 were sampled from a photo of the skeins. Trust the thread, not the screen.

To change the mapping, edit the `BANDS` array near the top of the script in `index.html`. It is listed cold to hot, and each entry has the form `[lowerBound | null, upperBound | null, "brand", "thread", "name", "#hex"]`. The lower bound is inclusive, the upper bound is exclusive, and `null` means the band is open-ended. Edit `LAT`, `LON` and `TZ` alongside it if the embroidery ever moves house.

## Special days

On these days the page greets Jocelyn, and each greeting does something more when tapped. To see one on any other day, add its name to the address:

| Date | Test with | What happens | When tapped |
|---|---|---|---|
| 14 February | `?occasion=valentine` | A heart cross-stitches itself while others float up the page | The heart sends up more |
| 7 March 2027 | `?occasion=mothersday` | A garden grows along the top of the readings, and a bee visits | The garden grows another flower |
| 23 April | `?occasion=anniversary` | Two threads twist together and tie themselves into interlocking rings | The rings tie themselves again |
| 24 August | `?occasion=birthday` | Bunting with her name, a cake and thread confetti | The candles blow out, then relight |
| 25 November 2027 | `?occasion=thanksgiving` | A turkey struts in and fans a tail of all 27 threads | The turkey has more to say |
| 25 December | `?occasion=christmas` | A festive band stitches itself while snow falls | The reindeer jump |
| 31 December | `?occasion=newyear` | Fireworks over the village, ending with the new year in lights | The sky launches a firework |

Add `&month=YYYY-MM` to see a greeting with another month's readings, such as `?occasion=birthday&month=2026-08`.

The greeting appears on the current month only. Anything that crosses the readings ignores taps and clears itself away within about 20 seconds. If the iPhone's **Reduce Motion** setting is on, the scenes appear without moving.

The wording is at the top of `occasions.js`. The dates are in `OCCASIONS` in `index.html`. Mother's Day and Thanksgiving move, so they need a new line for each year after 2027.

## Running locally

Any static file server will do:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly from disk also works in most browsers.

## Deploying to Cloudflare Workers

Serve the repository as Workers static assets. Add a `wrangler.jsonc`:

```jsonc
{
  "name": "wistow-temps",
  "compatibility_date": "2026-12-01",
  "assets": { "directory": "." }
}
```

Add a `.assetsignore` file so that only the site files are published:

```
README.md
wrangler.jsonc
.git
.github
.assetsignore
```

Then deploy:

```sh
npx wrangler deploy
```

Alternatively, move `index.html`, `occasions.js` and `apple-touch-icon.png` into a `public/` folder, point `directory` at that, and skip `.assetsignore` entirely.
