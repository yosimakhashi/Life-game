# Color Match — project brief

Use this to get another assistant up to speed on the Color Match app.

## What it is
A mobile-first web app that helps me pick clothing colors that go together, both for outfits I own and for things to buy.

- **Live URL (GitHub Pages):** https://yosimakhashi.github.io/Life-game/color-match/
- **Repo:** `yosimakhashi/Life-game` (GitHub), default branch `main`
- **Folder:** `color-match/`
  - `index.html`: the whole app (HTML + CSS + JavaScript in one file, about 980 lines, no build step, no libraries)
  - `manifest.webmanifest` + `icon.svg`: so it can be added to the phone home screen
- The repo holds many small standalone apps, each in its own folder. They don't share code.
- Workflow so far: work on a branch, open a pull request into `main`, merge it. GitHub Pages then serves `main`.

## Features (4 tabs in a bottom bar)
1. **Match**: choose what I have (Shirt / T-shirt / Pants / Jeans / Shorts) and its color, then choose what to pair it with. A color picker for the paired piece starts on the best match. A drawn outfit preview shows the score, verdict, reason and a shoe tip. Below that, every color is listed in groups: Perfect / Good / Okay / Avoid.
2. **Random**: shuffles a good outfit. Filters: top type, bottom type, style (Safe ≥85, Bold 60–89 with more color, Surprise ≥60). "Keep top" and "Keep bottom" locks. An option uses only clothes from my wardrobe. A ♡ button saves the outfit.
3. **Check**: pick a top and a bottom to get an instant score out of 100, plus better swaps when the score is under 85, and a quick guide showing each top color with its best bottom colors.
4. **Wardrobe**: add owned items (type + color). It shows outfits I can wear now (best owned pairs ≥70), the best things to buy next (colors that score ≥85 with the most owned items of the other part) and saved outfits.

Every color picker has preset swatches, a "+" button for any custom color, and a 📷 button: take or choose a photo, tap the cloth, and it reads the color from a small patch there (the darkest and lightest quarter of pixels are dropped to ignore shadows and stitches). You can use the exact color or the closest preset.

**Occasion bar** (in the header): Any / Casual / Office / Wedding. It changes scores everywhere. For example, office lowers t-shirts, jeans, shorts, bright tops and colored bottoms; wedding raises kurtas and rich colors. Stored as `store.occasion`.

**Garments:** tops are shirt, t-shirt and kurta; bottoms are pants, jeans, shorts and pajama. Kurta + white or cream pajama is a classic pair; kurta + shorts and shirt or t-shirt + pajama are capped low.

**Backup** (Wardrobe tab): export the wardrobe, saved outfits and occasion as JSON (share sheet on phones, download elsewhere) and import it back. Importing merges and never deletes.

## How the code is organised (`index.html` `<script>`)
| Section | What's there |
|---|---|
| `COLORS` | 38 named colors `{id, name, hex, n}`. `n: 1` = neutral. Denim variants use `like: '<id>'` to borrow another color's matching rules |
| `TYPES` | shirt, tshirt, kurta (part `top`); pants, jeans, shorts, pajama (part `bottom`) |
| `PALETTE` | which colors each garment offers: `top` (all except denim), `pants`, `jeans` (21), `shorts` (22), `pajama` (14) |
| `CLASSIC` | hand-picked pairs that always look good (works both ways) → score at least 88 |
| `AVOID` | known clashes with a reason text → score at most 34 |
| `info(hex)` | turns any hex into hsl, the nearest named color (if close), neutral flag and display name |
| `base(A,B)` | color-theory score: neutral/neutral, neutral/color, then by hue difference (tonal, neighbouring, clashing, opposite), plus lightness contrast and a penalty when both colors are loud |
| `score(topHex, bottomHex, topType, bottomType)` | base score, then the CLASSIC/AVOID overrides, then `adjust()` (garment and occasion rules, only when types are given), returning `{s, why, v:verdict, top, bottom}` |
| `openPhoto / samplePhoto` | the photo color picker overlay (`#photo`) |
| `exportBackup / importBackup` | JSON backup |
| `verdict(s)` | ≥85 Perfect, ≥70 Good, ≥50 Okay/bold, else Avoid |
| `shoesFor()` | shoe tip based on the bottom color |
| `figure()` | draws the outfit as SVG (shirt has collar and buttons; t-shirt shows arms; pants / jeans with stitching / shorts with legs showing) |
| `picker()` | color swatch picker component; `.set(type, hex)` updates it in place |
| `seg()` | segmented button control |
| Tabs | `initMatch/renderMatch` (state `M`), `initRandom/roll` (`R`), `initCheck/renderCheck/renderGuide` (`K`), `initWardrobe/renderWardrobe` (`W`) |

**Storage:** `localStorage` key `colormatch.v1` = `{ wardrobe: [{id, type, hex}], saved: [{topType, topHex, bottomType, bottomHex}], occasion, lastBackup }`. Data stays on the device only.

**Style:** CSS variables in `:root` with automatic light and dark mode, plain ES5 JavaScript in one IIFE, no frameworks. Other apps in the repo use the same approach.

## How to test
Open `color-match/index.html` straight in a browser, or serve the repo folder with `python3 -m http.server`. There's no build step and there are no tests.

## Done
- Camera color pick, JSON backup and restore, kurta + pajama, occasion filter, link on the hub page (`index.html`)

## Ideas for next steps
- Layers: jacket, blazer, hoodie, then 3-piece scoring (top + layer + bottom)
- Shoes as an item you can choose
- Skin-tone advice (which colors suit me)
- More occasions (gym, date, festival)
