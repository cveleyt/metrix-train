# MetriX Train

Personal gym and nutrition PWA for Android Chrome. Owner and only tester: Elie.
Live: https://cveleyt.github.io/metrix-train/ (GitHub Pages, branch main, root).
Cloud sync: Supabase (`sync.js`, schema in `supabase/schema.sql`).

## Owner rules (always)
- Never use em dashes, in app text, code comments, commits or replies.
- Status is shown with text tags (MET, LOW, NEW BEST), never color alone. Avoid telling items apart by red versus green.
- One design, Stack, always dark (his decision, 2026-12-26). No other looks and no light mode.
- One-tap set logging stays. Do not add steps to logging a set.
- Show a sample (drawing or mockup) and get approval before changing the live app's design. Bug fixes from screenshots ship right away.
- Feature ideas from the owner: analyze them briefly first (critic, reverse engineer, expert, opportunity, system, strategy), then advise. Short and candid.
- Keep replies short. Do not tell him to wait before updating after a push.
- Each user enters their own Gemini key on their own phone. Keys never go in chat, repo or database.

## How the code works
- Vanilla JS, no build step, no framework. Classic scripts sharing one global scope, loaded by `index.html` with `?v=<VERSION>` in this order:
  program.js, users.js, sync.js, js-core.js, js-native.js, js-shell.js, js-today.js, js-workout.js, js-history.js, js-me.js, js-extras.js, js-notes.js, js-daily.js, js-usage.js, js-program.js, js-home.js, js-stack.js, js-stack-pages.js, js-stack-food.js, js-stack-shake.js, js-stack-pills.js, js-stack-coach.js, js-stack-plan.js, js-stack-console.js, js-stack-colors.js, js-stack-widgets.js, js-actions.js, js-boot.js.
- `js-core.js`: `VERSION`, `CHANGELOG` (newest first, shown as "what's new"), storage, text size, `sideConv`, `prevFor`, `suggest`, `reloadData` (called by sync after a pull).
- One design since 3.52.0: Stack. Classic, Carbon, Dusk, Horizon, light mode and the old screens (`views.*`) are gone from the code; the last version that has them is commit 432a802 (3.51.1). `settings.look`, `theme`, `cs` and `home` stay in people's data, unread and never erased, so going back stays possible. `js-home.js`, `js-today.js`, `js-me.js` and `js-history.js` now only hold helpers that Stack uses.
- Android app: `apk/` is a thin Capacitor shell that loads the live site, so web releases reach it without a new APK. `js-native.js` (`NX`) is the page side, `MetrixPlugin.kt` and `RestAlarm.kt` the native side. `NX.on` is false in a browser: keep every native call behind it. Automatic steps and sleep also write `as` and `al` in `daily[day]`; Health Connect always wins over a typed number (`NX.hold` runs in `saveDaily`); typed numbers stay only on days it has nothing for.
- Stack draws the app itself in a shadow root (styles in `stack.css`), so its classes never meet the page (sign in, first password, what's new, asking for AI: these pop-ups are in `index.html`). It opens for everyone who is signed in, new users too. `SX` is the shared object; each file adds a function to `SX.parts`, run once when Stack is first shown. `go(view)` becomes `SX.route`, `render()` becomes `SX.paint`, `toast` becomes `SX.toast`. Nothing keeps its own copy of the data.
  - `js-stack.js`: home (widgets in `settings.top`, boards gym and rest, over the three slabs: train, food, supplements), the workout with its gym objects, food plates and bin, the back button. `js-stack-pages.js`: all pages in `SX.PG` (id: title, family, html), button handlers in `SX.DO` (`data-do`), links `data-pg`, switches `TG`, choices `SG`, rulers `RU`. `js-stack-food.js`: the text box (`SX.tell`), food, voice, photo, barcode, supplements. `js-stack-coach.js`: "What is different today?".
  - Colors: black page, one color per workout. Flat, no 3D buttons, no blue and white. The background is the filled rings.
  - Food is deleted only by a real long press and the bin (or Delete on its page). A swipe never deletes.
  - Coach: the AI only turns words into facts, fixed rules change the workout, today only. A lift made lighter is saved with `adj` and never sets the next weights (`prevFor` skips it). What was said is in `settings.fx`.
  - Bar: `barOf(name)` in js-core.js (picked in `settings.exOpts[name].bar`, `nb` for no bar, else a guess). Logged weights stay per side; `loadOf` adds the bar. `gearOf` tells the equipment from the name. Workout colors: `settings.wcol` over the defaults, choices in `HUES`.
  - Bodyweight: the tank (`paintGear`, `tankN`), slide up adds weight; reps only when the exercise has no weight. Equipment button `#gear` (a picture from `GI`, beside Change): `toType(t)` swaps to the same exercise under another name (`typeName`, for example Incline Smith Machine Press and Incline Dumbbell Press), this workout only, logged sets stay. Dumbbell step: `settings.bellInc` (2 or 2.5, for all of them), `setBell`, `bellW` puts a prefilled weight on the gym's rack. Test: `tools/gear-test.js`.
  - Colors (`js-stack-colors.js`): `settings.sxc` {all, home, train, food, body, week, s: strength}. `SX.theme(id)` gives a page its colors or null (nothing picked: the usual ones, nothing written). `SX.tint()` writes them on the slabs, `SX.pgLook` on a page. A new part of Stack takes its colors from the variables, never fixed ones. The button `#palb` is for the owner only.
  - Home widgets (`js-stack-widgets.js`): `SX.SH2[design]` draws once and returns `set(p, slosh, p2)`. Two values: `o.d2`, `o.c2`. `WD.heart` is a demo, hidden for testers; it is the only thing that moves by itself, and only while home is in sight. Water (`LIQ` designs) follows the tilt through `SX.lean`, from `devicemotion`, only while home is in sight. Widget colors: `WCOL`, the first five follow a color picked for the whole app, the last five are the same ones as they are (`swatches`). Test: `tools/colors-test.js`.
  - Keyboard: the Android app makes the page shorter, a browser does not. Never place something from the stored height `H` while someone types; ask `phone.clientHeight` (`askY`). Rows that scroll sideways inside something that scrolls need `touch-action:pan-x pan-y`. Test: `tools/phone-test.js`.
  - Console (`js-stack-console.js`, `stack-console.css`, `SX.con`): the hub behind the button You, in its own shadow root `#conh`, built at first opening. Views root, where, hurt, heart, mus, plan, time, body, mea, goal, write, build. `SX.con.open(view)` or a link `con:<view>`. Undo by `snap()`. Rules (sets per muscle, reading a pasted plan, building one) are pure functions in `js-stack-plan.js` (`SX.rules`). `js-stack-body.js` is the WebGL2 drawing, loaded with `body/` (3 MB, own cache `mx-body-1`, raise `?b=` when a file changes) only when first needed; without WebGL2 there is a list. `body/` is CC BY-SA 4.0: keep the credit line in Settings. Nothing draws while idle. Data: `settings.progOld`, `settings.conMet`. Test: `tools/console-test.js`.
  - Pages were merged in 3.51.0: `you` is Settings, `targets` Food and me, `mywk` My week, `review` Summary. `OLD` in js-stack-pages.js sends old ids to the new page. Add to one of these before making a new page.
  - Pills (`js-stack-pills.js`): the pill box on the Supplements page, saved per supplement and in `daily[day]`; the data is explained at the top of the file.
  - Shake (`js-stack-shake.js`): powders in `settings.supps`, amounts for one scoop from `tubOf` (kept in `supp.sc`), usual mixes `settings.shake`, a taken shake `daily[day].shk`. Whey's protein goes into Food as one entry.
  - Week plan `settings.wplan`, equipment type per exercise `settings.exKind`. A new page goes in `SX.PG` (and in `OLD` when it replaces one). Run `tools/stack-test.js` after any change (`flow`, `pages 360`, `pages 412` run apart).
- Quick protein: days logged as Low, OK or High in the old looks (`daily[day].pq` {b,l,d,s}, grams from `pqG`) still count. There is no button for it any more. Use `hasPro` for protein averages and leave calories out on those days.
- Starting or changing a workout always goes through `startPicked(dayKey)`; never start one with confirm().
- Workout steps shared by the page: `wl*` functions in js-workout.js. `listAct` handles go to, undo, later, skip and swap. Sets that are logged always stay with the exercise they were done on, and `timer.ref` moves with its exercise.
- Rest: ends at the exercise's minimum rest. Nothing has to be tapped: `restDone` writes the rest down and the next set counts as started (`setOn`), the clock then counts up. Vibration at 10, 5 and 0 seconds left: `alertUser` on screen, `Buzz.kt` with the phone locked. `restNext()` makes the lock screen text, sent by `NX.rest` on every save of the timer or the workout. `NX.buzz(times, strengths)` gives richer vibration.
- Skipped sets: they leave `x.sets` and wait in `x.cut` {at, w, r}, so every count is right by itself. `wlCut`, `wlCutRest`, `wlUncut`, `cutRow` in js-workout.js. A saved exercise keeps only the number (`cut`). Test: `tools/skip-test.js`.
- Supersets: two exercises of one day or workout with the same `pair` text. `wlMate`, `wlAfter` (what is next, rest or not), `wlPair` / `wlUnpair` and `wlPairDo` (today, with undo) in js-workout.js; the `done` action uses `wlAfter`. Anything that removes, moves or replaces an exercise must keep pairs whole (`pairsOk`).
- Clicks: any `[data-act]` element goes to `act(a, el)` in `js-actions.js` (dailyAct in js-daily.js gets first look). Inputs use the change listener; text fields use the input listener.
- Stack's CSS is in `stack.css` and `stack-console.css`; `index.html` keeps only the sign in page and pop-ups. Sizes in rem there; anything at or under 13px uses `max(12px, Xrem)`. No CSS zoom. Root font size comes from `settings.scale` (0.82, 0.9, 1 = Small, Medium, Large = 14, 15, 16 px).
- Color tokens of the pop-ups in `index.html`: `--acc`, `--accf` (filled buttons), `--dtx` danger.
- Data in localStorage with prefix `mx.` (or the user prefix in `mx.pfx`): settings, daily, food, sessions, myfoods, notes, feedback, fooddel (food tombstones).
- App errors: last 20 are kept in `mx.errs` and synced (kv key `errs`). Read them with the Supabase connector before asking for screenshots.
- Users: only the owner is in `users.js`. A tester's name and program come from Supabase (`profiles`, `programs`) at sign in and are kept on the phone in `mx.who`; the first sign in makes them choose a password. Nothing may store the login (`MXSYNC.keep`) before the user prefix is set. How to add one: `docs/TESTERS.md`. This repo is public: never write a tester's name or program in it.
- New version: `checkNew` reads the first bytes of js-core.js on the site (`?fresh=` passes sw.js) and sets `newVer`; keep `VERSION` within the first 1000 bytes of the file.
- Workout times come from `workoutTimes` in js-core.js (set `at` stamps), not from when Finish is tapped.
- PR rule: one function, `beats` / `bestSet` / `isPR` in js-workout.js. Weights can be per side or total; always compare through `sideConv`.

## Ship a change
Use `/ship` (see `.claude/commands/ship.md`), which runs `tools/ship.sh`.
Every release must: bump `VERSION` and add a `CHANGELOG` entry in js-core.js, update every `?v=` in index.html, bump the cache name `mx-train-vNN` in sw.js, pass `node --check` on all js, and add a row to `docs/DECISIONS.md`.

## Test before shipping
1. `python3 -m http.server 8123` in the repo root.
2. `NODE_PATH=$(npm root -g) node tools/smoke.js`: phones that come from every older look open in Stack with their data, main pages, one tap log, reload.
   Also run `late-finish` (workout finished days late keeps its day), `order-test`, `native-test` (Android side with a fake phone), `superset-test`, `stack-test` (`flow`, `pages 360`, `pages 412` run apart), `gear-test`, `skip-test`, `colors-test`, `shake-test`, `console-test`, `phone-test` (keyboard, finger scrolling), `users-test` (owner and tester on one phone, first sign in). All in `tools/`, four at a time is fine.
   `tools/tap-test.js taps` presses every button of every page with a real touch (about 10 minutes) and `tools/tap-test.js fit` checks every page on 5 screen sizes, with the keyboard open, large system text and a new user (about 5 minutes). Run both after a change that touches many pages. `SHOT=1` saves pictures as /tmp/fit_*.png. Known noise: OVERLAP on train and edit is text hidden behind something, COVERED on the console tour is the guide itself.
   `home-test.js`, `looks-test.js` and `list-test.js` test the old looks. They only fit version 3.51.1 and older, do not run them.
3. After any change to `sync.js` or to how data is saved, also run `NODE_PATH=$(npm root -g) node tools/sync-test.js` (same server, about 15 seconds). It runs two phones on one account against a mock Supabase and prints PASS or FAIL per case, with what was lost. It never contacts the real Supabase. New synced data needs a new case there.
4. For a specific fix, copy smoke.js and add the steps. Mock outside calls (Gemini, Supabase) with `page.route`; they are blocked in the test box.
5. A fix is only confirmed after the owner tries it on his phone. Say so.

## Build the APK
Only for a change inside `apk/`. Raise `versionCode` and `versionName` in `apk/android/app/build.gradle`, then run `apk/build.sh /mnt/project-files/apk` (needs dl.google.com allowed; it installs the Android SDK itself). The signing key is in the project files, folder `signing`, never in this public repo. The same key must sign every version, or the phone refuses the update. Run the native tests first: in `apk/android`, `./gradlew -I ../central.init.gradle :app:testDebugUnitTest`. Then copy the APK to `download/MetriX.apk` and raise `APK` in `js-native.js`: the app then tells him a new version is out, with a download button. Merge both together.

## Docs
- `docs/DECISIONS.md`: every feature and its verdict (KEPT, CHANGED, DROPPED, PARKED, ON HOLD).
- `docs/HANDOFF.md`: current state, open decisions and next steps. Read it at the start and update it at the end of each session.
- `docs/samples/`: design samples, approved or waiting.
- `docs/NEXT_UPDATE.md`: items held for the next UI update.

## Roadmap (order confirmed by the owner up to the APK, 2026-12-25)
Testers are postponed. The widget home (3.36.0) and samples pass 3 (3.37.0) are live.
1. DONE in 3.39.0: gym floor, the workout list. Looks were 3.38.0.
2. Android APK: first version built with 3.40.0 (steps and sleep from Health Connect, rest alarm on the lock screen). After he confirms it on the phone: real home screen widgets.
3. Fuel around quick answers and saved meals. 4. Coach from strength data first. 5. Testers.
Dropped for now: adaptive calorie target (needs steady food logging).
