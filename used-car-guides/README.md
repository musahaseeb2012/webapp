# Second Owner

A website of used car buying guides and DIY maintenance guides, built with Next.js (App Router), TypeScript and Tailwind CSS. Guides are Markdown files. There is no database.

"Second Owner" is a working name. Change it in `src/lib/site.ts`.

## Run it

You need Node.js 20.9 or newer.

```bash
cd used-car-guides
npm install
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server. Edits to guides show after a refresh. |
| `npm run build` | Production build. Also checks every guide. |
| `npm start` | Serves the production build. |
| `npm run check` | Type check and lint. |

## Add a buying guide

1. Copy `content/cars/_template.md` to a new name, such as `content/cars/volkswagen-golf-mk7.md`.
2. Fill in the fields between the `---` lines. The template explains each one.
3. Write the three required sections: `## Overview`, `## Best years and engines` and `## Final recommendation`. Any other `## Heading` you add becomes its own section.
4. Save. The guide now appears in the listings, filters, comparison, costs page, search and sitemap.

`make`, `model` and `generation` form the address: `/guides/volkswagen/golf/mk7`. A new brand gets its own page automatically.

The common issues, inspection list, costs, and pros and cons come from the fields at the top, so every guide keeps the same layout.

## The model list

`content/models.json` lists every brand and model on `/models`, with runs of US model years. To add one, add a line:

```json
{ "name": "Camry", "body": "car", "years": [[1990, 2027]] }
```

`body` is `car`, `suv`, `pickup` or `van`. Add `"electric": true` for battery cars. For a new year, raise `LAST_YEAR` in `src/lib/model-row.ts`. A model links to its full guide automatically when the brand and model names match.

The list is based on NHTSA vehicle records (US public domain) as compiled in [@meterapp/vehicle-db](https://github.com/MeterApp/vehicle-db) (CC BY 4.0, MeterApp and contributors). It was then changed: variants grouped, trucks and non-US names removed, and wrong end years corrected by hand.

## Add a DIY guide

1. Copy `content/diy/_template.md`. The file name becomes the address: `content/diy/wiper-blades.md` is `/diy/wiper-blades`.
2. Fill in the tools, parts, difficulty, time and safety fields.
3. Write `## Steps`, with one `### Step title` per step, and `## When to call a professional`.
4. List matching cars in `relatedCars` by file name without `.md`. The guide then appears on those car pages.

If a field is missing or misspelled, the build stops and names the file and the field.

## Replace sample data before launch

- **Prices, servicing, insurance, repair costs and scores are sample estimates.** The site labels them that way. Replace them with researched figures, then update `src/app/about/page.tsx` and `src/components/estimate-note.tsx`.
- **Fuel economy** figures are EPA combined ratings for one named version, each linked to fueleconomy.gov.
- **Known faults and recalls** were checked against the sources listed in each guide. Some of those are forums and specialist blogs. Have someone who knows the car review a guide before you rely on it.

## Pictures

Cars without a photo use an original illustration drawn by `src/lib/car-art.ts` from the guide's `bodyTypes` and `paint`. These are placeholders for a body style, not a specific model.

To use a photo you have the rights to, put it in `public/images/` and add this to the guide:

```yaml
image: { src: /images/golf.jpg, alt: "Blue Golf parked by the sea", credit: "Jane Doe, CC BY 4.0" }
```

The credit appears under the picture. Landscape photos at least 1920 pixels wide work best.

## Settings

Copy `.env.example` to `.env.local`. Rebuild after changing any of these.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Your public address. **Set this before you publish**: canonical links, the sitemap and social cards use it. |
| `NEXT_PUBLIC_NEWSLETTER_ENDPOINT` | Address that accepts a POST with JSON `{ "email": "..." }`. Until it is set, the form says sign-up is not open and sends nothing. |
| `NEXT_PUBLIC_ADS_ENABLED` | `true` shows the ad positions. Off by default. |

**Affiliate links.** Add `url` to an item in a guide's `products` list. A "Check price" button and the disclosure then appear, and the link is marked `sponsored nofollow`. Without a `url`, the item reads as plain advice.

**Ads.** Positions are placed with `<AdSlot id="..." />`. Put your network's tag in `src/components/ad-slot.tsx`.

## Where things are

```
content/cars, content/diy   The guides
content/models.json         Every brand and model, with years
src/app                     Pages, sitemap, robots, social image
src/components              Reusable interface parts
src/lib/schema.ts           Fields a guide can have
src/lib/content.ts          Reads and checks the Markdown
src/lib/site.ts             Name, navigation, fuel defaults
src/app/globals.css         Colors, type and shared styles
```

## Deploy

Any host that runs Next.js works. On Vercel, set the root directory to `used-car-guides`.

Fonts are Archivo and Source Serif 4, bundled under the SIL Open Font License (see `src/fonts`).
