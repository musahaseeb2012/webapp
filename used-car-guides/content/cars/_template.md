---
# Copy this file, rename it (for example volkswagen-golf-mk7.md) and fill it in.
# Files whose names start with an underscore are never published.
title: "Make Model Generation: the short verdict"
summary: "One or two sentences on who should buy it and what to watch."
published: 2026-01-31
updated: 2026-01-31
make: Make
model: Model
generation: Generation       # make + model + generation become the web address
years: [2010, 2015]
bodyTypes: [sedan]           # sedan | coupe | wagon | hatchback | suv. The first sets the illustration.
paint: "#1f4e8c"             # placeholder illustration colour
featured: false              # true = homepage feature (five are shown)
order: 99                    # homepage position, lowest first
verdict: "The exact version to look for."
engines:
  - name: "Engine name"
    type: "4-cylinder"       # 4-cylinder | 4-cylinder turbo | 6-cylinder | 6-cylinder turbo or supercharged | 8-cylinder | Hybrid
    years: "2010–2015"
    verdict: best            # best | good | caution | avoid
    note: "Why."
bestYears:
  - { years: "2013–2015", verdict: best, note: "Why." }
issues:
  - title: "Fault name"
    affects: "Which cars"
    severity: moderate       # minor | moderate | serious
    detail: "Symptoms, cause and what to ask."
    repair: [500, 1200]      # sample estimate in dollars; leave out for free recalls
inspect:
  - "Something to check"
  - "Something else to check"
  - "A third thing to check"
pros:
  - "A strength"
cons:
  - "A weakness"
scores: { reliability: 6, maintenance: 6, performance: 6, practicality: 6 }   # editorial, 1 to 10
mpg: { combined: 25, version: "Year and version rated", url: "https://www.fueleconomy.gov/" }   # real EPA rating
fuel: regular                # regular | premium
costs: { price: [5000, 10000], servicing: [400, 800], insurance: [1200, 2000], repairs: [500, 1200] }
# Optional:
# sources:
#   - { label: "What the page confirms", url: "https://example.com" }
# image: { src: /images/my-photo.jpg, alt: "What the photo shows", credit: "Photographer, licence" }
# products:
#   - { name: "Product type", note: "What to look for", url: "https://your-affiliate-link" }
---

## Overview

What the car is like and who it suits.

## Best years and engines

Which versions to choose and why.

## Final recommendation

The exact car you would tell a friend to buy.
