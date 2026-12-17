# Wistow temperatures

A one-page website that shows the daily high and low temperatures for Wistow, North Yorkshire, one calendar month at a time. Each reading is paired with the DMC embroidery thread it maps to, for a 2026 temperature embroidery.

It succeeds [ColourBlanketWeb](https://github.com/ianfnelson/ColourBlanketWeb), which did the same job for a crochet blanket until Apple bought DarkSky and quietly turned out the lights.

## What it does

- Opens on the current month, showing every complete day up to and including yesterday (UK time).
- Links back to previous months and forward again, as far as the current month. Any month can be bookmarked as `?month=YYYY-MM`.
- For each day, shows the low and high in °C, each with a swatch of the DMC thread for that temperature band.
- Shows a small two-tone preview of the month at the top: the high in the top half of each cell, the low in the bottom half.
- Includes a collapsible thread key listing all 13 bands.
- Is built for an iPhone in light mode. It respects the Dynamic Island and safe areas, and installs neatly via **Share → Add to Home Screen**.

No backend, no build step, no API keys, no authentication. The browser calls Open-Meteo directly.

## Files

| File | Purpose |
|---|---|
| `index.html` | The entire site: markup, styles and script in one file |
| `apple-touch-icon.png` | 180×180 Home Screen icon (a stripe of the thread colours) |

## Data

Temperatures come from the [Open-Meteo](https://open-meteo.com/) Historical Weather API (`archive-api.open-meteo.com`), requested for 53.812° N, 1.103° W with `timezone=Europe/London`. Open-Meteo snaps this to its nearest grid point, about 4 km east of the village. The figures come from a weather model, not from a thermometer in a Wistow garden, which is plenty accurate for choosing a thread colour.

The archive can lag real time by a few days. Any missing recent days are filled from the forecast API (`api.open-meteo.com`) and marked **provisional** on the page.

The free API is for non-commercial use only, under fair-use limits of roughly 10,000 calls a day. Each page view makes one call, occasionally two, from the visitor's own browser, so the limits are not a practical concern.

Data © Open-Meteo, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The page footer carries the required attribution.

## Thread mapping

The bands are 3 °C wide. Each band includes its lower bound and excludes its upper one, after rounding to one decimal place.

| °C | DMC | Name |
|---|---|---|
| below −3 | 550 | Very Dark Violet |
| −3 to 0 | 820 | Very Dark Royal Blue |
| 0 to 3 | 797 | Royal Blue |
| 3 to 6 | 799 | Medium Delft Blue |
| 6 to 9 | 3325 | Light Baby Blue |
| 9 to 12 | 3766 | Light Peacock Blue |
| 12 to 15 | 959 | Medium Seagreen |
| 15 to 18 | 704 | Bright Chartreuse |
| 18 to 21 | 444 | Dark Lemon |
| 21 to 24 | 972 | Deep Canary |
| 24 to 27 | 741 | Medium Tangerine |
| 27 to 30 | 606 | Bright Orange-Red |
| 30 and above | 816 | Garnet |

The swatch hex values are screen approximations of the DMC shades. Trust the shade card, not the screen.

To change the mapping, edit the `BANDS` array near the top of the script in `index.html`. Each entry has the form `[lowerBound | null, upperBound | null, "DMC number", "Name", "#hex"]`, and a `null` bound means the band has no lower or upper limit. Edit `LAT`, `LON` and `TZ` alongside it if the embroidery ever moves house.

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

Alternatively, move the two site files into a `public/` folder, point `directory` at that, and skip `.assetsignore` entirely.
