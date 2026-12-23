# Falcore Rides — website

A single-page site for the Falcore Rides mobile detailing business, with an
animated 3D hero built on top of the logo.

```
falcore-rides/
├── index.html          all the copy, the prices, the contact details
├── css/styles.css      colours, layout, animations
├── js/scene.js         the 3D hero (three.js)
├── js/site.js          menu, scroll reveals, card tilt, booking form
├── assets/             the logo (background removed, web-sized)
├── vendor/three/       three.js, vendored — no CDN, works offline
├── bump-cache.js           re-stamps css/js URLs so browsers refetch them
├── build-single-file.js            bundles everything into one .html
├── falcore-rides-standalone.html  ← generated, don't edit by hand
│
├── admin.html              your bookings dashboard (sign-in required)
├── css/admin.css           dashboard styles
├── js/admin.js             sign-in + reading and updating bookings
│
├── js/firebase-config.js   your Firebase project id and web API key
├── firebase.json           hosting, rules and functions settings
├── firestore.rules         who may write bookings, and who may read them
├── test-rules.sh           checks those rules locally, no login needed
├── firestore.indexes.json  empty; Firestore wants the file to exist
├── .firebaserc             which Firebase project to deploy to
└── functions/              optional: emails you when a booking arrives
```

## Where it's live

| | |
| --- | --- |
| Site | <https://musahaseeb2012.github.io/webapp/falcore-rides/> |
| Bookings dashboard | <https://musahaseeb2012.github.io/webapp/falcore-rides/admin.html> |

Served by GitHub Pages from the `claude/spotless-rides-3d-site-j3v62r` branch,
so every push to it republishes automatically — there's nothing to run.

Firebase Hosting is set up too but not deployed; that route would give the
shorter `car-detail-business.web.app` address and would also push the Firestore
rules on every deploy. See **Deploying from a phone or tablet** below.

## Where the site actually lives

**<https://falcorerides.com>** — Cloudflare Pages, project `falcore-rides-git`,
deploying from this repo's branch `claude/spotless-rides-3d-site-j3v62r`, build
output directory `falcore-rides`, no build command.

Pushing to that branch deploys the site. There is nothing to upload.

The dashboard is at **/admin** — Cloudflare serves `admin.html` at that path and
redirects the `.html` form to it, so link to `/admin`.

### How it got there, and what to avoid

Two earlier projects are left on the account and serve nothing:

- `falcore-rides-website-v1` — the original upload-only project. It held the
  domain until the move. Uploading a zip here is what used to publish the site.
- `falcore-rides` — created by mistake, empty.

Deploying by hand meant uploading a zip whose **contents** sit at the top level.
A zip with everything inside a `falcore-rides/` folder publishes the homepage at
`/falcore-rides/` and leaves the root empty — which looks exactly like the
domain being broken. The Git connection removes that trap entirely.

The custom domain is a CNAME on `falcorerides.com` pointing at
`falcore-rides-git.pages.dev`, proxied. If the domain is ever moved to another
Pages project, that record has to move with it, or the domain answers 522.

## Publishing on Cloudflare Pages (manual upload — no longer needed)

Cloudflare deploys straight from GitHub, so this is all done in a browser, and
unlike GitHub Pages it honours the `_headers` file — which is what finally
stops a stale page being served after a change goes out.

**1.** Sign in at <https://dash.cloudflare.com> (free account is enough) →
**Workers & Pages** → **Create** → **Pages** → **Connect to Git**.

**2.** Authorise GitHub and pick `musahaseeb2012/webapp`.

**3.** Set these, and nothing else:

| Setting | Value |
| --- | --- |
| Production branch | `claude/spotless-rides-3d-site-j3v62r` |
| Framework preset | **None** |
| Build command | *leave empty* |
| Build output directory | `falcore-rides` |

There's no build step — these are plain files. A build command would only give
Cloudflare something to fail at.

**4.** Save and Deploy. About a minute, then the site is at
`https://<project-name>.pages.dev`.

Every push to the branch redeploys on its own, same as GitHub Pages did.

### A domain of your own

Pages → your project → **Custom domains** → Set up a domain. If you buy
`falcorerides.com` through Cloudflare the DNS is wired up for you; bought
elsewhere, Cloudflare tells you which records to change. The certificate is
free and automatic either way.

Worth knowing: the same domain can carry your email. That's the address already
on the site (`musa@falcorerides.com`), which needs a mailbox behind it before
it receives anything.

### What about GitHub Pages?

Leave it on if you like — two addresses serving the same files does no harm,
and it's a fallback. Just remember the GitHub one still has the caching
weakness, so treat the Cloudflare address as the real one and give that out.

## A note on Safari and caching

Two layers, and they bite differently:

- **CSS and JS** carry a `?v=` stamp — run `node bump-cache.js` after editing
  either, and the browser refetches.
- **The HTML itself** can't be versioned the same way, since its URL is the
  page's address. It now carries no-cache meta tags, which helps but isn't
  binding: the server's own headers outrank them, and GitHub Pages doesn't let
  you set headers.

So if a change is live but you're still seeing the old page, open the URL with
anything appended — `?fresh=1` — which is a different address as far as the
cache is concerned. A page added to an iPad Home Screen caches hardest of all;
deleting and re-adding the icon clears it.

Firebase Hosting fixes this properly: `firebase.json` already sets
`max-age=0, must-revalidate` on HTML, and those are real response headers.

## After editing CSS or JS: bump the cache

```bash
node bump-cache.js
```

Safari — especially a page added to an iPad Home Screen — will keep serving a
stylesheet or script it fetched days ago while happily taking the new HTML. The
result is markup and behaviour that disagree: a button that's in the page but
never lights up, a style that doesn't apply, a feature that deployed but stayed
invisible.

This stamps a fresh `?v=` on every local `css/` and `js/` reference. A changed
URL is a different file as far as the cache is concerned, so the browser
refetches. Run it after any CSS or JS edit, before committing.

`vendor/` is left alone on purpose — three.js is pinned and never changes, so it
may as well stay cached.

## Running it

It's a plain static site — no build step, no npm install.

```bash
cd falcore-rides
python3 -m http.server 8000
# then open http://localhost:8000
```

You need a local server rather than double-clicking `index.html`, because the
3D scene loads as an ES module and browsers block modules on `file://`.

To publish, see **Firebase** below — or upload the whole `falcore-rides`
folder to any static host (Netlify, Cloudflare Pages, GitHub Pages, plain
shared hosting); it's just files.

## The one-file version

`falcore-rides-standalone.html` is the entire site — markup, CSS, JavaScript,
three.js and the logo — inlined into a single file with no external requests.
Handy for emailing it to someone, hosting somewhere that can't do folders, or
opening it straight off a USB stick. Unlike the multi-file version it also
works by double-clicking, with no server.

It's generated, so don't edit it directly. Edit the real files, then:

```bash
node build-single-file.js
```

Skip it entirely if you're only ever deploying the folder.

It bundles the main page only. The dashboard needs Firebase to be reachable
anyway, so there's nothing a single-file copy of it could do offline.

## Firebase

Two things: the site is hosted on Firebase Hosting, and booking requests are
saved to a Firestore database instead of depending on the visitor's email app.

Everything is scaffolded. What's left needs your Google account, so it has to
be you.

### One-time setup

**1. Make a project** at <https://console.firebase.google.com> — call it
whatever you like. Note the **project ID** (it's under the name, something
like `falcore-rides-4d21`).

**2. Register a web app** inside it: ⚙ Project settings → General → "Your
apps" → the `</>` icon. Firebase shows you a config block; you need one value
from it, `apiKey`.

**3. Create the database**: Build → Firestore Database → Create database →
**production mode** (the rules in this repo replace the defaults) → pick a
region close to your customers.

**4. Fill in `js/firebase-config.js`** with the project ID and API key.

**5. Install the CLI and sign in:**

```bash
npm install -g firebase-tools
firebase login
```

**6. Point the repo at your project:**

```bash
firebase use --add
```

Pick your project from the list and it writes `.firebaserc` for you. (That
file ships with an empty project list on purpose — a placeholder ID in there
makes the CLI fail with a confusing "Invalid project id" before you can even
log in.)

### Deploying from a phone or tablet

`.github/workflows/deploy-falcore.yml` makes GitHub run the deploy, so no
computer is needed. Set it up once, in a browser:

**1. Get a service account key.** Firebase console → ⚙ Project settings →
**Service accounts** → **Generate new private key**. A `.json` file downloads.
Open it and copy everything, including the outer `{` and `}`.

**2. Give it to GitHub.** Your repo → Settings → Secrets and variables →
Actions → **New repository secret**. Name it exactly:

```
FIREBASE_SERVICE_ACCOUNT
```

Paste the JSON as the value and save.

**3. Run it.** Actions tab → **Deploy Falcore Rides** → **Run workflow**. It
takes about a minute and prints the two links when it finishes. After this,
every push to the branch deploys on its own.

> That key is a real secret, unlike the web API key in `firebase-config.js`.
> It grants admin access to the project. GitHub encrypts repository secrets
> and masks them in logs — but never paste it into a file in the repo, an
> issue, or a chat. If it leaks, revoke it in the same Service accounts screen.

### Deploying from a computer

From inside the `falcore-rides` folder:

```bash
firebase deploy
```

That publishes the site and the database rules together. Your site is then at
`https://YOUR_PROJECT_ID.web.app`. Deploy one piece at a time with
`firebase deploy --only hosting` or `--only firestore:rules`.

Re-run `firebase deploy` after any edit. There's no build step.

A domain you own can be attached under Hosting → Add custom domain; Firebase
issues the SSL certificate for free.

### Your bookings dashboard

`admin.html` is a private page listing every request: name, tap-to-call phone
number, vehicle, size, service and notes. You can mark a job done or delete it.
It lives at `/admin.html` on your site — bookmark it.

Three things make it work, and it stays empty until all three are true:

**1. Create your login.** Firebase console → Authentication → Sign-in method →
enable **Email/Password**. Then Users → Add user, with the email and password
you want to sign in with.

**2. Verify that email.** The rules require a verified address, so a typo can't
quietly become an account — and an account created by hand in the console starts
out unverified. The dashboard handles this: sign in and, if the address isn't
confirmed yet, it says so and offers a button that emails you a link. Open the
link, sign out, sign back in.

**3. Name yourself in the rules.** `firestore.rules` currently allows two
addresses: `musa@falcorerides.com` and `musa.haseeb2012@gmail.com`. Two on
purpose — swapping to a single new address locks you out of your own dashboard
if that mailbox can't receive the verification link. Once the new one is signed
in and showing bookings, delete the gmail line. Then deploy:

```bash
firebase deploy --only firestore:rules
```

Until then the dashboard shows a permission error that repeats these steps back
to you, with your address already filled in.

> **Why an email list and not just "is signed in"?**
> Firebase's email/password provider lets anyone register an account against
> your project straight from a browser. `request.auth != null` would therefore
> mean *anyone who signs up*, not *you*. Naming the address is the difference
> between a private dashboard and a public one.

Signing in keeps you signed in — the browser holds a refresh token and renews
in the background, so you're not typing a password every hour. "Sign out"
clears it.

The Firebase console works too, if you'd rather read raw documents.

### Testing the rules before you publish them

`./test-rules.sh` runs firestore.rules against the Firestore emulator on your
own machine — no Firebase login, and it never touches the real database. It
needs the CLI and Java.

```
Anyone may submit a booking
  ✓ valid booking accepted             200
  ✓ missing phone rejected             403
  ✓ extra field rejected               403
  ✓ oversized notes rejected           403

Only the owner may read them
  ✓ owner, verified email              200
  ✓ owner, unverified email            403
  ✓ stranger who signed up             403
  ✓ nobody signed in                   403
```

Run it after any edit to the rules. Two failures are easy to ship by accident
and hard to notice: rules that reject every booking, and rules that let the
world read your customers' phone numbers. A rules file that fails to *compile*
is the sneakiest of the three — Firestore then denies everything, and the site
looks broken for reasons nothing else explains.

That last one is not hypothetical. `d.service is string` doesn't compile:
`service` is a keyword in the rules language, as in the `service
cloud.firestore` block at the top of the file. `d.size` has the same problem
against Map's built-in `size()`. Both need bracket notation — `d['service']`,
`d['size']` — and the compiler's error points at `is`, several characters past
the actual cause.

### Getting told about new bookings

**On the dashboard.** Tap **🔔 Alerts off** in the top bar to turn them on.
The page checks every 45 seconds while it's actually in front of you, checks
again the instant you return to it from another tab or app, and compares
against what you'd already seen when you open it — so a booking that came in overnight is
flagged the next time you look, not silently absorbed into the list. When one
is new to you:

- a banner appears at the top of the board
- the new card is outlined in yellow
- the tab title shows a count — `(1) Bookings — Falcore Rides`
- a system notification pops up
- a short chime plays

Returning to the tab clears all of it. The setting is remembered per browser.

The honest limit: **a web page can only interrupt you while it is open.**
There is no server here pushing to a closed browser. With the dashboard open
you get the alert as it happens; with it closed you get it the moment you next
open the dashboard. What no amount of page code can do is buzz your phone while
nothing is running — that needs a server, which means Cloud Functions and the
Blaze plan (see below).

On iPhone and iPad, Safari only offers notification permission to sites added
to the Home Screen (Share → Add to Home Screen). Without that you still get the
banner, the highlight, the title count and the chime — just not the system
popup.

Polling costs about 1,900 Firestore reads a day if you leave it open all day,
against a free allowance of 50,000.

### Getting emailed about new bookings

This is the only notification that reaches you with everything closed. A Cloud
Function emails you the moment a booking lands.

**Needs the Blaze plan.** Cloud Functions aren't on the free Spark plan. Your
volume sits inside the monthly free allowance, so the realistic bill is nothing
— but Google wants a card on file. Everything else here runs on Spark.

All of it can be done in a browser; the GitHub Actions workflow runs the
deploy, so no terminal is needed.

**1. Switch on Blaze.** Firebase console → ⚙ → Usage and billing → Details &
settings → Modify plan → Blaze. Set a budget alert while you're there.

**2. Make a Gmail App Password.** Your normal password won't work, and
shouldn't — an app password can be revoked on its own. Google account →
Security → 2-Step Verification (turn it on if it isn't) → App passwords →
create one, and copy the 16 characters.

**3. Add these GitHub repository secrets** (repo → Settings → Secrets and
variables → Actions → New repository secret):

| Secret | Value |
| --- | --- |
| `SMTP_USER` | the Gmail address that sends the alerts |
| `SMTP_PASS` | the 16-character app password |
| `ALERT_TO` | where alerts should land (can be the same address) |
| `SMTP_HOST` | optional — defaults to `smtp.gmail.com` |
| `SMTP_PORT` | optional — defaults to `465` |

Plus `FIREBASE_SERVICE_ACCOUNT`, if it isn't set already (see **Deploying from
a phone or tablet** above).

**4. Run the workflow.** Actions tab → Deploy Falcore Rides → Run workflow.

It copies those values into Google's Secret Manager and deploys the function.
They never touch the repo. If the three email secrets aren't all set, the step
is skipped and hosting still deploys — so this can't break the site.

**If the deploy fails on the function's region**, your Firestore database isn't
in `us-central1`. Check Firebase console → Firestore Database → the location
shown near the top, and set the same value in the `region` line of
`functions/index.js`. A Firestore trigger has to live where its database does.

### Replacing the logo### Replacing the logo

Two files carry the badge, and everything on the site points at those two
filenames — swap them and nothing else needs editing:

- `assets/logo.png` — 1200px wide, used in the hero, the story panel and the
  footer
- `assets/logo-512.png` — the same artwork at 512px, used in the nav bar, the
  loading screen and the browser tab icon

Export new artwork as a transparent PNG. If yours has a solid background,
knock it out first — a flat colour behind the badge shows up as a rectangle
against the dark page.

### Colours

All of them are CSS variables at the top of `css/styles.css`, pulled off the
logo. Change `--yellow`, `--lime`, `--green` and the whole site follows.

## The booking form

Submissions go to Firestore (see **Firebase** above), and fall back to opening
the visitor's email app whenever that isn't possible. The submit handler near
the bottom of `js/site.js` is the whole of it — swap it if you'd rather use a
form service instead.

## The 3D hero

`js/scene.js` builds the whole scene in code — a reflective floor, two neon
rings orbiting the badge, rising soap bubbles and drifting sparkles. There are
no model or texture files to load.

It degrades on purpose:

- **No WebGL** (old browser, GPU blocklisted) — the canvas stays empty and the
  CSS hero carries the page on its own.
- **Phones and low-power machines** skip the planar reflection, run a cheaper
  bloom and render fewer bubbles.
- **`prefers-reduced-motion`** stops the camera drift and every CSS animation.
- **Offscreen or backgrounded** — rendering pauses entirely, so it isn't
  burning battery while someone reads the prices.

`vendor/three/` is three.js r169 (MIT, license included), vendored so the site
has zero external requests: nothing to break if a CDN goes down, and it works
on a laptop with no internet.
