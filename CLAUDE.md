# MetriX Train

Personal gym and nutrition PWA for Android Chrome. Owner and only tester: Elie.
Live: https://cveleyt.github.io/metrix-train/ (GitHub Pages, branch main, root).
Cloud sync: Supabase (`sync.js`, schema in `supabase/schema.sql`).

## Owner rules (always)
- Never use em dashes, in app text, code comments, commits or replies.
- Status is shown with text tags (MET, LOW, NEW BEST), never color alone. Avoid telling items apart by red versus green.
- Dark mode first. Light mode must still pass.
- One-tap set logging stays. Do not add steps to logging a set.
- Show a sample (drawing or mockup) and get approval before changing the live app's design. Bug fixes from screenshots ship right away.
- Feature ideas from the owner: analyze them briefly first (critic, reverse engineer, expert, opportunity, system, strategy), then advise. Short and candid.
- Keep replies short. Do not tell him to wait before updating after a push.
- Each user enters their own Gemini key on their own phone. Keys never go in chat, repo or database.

## How the code works
- Vanilla JS, no build step, no framework. Classic scripts sharing one global scope, loaded by `index.html` with `?v=<VERSION>` in this order:
  program.js, users.js, sync.js, js-core.js, js-native.js, js-shell.js, js-today.js, js-workout.js, js-history.js, js-me.js, js-extras.js, js-notes.js, js-daily.js, js-usage.js, js-program.js, js-home.js, js-looks.js, js-horizon.js, js-stack.js, js-stack-pages.js, js-stack-food.js, js-stack-shake.js, js-stack-pills.js, js-stack-coach.js, js-stack-plan.js, js-stack-console.js, js-stack-colors.js, js-stack-widgets.js, js-actions.js, js-boot.js.
- `js-core.js`: `VERSION`, `CHANGELOG` (newest first, shown as "what's new"), storage, `go(view)`, theme and size, `sideConv`, `prevFor`, `suggest`, `reloadData` (called by sync after a pull).
- `js-home.js`: the widget home (Today). Catalog `WG`, renderers `WV`, boards in `settings.home` {gym, rest} of {w, z size, c color, d design, s show, x lift}. Class prefix `wx-`, sizes `z-`, colors `c-`, designs `d-` (short names like `.mini` and `.big` are already used elsewhere). Every new widget must pass `tools/home-test.js` in all sizes. Only Today uses widgets.
- Android app: `apk/` is a thin Capacitor shell that loads the live site, so web releases reach it without a new APK. `js-native.js` (`NX`) is the page side, `MetrixPlugin.kt` and `RestAlarm.kt` the native side. `NX.on` is false in a browser: keep every native call behind it. Automatic steps and sleep also write `as` and `al` in `daily[day]`; Health Connect always wins over a typed number (`NX.hold` runs in `saveDaily`); typed numbers stay only on days it has nothing for.
- Looks: `settings.look` classic (default), carbon, dusk, horizon or stack. Colors are tokens under `:root[data-look]` at the end of the CSS; `js-looks.js` holds the widget drawings with small charts (`WVL`, falls back to `WV`), sentence case labels (`sc`) and the switch. Classic must stay pixel for pixel the same: put look changes behind `[data-look]` or `lookOn()`. Carbon, Dusk, Horizon and Stack are always dark. Never write to `settings.home` when the look changes. New text or widgets must pass `tools/looks-test.js`.
- Horizon: the look that reacts (sky by the hour, ground rises with each set, tiles fill, rest bar drains, one light tile = what matters now). `js-horizon.js` turns logged data into CSS variables (`hzPaint` after every render, `hzTick` from tick), prefix `hz-`. Blue only, no orange. Nothing may animate or repaint while idle.
- Stack draws the app itself in a shadow root (styles in `stack.css`), so its classes never meet the other looks. `SX` is the shared object; each file adds a function to `SX.parts`, run once when Stack is first shown. `go(view)` becomes `SX.route`, `render()` becomes `SX.paint`, `toast` becomes `SX.toast`. Nothing keeps its own copy of the data.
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
- Quick protein: `daily[day].pq` {b,l,d,s} 0 none to 3 high, grams from `pqG`; `roughP` skips meals that have real food. Use `hasPro` for protein averages and leave calories out on those days.
- Starting or changing a workout always goes through `startPicked(dayKey)`; never start one with confirm().
- Workout screen: one list (`wl*` functions in js-workout.js, class prefix `wl-`). `open` is the open exercise, `listAct` handles go to, undo, later, skip and swap. Sets that are logged always stay with the exercise they were done on, and `timer.ref` moves with its exercise. `exCard` is only for editing a finished workout.
- Rest: ends at the exercise's minimum rest. Nothing has to be tapped: `restDone` writes the rest down and the next set counts as started (`setOn`), the clock then counts up. Vibration at 10, 5 and 0 seconds left: `alertUser` on screen, `Buzz.kt` with the phone locked. `restNext()` makes the lock screen text, sent by `NX.rest` on every save of the timer or the workout. `NX.buzz(times, strengths)` is for looks that want richer vibration.
- Skipped sets: they leave `x.sets` and wait in `x.cut` {at, w, r}, so every count is right by itself. `wlCut`, `wlCutRest`, `wlUncut`, `cutRow` in js-workout.js. A saved exercise keeps only the number (`cut`). Test: `tools/skip-test.js`.
- Supersets: two exercises of one day or workout with the same `pair` text. `wlMate`, `wlAfter` (what is next, rest or not), `wlPair` / `wlUnpair` and `wlPairDo` (today, with undo) in js-workout.js serve every look; the `done` action uses `wlAfter`. Anything that removes, moves or replaces an exercise must keep pairs whole (`pairsOk`).
- Views live in `views.<name>`: home (Today), train, fuel, trends (Progress), me, goals, prog, datasync, summary, exsheet, day.
- Clicks: any `[data-act]` element goes to `act(a, el)` in `js-actions.js` (homeAct in js-today.js and dailyAct in js-daily.js get first look). Inputs use the change listener; text fields use the input listener.
- CSS is all inside `index.html`. Sizes in rem; anything at or under 13px uses `max(12px, Xrem)`. No CSS zoom. Root font size comes from `settings.scale` (0.82, 0.9, 1 = Small, Medium, Large = 14, 15, 16 px).
- Color tokens: `--acc`, `--accf` (filled buttons, white text), `--kcal`, `--prot`, `--move`, `--rest`, macros mono (`--carb`, `--fat`, `--fib`), `--dtx` danger.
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
2. `NODE_PATH=$(npm root -g) node tools/smoke.js` runs Playwright on a 390x844 phone with seeded data, opens every main view in dark and light, and reports page errors, text under 12px and horizontal overflow. Screenshots go to /tmp/smoke_*.png. Look at them.
   Also run `tools/late-finish.js` (workout finished days late keeps its day) and `tools/order-test.js` (workouts in any order) and `tools/home-test.js` (widget home) and `tools/looks-test.js` (Carbon, Dusk and Horizon on every page, layout untouched) and `tools/list-test.js` (workout list: log, undo, later, skip, swap, finish) and `tools/native-test.js` (Android app side with a fake phone) and `tools/superset-test.js` (supersets, Classic and Stack) and `tools/stack-test.js` (Stack look) and `tools/gear-test.js` (bodyweight page, equipment button) and `tools/skip-test.js` (skipped sets) and `tools/colors-test.js` (Stack colors and home widgets) and `tools/shake-test.js` (the shake and caffeine) and `tools/console-test.js` (console and pill box) and `tools/phone-test.js` (keyboard open, finger scrolling in the widget editor) and `tools/users-test.js` (owner and tester on one phone, first sign in).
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
