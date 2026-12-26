# MetriX Train: decisions log

Purpose: the test app is the lab. Every feature gets a verdict, so the professional rebuild is built from what was proven, not guessed.
Statuses: KEPT, CHANGED, DROPPED, PARKED (idea, not now), ON HOLD (waiting on something).

## Product principles
- KEPT: local-first web app, works offline, updates without reinstall.
- KEPT: show a sample and get approval before changing the live app.
- KEPT: status is always shown as text tags, never color alone.
- KEPT: no em dashes anywhere in the app text.
- KEPT: each user enters their own Gemini key on their own phone. Keys never go in chat, repo or database.

## Features
| Version | Feature | Status | Notes |
|---|---|---|---|
| 1.x | Workout logging, previous weights, overload suggestions, offline | KEPT | Core of the app |
| 2.2 | Rest timer v2 (popup, ready alert) | CHANGED | 2.8: hides to a draggable round button, never stops on hide |
| 2.3 | Today rework, bigger food box | KEPT | |
| 2.4 | Meals (breakfast, snacks, lunch, dinner) | KEPT | AI sorts entries by the meal word typed |
| 2.5 | Users, profile, AI recommendations, update popups | KEPT | Login is a device lock only |
| 2.6 | Recomposition goal, safety checks, AI consent | KEPT | |
| 2.7 | Muscle volume, body measurements and photos, weekly review, warm-ups, RPE, deload, barcode, units, CSV, shortcuts | KEPT | RPE default off |
| 2.8 | Exercise notes, quick tags, machine settings, skip and add exercise | KEPT | First gym test feedback |
| - | Calorie burn estimate | DROPPED | Brainstormed, not wanted for now |
| 2.9 | Cloud accounts and sync (Supabase) | KEPT | Login by username, local first, merge by record. Photos not synced yet |
| 3.0 | Code split into js-*.js files, accessibility labels | KEPT | Verified identical rendering of 23 screens before and after |
| - | Text size setting | ON HOLD | |
| - | Password hardening | CHANGED | Replaced by Supabase Auth in 2.9 |
| 2.9 | Automatic backup and sync | KEPT | Done through Supabase |
| - | Locked-phone timer alarm, automatic steps and sleep | CHANGED | Built in the Android app, see 3.40.0 |

## Open questions for the rebuild
- Native Android, React Native, or keep the web app inside a wrapper?
- Which features did testers actually use weekly? (fill in from feedback)
- Which AI features were worth their cost and accuracy?

## Feedback log
- 2026-11-24, first gym session: wanted notes per exercise, timer that survives closing, add and skip exercise. All built in 2.8.
| 3.1 | Daily inputs: check-in (card on Today, anytime), water, supplements, sleep bed/wake, streaks. Stored inside daily[day] and settings.supps so sync needs no change. Readiness line moved to 3.4 |
| 3.2 | Cuts after critic review: micronutrients, voice logging, session score, meal timing, water tracking, day and water streaks. Added private usage counter (mx.usage, local only) and after-workout note (feedback, synced). Order now: 3.3 Training, 3.4 Nutrition lite, then intelligence after 6 weeks of data, then 4.0 Android |
| 3.5.0 | Redesign stage 1: direction A tokens (dark and light), Inter display type, sun/moon toggle on Today, bottom bar Today/Train/+/Fuel/Insights with Quick add sheet, new Today (week tape, contextual start button, gauges with plain sentence, coach note, folded Daily). Me behind the avatar. Stage 2 = R1 set card, stage 3 = Fuel/Insights/Me. | Approved boards N_D4Home, N_D4Hero option 2 |
| 3.6.0 | Redesign stage 2 plus Today v2: R1 set card (tap weight to type, chips minus/last/try/plus, one-tap rep numerals, full-width Log set with rest time, finished sets folded, tap to undo); Today session card shows last time and TRY weight per exercise; Body strip with 4-day average line and one sentence; gauges keep their own colour when empty and show what is left | Approved boards N_D4Reps R1, N_D5Today |
| 3.7.0 | Redesign stage 3: Me regrouped (Nutrition and AI, Data and sync on own pages), Fuel status as sentence plus tick gauges plus protein week bars, Trends became Insights with 4 tabs (Week, Lifts, Body, Log). Bars: filled = goal hit, outline = missed, never color alone (owner is color blind) | Approved boards N_D6 |
| 3.8.0 | Workout feedback: set strip, flash on log, closed DONE card, NEW BEST, no auto-open, no vibration | Tester feedback: lost count of sets, no signal on completion |
| 3.8.1 | Simpler open exercise: title is name and sets x reps, extras under More, effort picker only under newest logged set, single border | Tester said too much info, still confusing |
| 3.9.0 | Done state on Today and Train, weight carried to next set, Fuel status first with compact add and tappable meals, merged Body card, supplement tick redraw, quick add icons, shorter Insights charts | Tester screenshots review of every screen |
| 3.10.0 | Round 9: saved screen with top sets and one note, review tags in words, muscle range box, Lifts cleanup, check-in nothing preselected, small fixes |
| 3.10.1 | Goal tolerance slider (80% default), calories band 10%, fat range with formula recommendation, one rule for Today, Fuel, Insights and review |
| 3.11.0 | Today: solid rings, greeting, Next up, week strip. Metric colors setting: Standard, Color-safe, One color |
| 3.12.0 | Weight per side (Dumbbell, Smith) with bar weight, effort picker on by default in the set card, AI estimate as a full-width button |
| 3.13.0 | Set card rework: pre-filled fields with plus and minus, one-tap Log, result panel with NEW BEST, effort and inline rest timer; timer popup no longer auto-opens |
| 3.13.1 | Primary buttons use white text on a deeper blue (--accf); + menu closes on every choice and on any navigation | Dark text on blue was hard to read; Resume workout left the sheet open |
| 3.14.0 | Set circles plus logged-sets line with tap-to-fix; Edit workout on summary and Today | Top set indicators were hard to read; done workouts could only be edited from History |
| 3.14.1 | Unstarted collapsed cards show no ring | Matches approved board; ring means the set you are on |
| 3.14.2 | EACH SIDE pill beside WEIGHT label on every weighted exercise; removed duplicate in More | User drew the placement |
| 3.14.3 | Floating rest timer bubble hidden; stepper and note buttons centered with flex | User request; inline rest timer remains in the set card |
| 3.14.4 | Weight and reps boxes aligned with fixed label, number and sub heights, stepper pinned to bottom | Pill made weight box taller than reps |
| 3.14.5 | EACH SIDE toggle in edit-workout mode | Edit screen had no way to mark per-side weights |
| 3.15.0 | Audit batch 1: sync reloads memory after pull (no stale overwrite, no page reload); edit screen EACH SIDE per workout and keeps rest; wk-nav routed by data-k; .btn uses --accf; 0 kg/0 reps needs a second tap; lb suggestions use lb step; import restores settings; banner text when synced; removed password hash; labels fixed | Opus audit findings, verified with a mock two-device sync test |
| 3.16.0 | Design review quick wins: scale 1.0 default (0.9/1.0/1.1, old values migrated), 11 px label floor, 44 px hit areas, --kcal amber for Energy, filled NEW BEST tag with delta, chip flash, summary values right aligned, no teal in edit mode, toast fully hidden, .btn2 defined, weight/reps fields on subgrid | Opus design review (artifact TtfM6y7qRRyNkYE1SQdTJa) |
| 3.17.0 | A2: rest timer bottom bar replaces in-card rest | Design review sample A2, approved |
| 3.18.0 | A1: Today one hero, tape removed from Today, streak card removed, nextUp below rings; standard metric palette replaced with deutan-safe tokens from review | Design review A1 and color tokens |
| 3.19.0 | One status vocabulary; metV used in day view, weekly counts, sleep tags, macro rows | Review top 5 #5 and audit 80% inconsistency |
| 3.20.0 | A4 finish sheet: headline sentence, tiles, top set vs last time dimension lines with revision triangle for bests; chart captions say met/short | Design review A4 |
| 3.21.0 | A5 exercise sheet view (exsheet), linked from Today ghost row, finish sheet rows and workout More | Design review A5 |
| 3.22.0 | Unified back control (.back, 44 px) across Me sub pages, program editor, usage, exercise sheet | Design review medium item |
| 3.23.0 | Default zoom 0.9 (Small 0.82, Large 1.0, migrated), h2 28 px, Today day name 32 px, card padding 14, rings 66 px | User found 1.0 too big; middle ground plus targeted tightening |
| 3.24.0 | Past-day editing (7 days): dayEditCard in day view (daily-in with data-k), Fuel works for any day via view.params.k (fuelK), entries on past days timed to that day | Audit item and user request |
| 3.25.0 | Phase 1 close: usual-meal row (approved option A), barcode label read with Gemini plus bc link on myfoods, beats()/bestSet(before)/isPR single PR rule, loadOf in Lifts vol and CSV per_side/total_load, food tombstones (fooddel kv) in sync merge, expired refresh keeps local data with Sign in again | Audit leftovers and approved designs |
| 3.26.0 | Rethink quick wins (Sheet J, 16 items) plus day view TO GO/SHORT wording | Rethink sheet set 02, samples S1-S6 approved |
| 3.27.0 | Foundation: CSS zoom removed, root font 14/15/16 for S/M/L (M 15 to match approved samples and the 0.9 feel), all 291 px font sizes converted to rem with max(12px) floor for small ones, macro colours monochrome, light kcal #a35f00, light danger #b3261e | Rethink step 2 |
| 3.28.0 | S3 dock and set rail: dockHTML (rest instrument + Log/Next/Finish), setRail replaces circles, log chips, result panel and Set N of M; compact result line with RPE; .r1c unboxed | Rethink step 3 |
| 3.29.0 | S2 Train rebuilt: block bar, Plan/History/Exercises segmented, day rows with status tags, picked-day hero with LAST to TRY, links to program editor, guide, change next | Rethink step 4a |
| 3.30.0 | S1 Today: weekday header, rest-day hero (settings.tdays, default by program length, editor in Train), deload line, log tiles (weight/steps/sleep modal), week strip removed from Today, body card without inputs | Rethink step 4b |
| 3.31.0 | S4 Fuel add flow: header with avatar, date stepper (fuel-day, 7 days), status card without section head, single input with Scan and AI, quick chips (top 2 saved, Saved, Search, Quick macros), week squares; fat tile tag split | Rethink step 4c |
| 3.32.0 | S5 Progress: tab rename, week report first (sheet strip, finding, strength vs first session, scorecard with filled MET), detail below; S6 Me: targets summary, theme button and title block removed, DATA group with backup date, delete as text | Rethink step 4d |
| 3.33.0 | Fuel aligned to S4: protein bar with TOL tick and MET FROM label, compact energy row with SO FAR/LOW/MET/HIGH, macro mini-bars grid, #fd-more hidden until input/quick macros/fill, meals in one card | User asked if Fuel matched the sample |
| 3.34.0 | Samples pass 2: Today S1 (ring status words, TODAY hh:mm label, hero day N of M and deload inside, 7-day body card with rate/ETA/goal hatch, daily chips), Workout S3 (End header with SET n OF m, sub line with rest and each side, Note button, compact done rows and UP NEXT list), Me S6 (back to Today, sync tag, backup row with Export, ABOUT group, order); sideConv for prevFor/bestSet/isPR | User found pages not matching samples |
| 3.35.0 | Fix AI estimate: handler used btn.querySelector(span) which the new AI button lacks (crash); aimsg/res moved out of hidden fd-more | User report |
| 3.35.1 | Late finish keeps the training day (set times, workoutTimes), 408/429 no longer kills the login, synced error log mx.errs, light contrast and screen reader fixes, Supabase policy and function lockdown | KEPT | 5 of the last 13 workouts were saved as 19 to 55 hours long |
| 3.35.2 | Sync fixes: a finished workout is stored as the text null, which sync read as a workout in progress and so never pulled again; same-day edits merge field by field against the last synced copy (mx.syncday); newest meal correction wins; deleted food stays deleted when it was the only entry. Added tools/sync-test.js | KEPT | New two-device test, 7 of 13 cases lost data before |
| 3.35.2 | Workouts in any order: Start on a picked day ignored the pick (data-k), and nextWorkout went by the last session so missed days were lost. Merged PR 2 (sync) | KEPT | User report: cannot shuffle workouts |
| 3.36.0 | Widget home on Today only (js-home.js): two boards, drag, sizes, colors, designs, board looks; quick protein (daily.pq); startPicked replaces the confirm and lets a new workout start while another is open; old Today blocks removed | KEPT | User approved the MetriX widget home sample and asked for color and design per widget; user could not reach Push while Upper was open |
| 3.37.0 | Samples pass 3: Train S2 (short dates, outline DONE tag, expandable exercise list), Progress S5 (no title block, avatar, REV day, finding with lifts and energy, scorecard before strength, sentence case rows, strength through sideConv), dark surface tokens from the samples, left aligned section labels, dock label Log set N, small Today, Fuel and Me fixes. Open points are listed in the pull request | KEPT | Train and Progress had no second pass |
| 3.37.0 | Merged PR 3 with the widget home; settings merge field by field (mx.syncset) | KEPT | Full app review |
| 3.38.0 | Looks: Carbon and Dusk next to Classic, on every page, switch in Me and Board looks (settings.look), small charts in the widgets (js-looks.js), Figtree, sentence case labels. Both looks are always dark; Theme and Metric colors belong to Classic | KEPT | User chose both looks from the sample and wants to switch inside the app |
| 3.39.0 | Workout list: all exercises in one list, open one in place, dock with rest and Log, Change sheet (later, skip, swap, search, tools), Undo everywhere, history bars on rows, How hard off by default, tools/list-test.js | KEPT | User approved the sample and kept the bars for now |
| 3.40.0 | Android app 1.0.0 (apk/, Capacitor shell that loads the live site, js-native.js): steps and sleep from Health Connect (as, al mark automatic numbers), rest countdown and alarm on the lock screen, Play services barcode scanner, share sheet for exports, tools/native-test.js | KEPT | Agreed roadmap step 2 |
| 3.40.1 | Android app 1.0.1: list of what Health Connect gave with Use Health Connect numbers, entries read directly when a day has no total, empty reads logged in errs | KEPT | User report: steps and sleep did not come in |
| 3.40.2 | Health Connect wins over typed steps and sleep, Use Health Connect numbers button removed, help text when Health Connect is empty | CHANGED | User: I want them to come automatically from the health app |
| 3.40.3 | Android app 1.0.2: a day never shows fewer steps than its best single app, steps today listed per app in Me | CHANGED | User report: 94 steps in MetriX, 182 in Samsung Health |
| 3.41.0 | Fourth look, Horizon (js-horizon.js): sky by the hour, ground rises with each set, tiles fill, rest bar drains, one light tile for what matters now, big new best. Blue palette Ice | KEPT | User wanted a look that feels alive and smart, on Dusk's font and feel; disliked it in orange and chose Ice from four palettes |
| 3.42.0 | Fifth look, Stack (js-stack*.js, stack.css, own shadow root): up to four chosen widgets over a stack of Train, Food, Body, Weeks; one color per workout on black; ring background that reacts; machine stack, barbell, dumbbell and dip belt to set the weight; food plates with a bin; every page and pop-up redrawn | KEPT | User on the whole sample, 2026-12-25: every thing seems as planned. Put it live, same day. Not yet confirmed on the phone |
| 3.42.0 | Change today's workout by voice or text: words become facts, fixed rules change the workout for one day, a lighter lift never sets the next weights | KEPT | User idea: today I do not feel well, fix my workout |
| 3.42.0 | Low, OK, High protein answers left out of Stack | DROPPED IN STACK | User rejected them on Fuel. The other looks keep them |
| 3.42.0 | Rejected on the way to Stack: blue and white, four color worlds, 3D buttons, dots, tide and other backgrounds, swipe to delete food | DROPPED | User feedback, 2026-12-25 |
| 3.42.1 | Bar weight in the workout: 20 kg big bar, 10 kg EZ bar, guessed, changed with a tap, counted in kilos moved. A Smith bar counts as 0 until it is set | KEPT | User idea after 3.42.0. Past barbell sets were logged as plates per side, so weights and bests stay |
| 3.42.1 | Color of each workout picked from the workout page, 12 choices that read well on black | KEPT | User idea |
| 3.43.0 | Supersets: two exercises take turns, rest after both, paired for today or in the program, in every look | KEPT | User asked for it before the first tester gets an account |
| 3.44.0 | Android app 1.1.0: large rest countdown on the lock screen with what is next, vibration at 10, 5 and 0 seconds, the next set starts by itself (all looks, Stack too), notice when a new APK is out. Rest ends at the minimum, the alarm at the maximum is gone | KEPT | User, from the gym: I should see the timer very clear, and it should auto assume I started |
| 3.45.0 | Testers sign in with their own program from the database and choose their own password, one rest time for the whole plan, long workout names fit | KEPT | User wants a first test user, kept apart from his data |
| 3.46.0 | Stack, bodyweight: a tank that fills with the added weight (reps when there is no weight), normal sets and reps. Replaces the dip belt with chain and the tally marks (DROPPED) | KEPT | User: the belt is too much, sets should be normal |
| 3.46.0 | Stack: equipment button in the workout, for the current workout only, each type with its own history | KEPT | User idea, approved on a sample |
| 3.47.0 | Skip sets in Stack: Finish here after the first logged set, hold a set to skip only that one, tap to bring it back. Skipped is shown as skipped, never as done | KEPT | User: not obliged to finish the 3 sets |
| 3.48.0 | Stack: a colors button (owner only, for testing). One color for the whole app or one per page, three strengths, Original brings everything back | ON HOLD | User still does not like the colors and wants to try them himself. Waiting for his choice, then it becomes the default |
| 3.48.0 | Stack home: heartbeat widget with a made-up number, marked as a demo, owner only | ON HOLD | User has no wearable but wants to see it. Real data comes with a tester's watch |
| 3.48.0 | Stack: the same rings, calmer. Softer steps that melt into the page, no overshoot, a thin fading wave on touch | CHANGED | User: likes the background but it is a bit too much, wants it easier on the eyes, no new design |
| 3.48.0 | Stack home: the water in Tile and Tube widgets stays level when the phone tilts. Listens only while home is in sight | KEPT | User idea after trying the sample |
| 3.48.0 | Stack: equipment button moved from the weight area to the exercise name, left of Change, as a picture without words | KEPT | User: move it next to Change. With words it does not fit beside long names on a narrow phone |
| 3.48.0 | Stack home: two values in one widget, new designs, twelve colors, percent or left to go, swipe sideways for the next design | KEPT | User wants more choice and more to do on the home screen |
| 3.49.0 | Dumbbell step 2 or 2.5 kg for the whole gym, in the equipment list when dumbbell is picked. A step set for one exercise still wins. Prefilled weights move to the nearest one the gym has, logged ones never change | KEPT | User: his gym has 40, 42, 44. Wants it minimal, no new button on the page |
| 3.49.0 | Stack: Update button at the top of You, shown only when a newer version is out, one tap | KEPT | User could not find the update button |
| 3.50.0 | Stack: the shake, before and after the gym, scooped into a shaker that says what is inside | KEPT | User idea, approved on a sample |
| 3.50.0 | Caffeine today stayed at 0 because the label was read as "240 mg Caffeine" | KEPT | Bug fix |
| 3.50.0 | One quiet ring beats on the training page with a demo heart rate, owner only, still when idle | KEPT | User: only the second or third ring, minimal, background noise |
| 3.50.0 | New icon: orange dumbbell with a heartbeat handle. Name stays. The Android icon follows with the next APK | KEPT | User chose it |
| 3.50.0 | Stack: Update, Log out, Export and Share usage did nothing, because `act` was called without an element | KEPT | Bug found while testing the update in the middle of a workout |
| 3.51.0 | Stack: the console, a 3D body with everything about the user around it (sets per muscle, what hurts, program, progress, measurements, goal, a line for changes). Replaces You, Body and Weeks | KEPT | User idea: one personal hub, "very smart and very simple" |
| 3.51.0 | The 3D body is real anatomy (Z-Anatomy, CC BY-SA 4.0, credit in Settings), loaded only when the console first opens | KEPT | User: the earlier body felt cheap and pixelized |
| 3.51.0 | Stack: third slab Supplements, one page with the pill box and the shake | KEPT | User idea, approved on a sample |
| 3.51.0 | Merged pages: Settings, Food and me, My week, Summary. Old page ids redirect (`OLD`) | KEPT | Friends found the app a bit confusing |
| 3.51.0 | Android app 1.2.0: new icon, orange notification color | KEPT | User chose the logo |
| 3.51.1 | Stack: text box stays above the keyboard, widget editor scrolls and shows Color and the second value first, own widget colors beside an app color | KEPT | User report from the phone |
| 3.52.0 | One design: Stack only. Classic, Carbon, Dusk, Horizon and light mode retired (last in commit 432a802) | KEPT | User decision |
| 3.52.0 | Audit fixes: keyboard, small screens, large text, quick Log tap, sync sign in message | KEPT | User asked for an audit; tools/tap-test.js |
