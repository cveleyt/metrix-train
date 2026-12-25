# Handoff: where MetriX Train stands (2026-12-25)

Read `CLAUDE.md` first (owner rules, code map, tests, how to ship), then this file.

## Live now: 3.37.0
- Today is a widget home the owner designs (`js-home.js`). Two boards, Gym day and Rest day, with color and design per widget. Widgets are for Today only.
- Any workout can be picked or switched to at any time (`startPicked`).
- Sync merges days and settings field by field. App errors sync to kv key `errs`.

## Waiting for the owner's decision
1. `docs/samples/looks-and-workout-list.html` is the current sample. It holds two open questions:
   - Workout screen: all exercises in one scrolling list, tap any to open it in place, dock with rest and Log at the bottom. "Change" on the open exercise offers Do it later, Skip it today, or Swap for the same muscle. He asked for this list on 2026-12-25.
   - Look: Color, Carbon or Dusk. Semi-bold text, a small chart in every widget.
2. Pull request 1 (automatic checks on GitHub) is open.

Rejected: `air-look.html` (thin text is not readable, feels empty). Replaced: `workout-screen.html` (he liked one exercise at a time but wants the list to pick from).
Ship nothing from these until he picks a look and approves the workout list.

## Next, agreed order
Workout screen, then the Android APK (Capacitor: steps and sleep from Health Connect, rest alarm on the lock screen, later real home screen widgets), then saved meals, then coach tips from strength data. Testers last.
Test early on his phone whether Samsung Health really shares steps with Health Connect. Global Android developer verification is planned for 2027; the free limited account covers 20 devices.

## Lessons
- Typing food was too much thinking for him, so logging has to be one tap. Do not add fields.
- Look at real data in Supabase before asking for screenshots.
- Build what the sample shows, screen by screen, and compare again before shipping.
