# FeatherWeather

What to wear for the hours you're out. A tiny installable web app (PWA) that reads the hourly forecast for where you are and turns it into an outfit.

Live at **https://dmilin1.github.io/featherweather/**

## Installing it on a phone

- **iPhone (Safari):** open the link → Share button → *Add to Home Screen*.
- **Android (Chrome):** open the link → ⋮ menu → *Install app* (or *Add to Home screen*).

The app also nudges her itself (see [src/lib/install.ts](src/lib/install.ts)): browsers that support `beforeinstallprompt` get an **Add to home screen** button, iOS gets illustrated Share → Add to Home Screen steps (Apple offers no install API), and nothing shows once it's installed or after *Not now*. On iOS, the home-screen app has its own storage separate from Safari, so it's best to install first and set the location inside the installed app.

## How it works

- **Weather:** [Open-Meteo](https://open-meteo.com/) hourly forecast (free, no key). If it stalls or refuses (its free tier rate-limits by IP, which can bite phones behind shared addresses like iCloud Private Relay), the app falls back to the US [National Weather Service](https://www.weather.gov/documentation/services-web-api) ([src/lib/nws.ts](src/lib/nws.ts)); day/night comes from the sun's position and UV is estimated, since NWS doesn't publish them. When both fail, the error screen lists exactly what each service said. Place names come from BigDataCloud's free reverse geocoder; city search uses Open-Meteo's geocoder.
- **Plan:** "Heading out *now* for *8 hours*, mostly *outside* and *on the move*." Each pill is tappable, and tapping an hour in the strip moves the start time.
- **Advice:** fully deterministic, in [src/lib/advice.ts](src/lib/advice.ts) and [src/lib/wardrobe.ts](src/lib/wardrobe.ts).
  1. For each hour, a *felt temperature* = forecast feels-like (already includes wind chill / humidity) + sunshine boost + activity (+6°F moving, −3°F sitting outdoors) + personal setting (±5°F for "I run cold/warm").
  2. Indoors assumes ~70°F, but still dresses her for the trip there and back (and for hot-day AC).
  3. The average felt temperature picks the core outfit; the coldest hour picks the layer and shoes.
  4. Rain, gusts, UV, dew point/humidity, fog, snow, thunderstorms and sunset add swaps, "don't forget" items and tips.
- **Offline:** the last forecast is saved on the device and the app shell is cached by a service worker.

## Developing

```bash
npm install
npm run dev      # http://localhost:5173/featherweather/
npm test         # advice engine tests
npm run build    # production build in dist/
```

Pushing to `main` builds, tests and deploys to GitHub Pages via [.github/workflows/deploy.yml](.github/workflows/deploy.yml).

## Images

All images are made from the sources in [assets/](assets/) by [scripts/generate-assets.mjs](scripts/generate-assets.mjs), which runs automatically before `dev` and `build`. The generated files in `public/icons` and `public/geese` aren't committed.

- `assets/icon.png` becomes the app icons, favicon and the walking goose on the welcome/loading screens.
- `assets/geese/<mood>.png` become the goose illustrations at the top of the advice.

### Replacing the placeholder geese

The files in `assets/geese/` are placeholders. Overwrite each one with a real PNG of the **same name** (square, ideally 1024×1024, **transparent background**) and push. That's it.

| File | Shown when | Goose is… |
|---|---|---|
| `hot.png` | feels 80°F+ | fanning itself with a little paper fan, wearing a tiny sun hat, looking a bit melty but happy |
| `sunny.png` | feels 71–80°F | wearing heart-shaped or round sunglasses, strutting, a small sun nearby |
| `mild.png` | feels 63–71°F | wearing a soft mustard-yellow cardigan, relaxed and content |
| `chilly.png` | feels 46–63°F | in a cozy knit sweater and the red scarf from the icon, a few leaves blowing past |
| `cold.png` | feels below 46°F | bundled in a puffy coat, beanie with a pom-pom and mittens, little puff of breath |
| `rainy.png` | rain likely | in a yellow raincoat with hood, holding a red umbrella, splashing in a puddle |
| `snowy.png` | snow likely | in a beanie and scarf, catching snowflakes on its beak, snow on the ground |

**Base prompt** (attach `assets/icon.png` as a style reference, then add the row's description):

> Flat, soft children's-book illustration of the same plump cream-white goose as the reference: orange beak and webbed feet, closed happy eyes drawn as a small dark-brown arc, peach blush on the cheek, gentle cream-to-beige shading, no outlines. Warm muted palette: cream #FBF1DB, orange #FE8F0C, scarf red #D63328, sage green #86A670. Full body, centered, facing right, plenty of padding around the edges. Transparent background, no text. The goose is: *…*
