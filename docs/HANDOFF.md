# Handoff: where MetriX Train stands (2026-12-25)

Read `CLAUDE.md` first (owner rules, code map, tests, how to ship), then this file.

## Live now: 3.39.0
- Looks (3.38.0): Classic, Carbon and Dusk on every page, switch in Me and in Board looks. Carbon and Dusk are always dark; Theme and Metric colors belong to Classic. His widget layout is never touched.
- Workout list (3.39.0): every exercise in one list, the open one in place, dock with rest and Log. Change offers later, skip, swap, search and the tools. How hard is off until he turns it on in Me.
- Both match `docs/samples/looks-and-workout-list.html`, which he approved on 2026-12-25. He keeps the small history bars on the rows "for now".
- Today is a widget home the owner designs (`js-home.js`). Two boards, Gym day and Rest day. Widgets are for Today only.
- Sync merges days and settings field by field. App errors sync to kv key `errs`.

## Waiting for the owner
1. Trying both releases on his phone. Not confirmed yet.
2. Pull request 1 (automatic checks on GitHub) is open.

In the app but not in the sample, kept so nothing was lost: back arrow to Today, "Try N" next to kg, note line, warm-up rows, and Add exercise, Do another workout instead and Cancel workout under the list. kg and reps start from last time's numbers.
Rejected: `air-look.html` (thin text is not readable, feels empty). Replaced: `workout-screen.html`.

## Next, agreed order
The Android APK in its own thread (Capacitor: steps and sleep from Health Connect, rest alarm on the lock screen, later real home screen widgets), then saved meals, then coach tips from strength data. Testers last.
He confirmed that Samsung Health steps show in Health Connect on his phone. Sleep is not confirmed yet. Global Android developer verification is planned for 2027; the free limited account covers 20 devices.

## Lessons
- Typing food was too much thinking for him, so logging has to be one tap. Do not add fields.
- Look at real data in Supabase before asking for screenshots.
- Build what the sample shows, screen by screen, and compare again before shipping.
- Short class names collide (`.dn` made finished rows uppercase). Give new parts their own prefix and check Classic too.
