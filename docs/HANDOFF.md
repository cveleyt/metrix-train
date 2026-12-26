# Handoff: where MetriX Train stands (2026-12-25)

Read `CLAUDE.md` first (owner rules, code map, tests, how to ship), then this file.

## One design and an audit (3.52.0, 2026-12-26)
- His decision: Stack is the only design, for testers and new users too. Everything about looks, themes and the old screens below is history. Way back: commit 432a802 (3.51.1). Nobody's data was changed for it.
- Gone with the old looks: the Low, OK, High protein buttons (their past days still count) and light mode.
- Audit with `tools/tap-test.js`: fields behind the keyboard, plates over the weight on short screens, the You button on narrow screens, large system text, a missing sign in message when sync stops, a fast Log tap that saved a weight on the way. Fixed; not confirmed on his phone.
- Left alone: a message covers the top bar for two seconds after a set; long hints are shortened, tap to read; leaked password protection is off in Supabase.
- `home-test.js`, `looks-test.js`, `list-test.js` in `tools/` only fit old versions. He can remove them.

## Console, Supplements, fewer pages (3.51.0, 2026-12-26)
- Approved on samples, released with his word. Not tried on a phone: speed and heat of the 3D body, the drag, the voice line, the pill box with tilt.
- The code map is in CLAUDE.md (Console, Supplements). Undo in the console works by snapshot. The program before a big change is kept in `settings.progOld`.
- Next: friends try it with the shared demo user (three things to do, no help), then fix what stops them. Colors: he still has to pick a default.
- `HB` in js-stack.js is the beating ring (third one, training page, `SX.demoHeart` only). It stops 20 seconds after the last touch.
- Demo user for friends: account and data only in Supabase (`docs/TESTERS.md`, Demo user).

## Shake (3.50.0, 2026-12-26)
- Released first, on its own, because he was on his way to the gym.
- `js-stack-shake.js`: the page `shake` in Stack. Tap a tub or lift its scoop, slide a layer for the amount, Shake it. Data is explained at the top of the file. Test: `tools/shake-test.js`.
- `tubOf` and `factOf` in js-daily.js turn the dose text and the label lines into amounts for one scoop. Also fixes Caffeine today, which stayed at 0 because the AI writes "240 mg Caffeine".
- The label lookup now also asks for the grams of one scoop. Only tested with a made-up answer, not the real AI. Not tried on a phone.

## Dumbbell step (3.49.0, 2026-12-26)
- 2 or 2.5 kg for all dumbbells, in the equipment list.
- Update button at the top of You (E) in Stack, only when the site has a newer version (`checkNew` in js-core.js). Not confirmed on his phone.

## Skip sets, colors and home widgets (3.47.0 and 3.48.0, 2026-12-26, one pull request)
- Live since 2026-12-26 after he tapped Put it all live on the sample. Also in it: water that follows the tilt, the equipment button beside Change, calmer rings (`CALM` in js-stack.js).
- Colors are for trying out: once he settles on some, make them the default and decide if the button stays.
- The heartbeat number is made up. Boards he already edited do not get the widget by themselves: Edit, a widget, Heart rate.
- Not confirmed on his phone.

## Bodyweight page and equipment button (3.46.0, 2026-12-26)
- Stack only. Approved on a sample, not yet confirmed on his phone.
- Next: the brainstorm on simplifying the app without changing much (friends liked the stack idea but found it a bit confusing).

## Testers (3.45.0)
- A tester signs in with a name and temporary password, then chooses their own. Steps for adding one: `docs/TESTERS.md`. Names and programs live only in Supabase.
- Rest for every exercise is one setting in Me and in You (Stack). It writes into the program, so one exercise can still differ.
- Not confirmed on a real phone: the first sign in, and changing the password against the real Supabase (tests use a mock).

## Android app 1.1.0, with 3.44.0 (his request from the gym, 2026-12-25)
- Rest with the phone locked: a big countdown with the next set, its weight and reps, and on a last set what comes after. Vibrates at 10 and 5 seconds left and when the set starts. Without a tap the next set counts as started and the clock counts up.
- Rest ends at the minimum of the exercise. The second alarm at the maximum is gone.
- Two forms. Android 16 and later, when the phone allows live notifications (by reports One UI 8.5 and later): pinned to the lock screen and status bar, with an undocumented mark One UI needs. Otherwise a card with large digits. On a Samsung the lock screen must show notifications as cards, not icons.
- MetriX says when a new Android app is out: APK in `js-native.js` and `download/MetriX.apk`.
- Not confirmed on his phone.

## Android app before 1.1.0
- `apk/` is a Capacitor shell that loads the live site. Web releases reach it by themselves; a new APK is only needed for native changes. How to build: CLAUDE.md.
- Its storage is separate from Chrome. Signing in brings everything in the cloud. Not in the cloud: photos, the Gemini key, a workout in progress.
- Steps and sleep: last 7 days, on opening and every 10 minutes while open. Health Connect wins over typed numbers (his decision, 2026-12-25); typed ones stay only on days it has nothing for.
- 2026-12-25: installed on his phone, permission on, but no steps or sleep came in. His phone then logged 0 days of steps and 0 of sleep, so Health Connect is empty for MetriX: most likely Samsung Health is not allowed to write to it, and typed numbers blocked today (rule reversed in 3.40.2). 1.0.1 also reads the entries themselves (not only the totals), Me, Steps and sleep lists what came in, and a read that finds nothing is logged in `errs` with the source apps.
- 2026-12-25, 10:43 his time: after he allowed Samsung Health to share, steps arrive (two writers: Samsung Health and the phone itself). MetriX showed 94, Samsung Health 182. Cause not proven: late writing by Samsung Health, or the Health Connect total letting the phone win over Samsung Health. 1.0.2 never shows less than the best single app (`Tally.kt`, tested in `TallyTest`), and the list in Me names today's steps per app. Sleep: Samsung Health had nothing recorded, only a suggestion with a Record this time button.
- Rest: the sound uses the alarm volume, so it also rings when the phone is on silent, unless Rest timer sound is off in Me.
- Not in version 1: home screen widgets, a Stop button on the notification, reading in the background while the app is closed.
- The signing key is in the project files, folder `signing`. If it is lost, he must uninstall and install again.

## Stack, the new direction (3.42.0, live as an optional look since 2026-12-25)
- 2026-12-25: Elie approved the whole sample (57 pages plus the coach). It is built on real data as a look, so the other looks stay and one tap goes back. Elie said "Put it live" the same day. Do not make it the default without a separate yes.
- Goal: Stack becomes the main design once it holds up in the gym. Then decide with Elie which old looks to retire.
- 3.42.1 (bar weight, workout colors) is live since 2026-12-25. 3.43.0 (supersets) is live too. The lock screen names the partner in the rest before a pair (`restNext`). The tester account comes after it.
- Heart rate widget: not built, the app has no source for it yet.
- Voice uses the browser's speech recognition. In the Android app it points to the microphone on the keyboard.
- The percentages of the coach (70, 50, 90, 80) are starting values, not from a study.
- Plain food list (`FOOD` in js-stack-food.js) holds rounded numbers per 100 g. Saved and list foods go straight in with Undo; AI, photo and label numbers are shown for a check first.
- Pull request 10 (3.41.1, rest on the lock screen) changes the rest timer. When it is live, merge main here and check `restNow` and `SX.rest` against `setOn()` and `restNext()`.
- Not confirmed on a phone: dragging with a real thumb, vibration, smoothness in a 90 minute workout, the keyboard over the box in the Android app, camera and microphone.
- Later, not started: live follow-up during the workout, links between food and performance, AI changing the whole program.

## Horizon, the fourth look (3.41.0)
- He asked for a look that feels alive and smart. Path: Forge, Waterline, First Light, then one mix on Dusk's font and feel. He disliked it in blue and orange and chose the palette "Ice" (2026-12-25). Samples: `docs/samples/alive-look`.
- Optional: Me, Look and units, or Board looks. Classic, Carbon and Dusk are unchanged (44 screens compared pixel by pixel).
- Not confirmed on his phone yet: colors in the gym, battery in a 90 minute workout, status bar in the Android app.
- When the rework of the other pages is built, Horizon must be in it too.

## Live since 3.38.0 and 3.39.0
- Looks (3.38.0): Classic, Carbon and Dusk on every page, switch in Me and in Board looks. Carbon and Dusk are always dark; Theme and Metric colors belong to Classic. His widget layout is never touched.
- Workout list (3.39.0): every exercise in one list, the open one in place, dock with rest and Log. Change offers later, skip, swap, search and the tools. How hard is off until he turns it on in Me.
- Both match `docs/samples/looks-and-workout-list.html`, which he approved on 2026-12-25. He keeps the small history bars on the rows "for now".
- Today is a widget home the owner designs (`js-home.js`). Two boards, Gym day and Rest day. Widgets are for Today only.
- Sync merges days and settings field by field. App errors sync to kv key `errs`.

## Waiting for the owner
1. Trying 3.38.0, 3.39.0 and the Android app on his phone. Not confirmed yet. For the app: steps, sleep (Samsung sleep in Health Connect was never confirmed), the alarm with the screen locked, backup export, barcode.
2. Pull request 1 (automatic checks on GitHub) is open.

In the app but not in the sample, kept so nothing was lost: back arrow to Today, "Try N" next to kg, note line, warm-up rows, and Add exercise, Do another workout instead and Cancel workout under the list. kg and reps start from last time's numbers.
Rejected: `air-look.html` (thin text is not readable, feels empty). Replaced: `workout-screen.html`.

## Next, agreed order
Real home screen widgets for the Android app once version 1 is confirmed, then saved meals, then coach tips from strength data. Testers last.
He confirmed that Samsung Health steps show in Health Connect on his phone. Sleep is not confirmed yet. Global Android developer verification is planned for 2027; the free limited account covers 20 devices.

## Lessons
- Typing food was too much thinking for him, so logging has to be one tap. Do not add fields.
- Look at real data in Supabase before asking for screenshots.
- Build what the sample shows, screen by screen, and compare again before shipping.
- Short class names collide (`.dn` made finished rows uppercase). Give new parts their own prefix and check Classic too.
