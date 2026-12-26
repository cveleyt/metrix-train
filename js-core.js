/* MetriX Train: personal workout logger. No dependencies. Data is stored in localStorage.
   The app is split into several classic scripts that share one global scope; load order matters (see index.html). */
/* Core: version, users, helpers, state, progression, rest timer, theme, navigation. */
'use strict';
const VERSION = '3.51.1';
const CHANGELOG = [
  { v: '3.51.1', items: ['Fixed: in Stack, the text box went out of sight when the keyboard opened in the Android app. What you type is now always visible', 'Fixed: the widget editor could not be scrolled with a finger on its choices, so colors and the second value were out of reach', 'Each widget can have its own color again, also when one color is picked for the whole app'] },
  { v: '3.51.0', items: ['New: your console. Tap the E in Stack: a 3D body with every muscle, and around it everything about you. Turn it, tap a muscle to see its sets this week and give it more or less, or tap Something hurts and today changes with you', 'The console also holds Program, Progress, Body and Goal. Type or say a change in the line at the bottom. Undo is always there', 'New: Supplements has its own card in the stack. Pills in a box for morning and night, tap one to take it, or take all with one button. The shake is on the same page', 'Fewer pages: Settings, Food and me, My week and Summary now hold what was spread over many. Nothing you logged changed', 'New Android app 1.2.0 with the heartbeat dumbbell icon. The app offers you the download'] },
  { v: '3.50.0', items: ['Shake: scoop your supplements into a shaker and see what is inside, before the gym and after it. Open it in Stack from Food or Supplements. Mixes you use often are one tap, and the whey counts in your protein', 'Fixed: in Stack, the buttons Update, Log out, Export and Share usage did nothing', 'Fixed: Caffeine today stayed at 0. It now counts what the label says', 'New icon: the dumbbell with a heartbeat', 'Only for the owner, for testing: one ring behind your weights beats quietly, with a made-up heart rate'] },
  { v: '3.49.0', items: ['Stack: dumbbells can go up in 2 kg or 2.5 kg, whichever your gym has. Tap the equipment button in a dumbbell exercise. You choose once, for all of them, and the next weights follow it', 'Stack: when a new version is out, an Update button shows at the top of your page (the E). One tap gets it'] },
  { v: '3.48.0', items: ['Stack home: new widget designs (Tile, Dots, Stairs, Moon) and all twelve colors. Swipe a widget sideways to change its design', 'Two widgets in one: Edit, then Add a second one. Steps on the outer ring and sleep on the inner one, or any two you like, as rings, tubes or two tiles', 'The rings behind everything are calmer: softer steps, no bounce, and a thin wave when you touch', 'The water in a widget stays level when you tilt the phone', 'In a workout, the equipment button is now a small picture at the top, next to Change', 'The number on a widget can be the value, the percent of your target, or what is left to go', 'Only for the owner, for testing: the drop button next to Edit recolors the whole app, or each page on its own', 'Only for the owner, for testing: a heartbeat widget with a made-up number, marked as a demo'] },
  { v: '3.47.0', items: ['Stack: not doing every set today? After your first logged set, tap Finish here above the Log button. The sets left are skipped and the next exercise comes up', 'Hold a set button to skip only that set. Tap a skipped set to bring it back', 'Skipped sets are never counted as done, and your history says how many you skipped'] },
  { v: '3.46.0', items: ['Stack: bodyweight exercises are simpler. Slide up and a tank fills with the weight you add, reps are on the same ruler as everywhere. The belt and the tally marks are gone', 'Stack: a small button under the sets changes the equipment for this workout: machine, cable, barbell, Smith machine, dumbbell or bodyweight. Each type keeps its own weights and bests'] },
  { v: '3.45.0', items: ['One rest time for every exercise, in Me (or You in Stack). A single exercise can still differ, in Program', 'Friends who test the app can sign in with their own program and choose their own password. Nobody sees your data', 'Long workout names fit on the home widget'] },
  { v: '3.44.0', items: ['Rest: when the countdown ends, the next set counts as started by itself. No tap needed, and the rest is written down for you', 'The phone vibrates at 10 seconds left, at 5, and when the set starts', 'Android app 1.1.0: with the phone locked you see a large countdown, the next set with its weight, and what comes after the last set', 'MetriX tells you when a new Android app is out, with a download button'] },
  { v: '3.43.0', items: ['Supersets: pair two exercises and they take turns. Log the first and the second one comes up right away, rest starts after both. It works in every look', 'Pair them for today under Change, Make a superset. To keep a pair, open Program, the day, then the exercise', 'Skip, swap, do it later and undo know about pairs. If one of the two is finished, the other goes on as a normal exercise'] },
  { v: '3.42.1', items: ['Barbells have a weight now: 20 kg for the big bar, 10 kg for the EZ bar, picked from the exercise. In Stack, tap the bar button under the plates to change it. The total for both sides and the bar shows under the number', 'Kilos moved now count the bar, also in old workouts, so they compare fairly. Your logged weights and bests did not change', 'Stack: pick a color for each workout. Tap the workout name, then Color'] },
  { v: '3.42.0', items: ['New look: Stack. Up to four widgets you choose on top, the whole app as a stack below: Train, Food, Body and Weeks. Each workout has its own color', 'In a workout you hold the weight: a stack with a pin, a barbell, dumbbells, or a belt with plates for pull-ups. Rings behind it react to every set. Logging is still one tap', 'Say or type that something is off, like my knee hurts or I only have 30 minutes, and today changes with you. Your program stays as it is', 'Food by text, voice, photo or barcode. Hold a plate until it lifts, then drop it in the bin to delete it', 'Every page of the app is in the new style. In You, Where everything went lists them all. Turn Stack on in Me, Look and units. The other looks did not change'] },
  { v: '3.41.0', items: ['New look: Horizon. The sky follows the time of day, blue rises and brightens with every set, and tiles fill toward their goal', 'In Horizon one light tile shows what matters now: your next set, a late weigh-in, or the target you are furthest behind on', 'In Horizon the rest timer is the whole bar at the bottom. It drains, says Get ready for the last 10 seconds, then Go. A new best takes over the top of the screen', 'Turn it on in Me, Look and units, or on Today: Edit, then Board looks. Classic, Carbon and Dusk did not change'] },
  { v: '3.40.3', items: ['Android app: Steps and sleep in Me lists today\'s steps from each health app', 'Android app 1.0.2: steps are never lower than what one health app counted'] },
  { v: '3.40.2', items: ['Android app: steps and sleep always follow Health Connect. A number you type stays only on a day Health Connect has none', 'Android app: when Health Connect is empty, Steps and sleep in Me says what to switch on in Samsung Health'] },
  { v: '3.40.1', items: ['Android app: Me, Steps and sleep now shows what Health Connect gave for each of the last 7 days', 'Android app: one button replaces typed numbers with the ones from Health Connect'] },
  { v: '3.40.0', items: ['Ready for the new Android app: steps and sleep fill in by themselves from Health Connect, and a number you type always wins', 'In the Android app the rest timer counts down on the lock screen and rings when it is time for the next set', 'Nothing changes in the browser version'] },
  { v: '3.39.0', items: ['Workout screen: every exercise in one list. Tap any to open it, Log is always at the bottom', 'Change on an exercise: do it later, skip it, swap for the same muscle, notes and history', 'Every log, skip and swap has an Undo. Small bars show your last top sets', 'How hard is off by default. Turn it on in Me'] },
  { v: '3.38.0', items: ['Two new looks for the whole app: Carbon (near black, one accent color per widget) and Dusk (evening sky with see-through cards). Today\'s look stays as Classic', 'Pick the look in Me, Look and units, or on Today: Edit, then Board looks. It changes every page and follows you to your other devices', 'In Carbon and Dusk every main widget has a small chart: protein by meal, your last weigh-ins, steps and sleep for 7 days, weight moved this week', 'Your widgets keep their order and size in every look. Your own widget colors are kept for Classic'] },
  { v: '3.37.0', items: ['Train: dates like Mon 23, quieter DONE tags, and tap and 3 more to see the whole workout', 'Progress: a clearer finding on top, then the scorecard, then strength on the same each side basis', 'Workout: the Log button says which set it logs', 'Dark mode: cards stand out more from the background', 'Sync: settings changed on two devices are now both kept, including your widget boards'] },
  { v: '3.36.0', items: ['Today is now a widget home you design: two boards, Gym day and Rest day. Hold a widget or tap Edit to move, resize, add or remove', 'Style each widget: 10 colors, 3 designs, and a number, bar or ring where it fits. Board looks recolors everything at once', 'Quick protein: tap Low, OK or High per meal, no typing. Real food you log replaces the answer', 'Do another workout any time: if Upper is open, tap Switch and pick Push. The app asks whether to save or drop the sets you already logged', 'Pick any day from Today with the arrows', 'Weight, steps and sleep log with one tap. Tap the number for the exact value'] },
  { v: '3.35.2', items: ['Do your workouts in any order: tap a day in Train and Start now opens that day, not the next one in line', 'Missed workouts come back: next is the first one you have not done this week, and a new week starts when all are done', 'Fixed: after a finished workout, that phone stopped receiving data from your other devices', 'Fixed: when two devices change the same day, both changes are kept, and a deleted food stays deleted'] },
  { v: '3.35.1', items: ['A workout you finish hours or days late now keeps the day and time you really trained', 'A busy server no longer signs you out of sync', 'The app now keeps a short list of its own errors and syncs it, so bugs can be found without a screenshot', 'Messages no longer cover the Done button after a workout, and light mode text is easier to read'] },
  { v: '3.35.0', items: ['Fixed: Estimate with AI works again from the new AI button in Fuel, and its messages show right under the input']  },
  { v: '3.34.0', items: ['Today matches its sample: rings say MET or how much is left, the body card shows your 7-day average, weekly rate and goal ETA, and supplements are one-tap chips', 'Workout matches its sample: End and the set count on top, rest time and each side under the exercise name, a Note button, and the rest of the workout as a simple Up next list', 'Me: back to Today on top, Sync and File backup with their status, About at the bottom', 'Weights logged before you turned on EACH SIDE are converted, so last time, Try and new bests compare like with like (80 total shows as 40 each side)']  },
  { v: '3.33.0', items: ['Fuel now matches the approved sample: protein with a tick where it counts as met, a compact energy row with its tag, and carbs, fat and fiber as thin bars on one line each', 'The meal and numbers options appear only once you type or pick something', 'Meals sit in one list']  },
  { v: '3.32.0', items: ['Insights is now Progress, with Week, Strength, Body and Calendar tabs', 'The Week tab reads as one weekly sheet: a one-line finding, your main lifts with estimated 1RM change, then a scorecard with filled MET tags, then the detail charts', 'Me: targets in one summary row, theme only here, a Data group with your last file backup, and Delete all data as a quiet text link']  },
  { v: '3.31.0', items: ['Fuel: a day stepper at the top (back up to 7 days), the protein and energy card, then one input for search or describe with Scan and AI beside it', 'Your two most used foods are one-tap chips under the input, plus Saved, Search database and Quick macros', 'This week shows as 7 squares: filled met, outline short, dashed not logged']  },
  { v: '3.30.0', items: ['Today: the day name on top, one Next up card, then today so far', 'Rest days: on days you do not train, Today says Rest day and when the next workout is, with a Train anyway button. Set your training days in Train', 'Log tiles for weigh-in, steps and sleep: tap one to type the number', 'Deload is one line under Next up, with Review']  },
  { v: '3.29.0', items: ['Train is now the training home: the 8-week block as a bar, this week as a list with DONE and TO DO, and the next workout with last and try for each exercise', 'Plan, History and Exercises tabs. Exercises lists every lift with its best set and opens its sheet', 'Tap a TO DO day to see and start it instead. Edit program lives here too']  },
  { v: '3.28.0', items: ['Workout: Log now lives in a fixed dock at the bottom under the rest timer, so it never scrolls away', 'A set rail replaces the circles: logged sets show their numbers, tap one to fix it', 'After the last set of an exercise the dock says Next and opens the next exercise when you tap it']  },
  { v: '3.27.0', items: ['Text sizes are real sizes now, no zoom: Small, Medium and Large change the text, and nothing is smaller than 12 px', 'Energy is amber in every theme; carbs, fat and fiber are plain bars with their names', 'Light theme danger and energy colors are easier to read']  },
  { v: '3.26.0', items: ['Today: theme button moved to Me only, the morning asks for your weigh-in, empty rings are a dashed outline', 'Fuel: energy is amber everywhere, date shown once, empty meals collapse into one line', 'Insights: training counts this calendar week, so far until Sunday. Tags help is behind an (i)', 'Over your protein goal now says Met, and fat within 5% of its range counts as in range', 'Messages show at the bottom near your thumb', 'Old workouts open in the finish screen, with Delete at the bottom', 'Light theme Move and Rest are easier to tell apart']  },
  { v: '3.25.0', items: ['Today: the big food suggestion is now a small Your usual row. After 10 am it offers the food you log most at that meal, one tap to add', 'Barcode not found: take a photo of the nutrition table and AI fills in the numbers. The barcode is saved, so the next scan finds it instantly', 'One rule for personal records on every screen, including bodyweight exercises', 'Lifts volume and the CSV export count both sides for per-side exercises', 'Food you delete stays deleted when two phones sync', 'If your login expires, the app keeps working and asks you to sign in again instead of locking you out']  },
  { v: '3.24.0', items: ['Edit the last 7 days: open a day in Insights to change its steps, sleep and weight, or tap Edit food for this day to add, fix or remove food on that day']  },
  { v: '3.23.0', items: ['Size rebalanced: Medium is now 90%, between the old and new size', 'Page titles, the Today day name, card padding and Today rings are smaller. Set numbers and buttons keep their size']  },
  { v: '3.22.0', items: ['One back button style everywhere: a full size Back button at the top left']  },
  { v: '3.21.0', items: ['Exercise sheet: tap an exercise name on Today or the finish screen, or History in a workout, to see best set, estimated 1RM trend, last 5 sessions and your note']  },
  { v: '3.20.0', items: ['New finish screen: a one-line result (new bests, volume vs last time), time, sets and volume tiles, and each top set drawn against last time', 'Edit and Done sit side by side']  },
  { v: '3.19.0', items: ['Same status words everywhere: MET, TO GO, OVER, SHORT, NOT LOGGED', 'The 80% rule now applies on every screen, so a day header and its rows always agree']  },
  { v: '3.18.0', items: ['Today has one main card: Next up with a big Start button. The day strip and the extra Train button are gone', 'New default colors that are easier to tell apart: Move white, Rest slate, Protein blue, Energy amber', 'Suggestions sit under your rings instead of on top']  },
  { v: '3.17.0', items: ['The rest timer lives in a bar at the bottom of the workout: big countdown, ready and max marks, +30 s and Skip. It stays visible while you scroll and after an exercise is done'] },
  { v: '3.16.0', items: ['Everything is bigger: Medium is now full size (Small and Large around it)', 'Small labels are at least 11 px, and small buttons are easier to hit', 'NEW BEST is a filled tag with how much you beat it by', 'The set you just logged flashes in the line of sets', 'Energy has its own amber color, so it no longer looks like protein', 'Workout summary values line up on the right', 'Edit mode no longer paints every exercise green', 'Fixed the empty box peeking at the top of the screen'] },
  { v: '3.15.0', items: ['Sync no longer overwrites data that came from another device', 'Editing a workout keeps rest times, and EACH SIDE there changes only that workout', 'Insights week arrows work again', 'Main buttons use the deeper blue for better contrast', 'Logging 0 kg or 0 reps asks you to tap again first', 'In lb, weight suggestions use your lb step', 'Importing a backup restores your settings, program edits and goals', 'Fixed a few labels: 1 set, steps goal, training per week, program name'] },
  { v: '3.14.5', items: ['Editing a finished workout has the EACH SIDE toggle for each exercise'] },
  { v: '3.14.4', items: ['Weight and reps boxes line up: labels, numbers and the - and + buttons sit at the same height'] },
  { v: '3.14.3', items: ['Rest timer bubble removed (the rest timer stays inside the set card)', '+ and - under weight and reps, and the note button, are now centered'] },
  { v: '3.14.2', items: ['EACH SIDE toggle next to WEIGHT on every exercise with weight'] },
  { v: '3.14.1', items: ['Exercises you have not started show all dashed circles, so only the one you are doing has the ring'] },
  { v: '3.14.0', items: ['New set indicators: numbered circles (check = logged, ring = now, dashed = to do), "Set 3 of 4", and a line of what you logged. Tap a logged set to fix its weight and reps, or remove it', 'Edit workout button on the finished summary and on Today after a workout is done'] },
  { v: '3.13.1', items: ['Buttons that were dark text on blue are now white text on a deeper blue', 'The + menu now always closes when you pick something, including Resume workout'] },
  { v: '3.13.0', items: ['Set card: weight and reps are pre-filled with big minus and plus, and the button says exactly what it will log, for example Log 30 kg each x 10', 'After you log, the card shows Set N logged, NEW BEST, the change vs last time, one optional effort tap, and the rest timer inside the card', 'The rest timer no longer pops up over the screen on its own'] },
  { v: '3.12.0', items: ['Weight per side: Dumbbell and Smith exercises log "kg each side" with the total shown, volume counts both sides, and a switch plus optional bar weight live in More', 'Effort (6 to 10) is now on by default, sits in the set card before you log, and each logged set shows its RPE', 'Estimate with AI is a full-width button under Saved, Scan and Search'] },
  { v: '3.11.1', items: ['Fixed the check mark in the This week strip'] },
  { v: '3.11.0', items: ['Today: smooth solid rings replace the tick rings, a greeting, a Next up suggestion built from your protein gap and saved foods, and a This week strip', 'Me, Look and units: Metric colors with Standard, Color-safe (blues, yellows, white) and One color', 'Tap a ring to see its status in words'] },
  { v: '3.10.1', items: ['Goals are not strict: a slider in Goals sets what counts as met (default 80%). It drives Today, Fuel, Insights and the weekly review', 'Protein at 118 of 140 g now reads MET AT 80%, with the amount left shown', 'Energy uses a band of plus or minus 10%', 'Fat is a range with a LOW, IN RANGE or HIGH tag, and a Recommend button that builds the range from your calories with the steps shown'] },
  { v: '3.10.0', items: ['Workout saved shows the top set of each exercise with NEW BEST, one note box with tags, and a Done button that stays in view', 'Weekly review tags are words in outline boxes: ON TARGET within 5%, or how far under or over', 'Muscle sets: an outlined 10 to 20 box with the numbers written, and LOW, IN RANGE or HIGH with sets to go', 'Lifts tab: icons removed, empty weeks are dots, exercise progress opens on your latest exercise, and Body matches Today', 'Check-in has nothing pre-selected', 'Today sentence is shorter, the Fuel add box has no gap, and the rest timer no longer covers the last exercise'] },
  { v: '3.9.0', items: ['When a workout is done for the day, Today and Train show a done card with the result and NEW BEST, and the next workout becomes a quiet row with Start anyway', 'The next set starts at the weight you just logged. Last week stays one tap away', 'Fuel shows your status first, with a compact add box. Meals are tappable to edit, and Remove lives in the edit sheet', 'Body is one card with progress to goal and the weigh-in boxes. Supplement ticks are redrawn, and the popup is titled Add supplement', 'Quick add has icons. Insights charts are shorter and show a dot for days with nothing logged'] },
  { v: '3.8.1', items: ['Exercise title is now the name and the plan, like Leg Press 3 x 10-15', 'Open exercise shows only the strip, logged sets and the current set. Notes, coach tip, replace, add set and step are under More', 'Effort picker shows only under the set you just logged'] },
  { v: '3.8.0', items: ['Every exercise shows a set strip and Set N of M, so you always know where you are', 'A set you just logged flashes with a check, and every logged set says how it compares with last time', 'When an exercise is finished it closes into a tinted DONE card with the top set, and NEW BEST if you beat your record. You pick the next exercise yourself'] },
  { v: '3.7.3', items: ['Fuel: protein gets a big number and bar, energy a bar, and carbs, fat and fiber small tiles. Easier to read than the tick bars', 'You can now edit a logged meal: name, meal, calories and nutrients. Tap Edit next to Remove'] },
  { v: '3.7.2', items: ['Every popup now has a close button (x) at the top that stays visible while you scroll, so you never have to scroll down to find Cancel'] },
  { v: '3.7.1', items: ['Today: the session card starts short, with the first exercise and the Start button. Tap Show all exercises to open the full list'] },
  { v: '3.7.0', items: ['Me is shorter: goals, program, look and units, training, and a More group. Nutrition and AI and Data and sync now open their own pages', 'Fuel: a one line summary, tick gauges for energy, protein, carbs, fat and fiber, and a protein week chart', 'Insights replaces Trends: four tabs, Week, Lifts, Body and Log. Week has a plain sentence over each chart. Filled bar means goal hit, outline means missed, so it never depends on color'] },
  { v: '3.6.2', items: ['Reps row is now a swipe strip from 1 to 50: drag it sideways with no scroll bar, tap a number to pick it. The picked number stays centered'] },
  { v: '3.6.1', items: ['Log set button: the line under it is now full strength and easy to read. Rep numbers are centered in their circle'] },
  { v: '3.6.0', items: ['New set card: tap the weight to type it, quick chips (minus, last time, try, plus), reps as one tap numbers inside your target, and one big Log set button that shows the rest time. Finished sets fold into a short list, tap one to undo', 'Today: every exercise on the session card shows last time and the weight to try', 'Today: a Body strip with your weight trend and one sentence', 'Gauges keep their own color even when empty, and show what is left instead of a dash'] },
  { v: '3.5.0', items: ['New look: calmer colors, cleaner type, a sun or moon button on Today to switch light and dark', 'New bottom bar: Today, Train, a big + for Quick add, Fuel and Insights. Me is behind your initial on Today', 'New Today: a tape of your program days with one tap to start, gauges for today with a plain sentence, then your coach note and Daily', 'Fuel, Insights and Me get the new look in the next update'] },
  { v: '3.4.0', items: ['Program editor in Me: rename, reorder, add and remove days and exercises, change sets, reps and rest. Past workouts are never changed', 'Workout log: when last time hit the top of the rep range, a grey try-weight shows under each set. Tap it to use it'] },
  { v: '3.3.0', items: ['Supplements: new Before workout and During workout timing, and a Tick it for me setting (Manual, Training days, Every day). Auto ticks show an AUTO tag and you can untick them. Every day only ticks today, never past days'] },
  { v: '3.2.0', items: ['Today is shorter: check-in, supplements and sleep are in one folded Daily section', 'Water tracking removed. Sleep is now typed as bed and wake times only', 'Only the training streak is kept', 'New Me, Usage: a private count of what you use, to decide what stays', 'After each workout you can leave a quick note about anything that annoyed you'] },
  { v: '3.1.2', items: ['Fuel: your saved foods are folded into one row you can open, with a search box. Matching foods still pop up while you type'] },
  { v: '3.1.1', items: ['Supplements: type the product and how much you take, and the AI looks up the label and works out what one dose gives you (caffeine, citrulline and so on). Check and edit before saving. Caffeine today shows on the stack'] },
  { v: '3.1.0', items: ['Daily check-in on Today: energy, soreness, stress and sleep quality, each on a 1 to 5 scale with words. Anytime, skip freely', 'Water tracking with quick add and undo, goal set in Goals', 'Supplements: add your own with dose and timing, tick them off each day', 'Sleep: type bed and wake time and the hours fill in', 'Streaks: days logged, training weeks and water goal days'] },
  { v: '3.0.0', items: ['Internal clean-up: the app code is split into several files so new features come faster and safer. Nothing should look different', 'Accessibility: clearer focus outlines and labels'] },
  { v: '2.9.0', items: ['Cloud accounts: log in with your username and password on any phone, and your data is backed up and synced automatically. You will need to log in once more after this update', 'Me shows the sync status and a Sync now button. Delete all data now also deletes your cloud copy'] },
  { v: '2.8.0', items: ['Notes on every exercise: a note dot, quick tags (Too heavy, Too easy, Pain, Form check, Change machine) and machine settings. They show up next time, and a new Notes tab in Trends lists them all', 'Rest timer: hiding it now shrinks it to a small round button you can drag. It keeps running and opens when tapped. Stop is only inside the open timer', 'Skip an exercise (with a reason) or add an exercise to today\'s workout'] },
  { v: '2.7.0', items: ['Trends: new Muscles tab (hard sets per muscle each week), Body tab (measurements and progress photos) and Review tab (weekly numbers, tips and an optional AI coach note)', 'Warm-up sets, optional how-hard rating per set (turn on in Me), and a deload week suggestion', 'Scan a barcode in Fuel to find a product', 'Switch between kg and lb, cm and inches in Me', 'Export workouts, food and body as CSV', 'Home screen shortcuts: hold the app icon'] },
  { v: '2.6.0', items: ['Goal can be both Lose fat and Build muscle (body recomposition)', 'Safer recommendations: calorie floor, health check and an option to hide calories', 'AI asks your OK before sending anything to Google', 'Backup reminder every week, fonts now stored in the app, easier keyboard and screen reader use'] },
  { v: '2.5.0', items: ['Users: each person logs in to their own program and their own data', 'Profile and AI recommendations for steps, calories, protein, carbs, fat, fiber and sleep', 'Update now asks first, then shows what is new'] },
  { v: '2.4.0', items: ['Meals: breakfast, snacks, lunch and dinner, picked from your text or with a tap'] },
  { v: '2.3.0', items: ['Today reworked: Fuel first, Next up with the program, compact Day Score', 'Bigger food box'] },
  { v: '2.2.0', items: ['Rest timer: adjust, start, pause, stop and log the rest'] }
];
const USERS = window.USERS || [];
let USER = null;
try { const id = localStorage.getItem('mx.user') || '', h = localStorage.getItem('mx.auth'); USER = window.MXSYNC ? (window.MXSYNC.has() ? USERS.find(u => u.id === id) || null : null) : (USERS.find(u => u.id === id && u.hash === h) || (!id && USERS[0] && USERS[0].hash === h ? USERS[0] : null)); } catch (e) {}
const KP = USER && !USER.legacy ? 'mx.' + USER.id + '.' : 'mx.';
const K = k => KP + k.slice(3);
const P = (USER && window.PROGRAMS && window.PROGRAMS[USER.program]) || window.PROGRAM, DAYS = P.days;
const PROG_ORIG = JSON.parse(JSON.stringify({ weeks: P.weeks, days: P.days }));

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const rnd = x => Math.round(x * 100) / 100;
const clone = o => JSON.parse(JSON.stringify(o));
const fd = t => new Date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
function fdur(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0');
}
function LSget(k, d) { try { const v = localStorage.getItem(K(k)); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function markFoodDel(id) {
  if (!id) return; const t = LSget('mx.fooddel', {}), cut = Date.now() - 30 * 864e5;
  Object.keys(t).forEach(x => { if (t[x] < cut) delete t[x]; }); t[id] = Date.now(); LSset('mx.fooddel', t);
}
function LSset(k, v) {
  try { localStorage.setItem(K(k), JSON.stringify(v)); return true; }
  catch (e) { toast('Could not save. Storage may be full or blocked.'); return false; }
}
function toast(m) {
  if (skUp()) { SX.toast(m); return; }
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
  const tb = document.querySelector('.dock') || document.querySelector('.tbar') || document.querySelector('.sumbar'), nav = document.querySelector('.nav, nav'); t.style.bottom = ((tb ? tb.offsetHeight : 0) + (nav && !tb ? nav.offsetHeight : 0) + 16) + 'px';
  t.textContent = m; t.className = 'show';
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.className = ''; }, 2600);
}

/* ---------- state ---------- */
let sessions = LSget('mx.sessions', []);        // completed workouts
let active = LSget('mx.active', null);          // workout in progress
let editing = null;                             // past session being edited (memory only)
let settings = Object.assign({ inc: {}, sound: true, vibrate: true, override: null }, LSget('mx.settings', {}));
settings.ai = Object.assign({ key: '', model: 'gemini-3.1-flash-lite' }, settings.ai || {});
settings.goals = Object.assign({ steps: 10000, sleep: 8, protein: 130 }, settings.goals || {});
if (!settings.scale3) { settings.scale = settings.scale2 ? ({ 1: 0.9, 1.1: 1, 0.9: 0.9 }[settings.scale] || 0.9) : ({ 0.72: 0.82, 0.8: 0.9, 0.9: 1 }[settings.scale] || 0.9); settings.scale2 = settings.scale3 = true; }
let timer = LSget('mx.timer', null);
let daily = LSget('mx.daily', {});             // {YYYY-MM-DD: {steps, sleep}}
const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const saveDaily = () => { NX.hold(); return LSset('mx.daily', daily); };
let food = LSget('mx.food', {});               // {YYYY-MM-DD: [{id, t, name, kcal, p, c}]}
const saveFood = () => LSset('mx.food', food);
let myfoods = LSget('mx.myfoods', []);        // [{id, name, kcal, p, c, n, last}]
const saveMy = () => LSset('mx.myfoods', myfoods);
let dbRes = [];
let notes = LSget('mx.notes', {});            // {exerciseName: {machine, note, tags, at}}
let notelog = LSget('mx.notelog', []);        // [{t, name, note, tags}]
const saveNotes = () => { LSset('mx.notes', notes); LSset('mx.notelog', notelog); };
const NTAGS = ['Too heavy', 'Too easy', 'Pain', 'Form check', 'Change machine'];
/* Re-read synced data from storage into memory. Sync calls this after it pulls from the cloud,
   so an old in-memory copy is never written back over newer data. */
function reloadData() {
  sessions = LSget('mx.sessions', []);
  const key = (settings.ai || {}).key || '';
  settings = Object.assign({ inc: {}, sound: true, vibrate: true, override: null }, LSget('mx.settings', {}));
  settings.ai = Object.assign({ key: '', model: 'gemini-3.1-flash-lite' }, settings.ai || {});
  if (!settings.ai.key) settings.ai.key = key;
  settings.goals = Object.assign({ steps: 10000, sleep: 8, protein: 130 }, settings.goals || {});
  daily = LSget('mx.daily', {}); food = LSget('mx.food', {}); myfoods = LSget('mx.myfoods', []);
  notes = LSget('mx.notes', {}); notelog = LSget('mx.notelog', []);
  try { meas = LSget('mx.meas', {}); } catch (e) {}
  try { feedback = LSget('mx.feedback', []); } catch (e) {}
}
window.mxReloadData = () => {
  reloadData();
  const ae = document.activeElement, typing = ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName);
  if (typing || wDrag || skUp() && SX.busy()) { window.mxNeedRender = true; return; }
  try { applyTheme(); render(); } catch (e) {}
};
document.addEventListener('focusout', () => setTimeout(() => {
  if (!window.mxNeedRender) return; const ae = document.activeElement;
  if (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName) || skUp() && SX.busy()) return;
  window.mxNeedRender = false; try { applyTheme(); render(); } catch (e) {}
}, 350));
/* Keep the last 20 app errors and sync them, so bugs can be found without a screenshot. No personal data. */
function logErr(m, src) {
  try {
    const l = LSget('mx.errs', []), msg = String(m || 'error').slice(0, 200), p = l[l.length - 1];
    if (p && p.m === msg && p.v === VERSION) { p.n = (p.n || 1) + 1; p.t = Date.now(); } else l.push({ t: Date.now(), v: VERSION, w: view.name, m: msg, s: String(src || '').split('/').pop().slice(0, 60) });
    localStorage.setItem(K('mx.errs'), JSON.stringify(l.slice(-20)));
  } catch (e) { /* never let the logger break the app */ }
}
window.addEventListener('error', e => { if (e.message) logErr(e.message, (e.filename || '') + ':' + (e.lineno || '')); });
window.addEventListener('unhandledrejection', e => { const r = e.reason; logErr((r && r.message) || r, 'promise'); });
let fabMoved = false;
let view = { name: 'home', params: {} };
let open = 0;
let persisted = null;

const slot = {};
if (settings.prog && settings.prog.days && settings.prog.days.length) { P.weeks = settings.prog.weeks; DAYS.length = 0; settings.prog.days.forEach(d => DAYS.push(JSON.parse(JSON.stringify(d)))); }
DAYS.forEach(d => d.exercises.forEach((e, n) => { e.id = e.id || (d.key + '-' + n); slot[e.id] = e; }));
const dayOf = k => DAYS.find(d => d.key === k);
const isNW = name => DAYS.some(d => d.exercises.some(e => e.name === name && e.noWeight));
const saveSessions = () => LSset('mx.sessions', sessions);
const saveSettings = () => LSset('mx.settings', settings);
const saveTimer = () => { LSset('mx.timer', timer); NX.rest(); };
const cur = () => (view.params.edit ? editing : active);
const persist = () => { if (!view.params.edit) { LSset('mx.active', active); NX.rest(); } };

const doneCount = s => s.exercises.reduce((n, x) => x.skipped ? n : n + x.sets.filter(t => t.done).length, 0);
const totalCount = s => s.exercises.reduce((n, x) => x.skipped ? n : n + x.sets.length, 0);
const exOpt = name => { const o = (settings.exOpts || {})[name]; if (o) return o; return /dumbbell|smith|\bdb\b/i.test(name || '') ? { ps: true, bar: 0 } : { ps: false, bar: 0 }; };
/* what an exercise is done with, worked out from its name: stack, bar, bell, body, or null when the name does not say */
function gearOf(n) {
  const t = n.toLowerCase(), has = r => r.test(t);
  if (has(/smith|landmine|trap.?bar/)) return 'bar';
  if (has(/dumb|\bdbs?\b|kettle|goblet|arnold|hammer curl|farmer|concentration/)) return 'bell';
  if (has(/barbell|\bbb\b|ez.?bar/)) return 'bar';
  if (has(/machine|cable|rope|pull.?down|push.?down|press.?down|pec.?deck|fly|leg (press|ext|curl)|calf|supported|seated row|crossover|hack|adduct|abduct|pallof|face.?pull|preacher|pull.?through|lat raise/)) return 'stack';
  if (has(/deadlift|\brdl\b|skull|good morning|bench press|overhead press|military|squat|hip thrust|bent.?over|clean|snatch|shrug/)) return 'bar';
  if (has(/pull.?up|chin.?up|push.?up|press.?up|\bdips?\b|crunch|sit.?up|leg raise|knee raise|tibialis|pistol|nordic|burpee|lunge|step.?up|hanging|body.?weight|back extension/)) return 'body';
  return null;
}
/* The bar has a weight of its own. The one picked for the exercise (exOpts.bar, or nb for no bar), else a guess:
   10 kg for curls and skull crushers (EZ bar), 20 kg for the rest. A Smith bar differs per machine, so it counts as 0 until it is set. */
const barList = () => UW() === 'lb' ? [['Big bar', 45], ['Short bar', 35], ['EZ bar', 20], ['No bar', 0]] : [['Big bar', 20], ['Short bar', 15], ['EZ bar', 10], ['No bar', 0]];
function barOf(name) {
  const o = (settings.exOpts || {})[name] || {}, n = String(name || ''); if (o.bar > 0 || o.nb) return o.bar || 0;
  if (((settings.exKind || {})[n] || gearOf(n)) !== 'bar' || /smith|landmine/i.test(n)) return 0;
  return rnd(fw(barList()[/curl|skull|ez.?bar|tricep/i.test(n) ? 2 : 0][1]));
}
/* keeps what is already set for the exercise */
const setExOpt = (n, o) => { const e = exOpt(n); settings.exOpts = Object.assign({}, settings.exOpts, { [n]: Object.assign({ ps: e.ps, bar: 0 }, (settings.exOpts || {})[n], o) }); saveSettings(); };
/* workouts saved before a bar was known count the bar of today, so totals compare like with like */
const loadOf = (x, t) => x.ps ? 2 * t.w + (x.bar != null ? x.bar : barOf(x.name)) : t.w;
const volume = s => s.exercises.reduce((v, x) => v + x.sets.reduce((a, t) => a + (t.done ? loadOf(x, t) * t.r : 0), 0), 0);
const score = (w, r) => (w > 0 ? w * (1 + r / 30) : r);   // estimated 1RM, or reps for bodyweight work
const sortedDesc = () => sessions.slice().sort((a, b) => b.finishedAt - a.finishedAt);
/* Is a newer version on the site? Reads only the first lines of js-core.js, at most every 20 minutes, and stays silent offline. newVer is '' or its number */
let newVer = '', newAt = 0;
const newer = (a, b) => { const x = a.split('.'), y = b.split('.'); for (let i = 0; i < 3; i++) if (+x[i] !== +y[i]) return +x[i] > +y[i]; return false; };
async function checkNew() {
  if (Date.now() - newAt < 12e5) return; newAt = Date.now();
  try {
    const r = await fetch('./js-core.js?fresh=' + newAt, { cache: 'no-store', headers: { Range: 'bytes=0-1023' } }), m = r.ok && (await r.text()).match(/VERSION = '(\d+\.\d+\.\d+)'/); if (!m) { newAt = 0; return; }
    newVer = newer(m[1], VERSION) ? m[1] : ''; if (newVer && typeof SX !== 'undefined' && SX.ready && SX.top && SX.top.id === 'you') SX.re();
  } catch (e) { newAt = 0; }
}
/* Dumbbells go up in 2 or 2.5 kg, depending on the gym: one choice for all of them (settings.bellInc, unset is 2.5).
   A step set for one exercise still wins. bellW puts a weight on the gym's rack, so 42.5 becomes 42 in a gym with steps of 2 */
const isBell = n => ((settings.exKind || {})[n] || gearOf(String(n || ''))) === 'bell';
const getInc = ex => settings.inc[ex.name] || (settings.bellInc && isBell(ex.name) ? settings.bellInc : 2.5);
const bellW = (n, w) => { const s = settings.bellInc; return !s || !(w > 0) || UW() !== 'kg' || settings.inc[n] || !isBell(n) ? w : Math.max(s, rnd(Math.ceil(w / s - .5) * s)); };
function setBell(v) {
  const inc = Object.assign({}, settings.inc); Object.keys(inc).forEach(n => { if (isBell(n) && (inc[n] === 2 || inc[n] === 2.5)) delete inc[n]; }); settings.inc = inc; settings.bellInc = v; saveSettings();
  if (active) { active.exercises.forEach(x => x.sets.concat(x.warm || []).forEach(t => { if (!t.done) t.w = bellW(x.name, t.w); })); persist(); }
}
const restTxt = r => ((r[0] >= 120 && r[0] % 60 === 0 && r[1] % 60 === 0)
  ? (r[0] / 60) + '-' + (r[1] / 60) + ' min' : (r[0] === r[1] ? r[0] + 's' : r[0] + '-' + r[1] + 's'));
const fmtSets = (ex, sets) => sets.map(t => (ex.noWeight ? t.r : r1(dw(t.w)) + 'x' + t.r)).join(', ');

/* ---------- progression ---------- */
/* Workouts can be done in any order. Next is the first one not done yet in the current week,
   and a new week starts only when all of them are done (or when picked in Change what is next). */
function nextWorkout() {
  if (settings.override) return settings.override;
  const l = sortedDesc()[0];
  if (!l) return { week: 1, dayKey: DAYS[0].key };
  const did = new Set(sessions.filter(s => s.week === l.week).map(s => s.dayKey)), d = DAYS.find(x => !did.has(x.key));
  return d ? { week: l.week, dayKey: d.key } : { week: l.week + 1, dayKey: DAYS[0].key };
}

/* Weights logged before EACH SIDE was turned on (or after it was turned off) are converted to the
   exercise's current basis, so "last time", Try and deltas compare like with like. */
function sideConv(x, ds, name) {
  const f = (x.ps ? 2 : 1) / (exOpt(name).ps ? 2 : 1);
  return f === 1 ? ds : ds.map(t => Object.assign({}, t, { w: Math.round(t.w * f * 4) / 4 }));
}
/* a lift made lighter for one day (adj) never sets the next weights. If there is nothing else, it is better than no history */
function prevFor(ex, excludeId, any) {
  const list = sortedDesc().filter(s => s.id !== excludeId);
  for (const s of list) {
    const x = s.exercises.find(y => y.slotId === ex.id && y.name === ex.name && (any || !y.adj)), ds = x && x.sets.filter(t => t.done);
    if (ds && ds.length) return { s, sets: sideConv(x, ds, ex.name), same: true };
  }
  for (const s of list) {
    const x = s.exercises.find(y => y.name === ex.name && (any || !y.adj)), ds = x && x.sets.filter(t => t.done);
    if (ds && ds.length) return { s, sets: sideConv(x, ds, ex.name), same: false };
  }
  return any ? null : prevFor(ex, excludeId, true);
}

function suggest(ex, prev) {
  if (!prev) return { tag: 'FIRST TIME', text: `No history yet. Pick a weight you can move cleanly for about ${ex.lo} reps, then log it.` };
  const ps = prev.sets, topW = Math.max(...ps.map(t => t.w));
  const allTop = prev.same && ps.length >= ex.sets && ps.every(t => t.r >= ex.hi);
  if (allTop) {
    if (ex.noWeight) return { tag: 'TOP OF RANGE', text: `Every set reached ${ex.hi} reps. Make it harder: slower tempo or more resistance.` };
    const nw = UW() === 'kg' ? Math.max(bellW(ex.name, topW + getInc(ex)), topW) : rnd(fw(r1(dw(topW)) + incD(ex)));
    return { tag: 'ADD WEIGHT', text: `Every set reached ${ex.hi} reps last time. Try ${r1(dw(nw))} ${UW()} and build reps back up.`, apply: nw };
  }
  const src = prev.same ? '' : ` Last numbers are from ${(dayOf(prev.s.dayKey) || {}).name || 'another day'}, where the rep range may differ.`;
  return { tag: 'BEAT LAST TIME', text: `Match last time, then add a rep. Goal: every set at ${ex.hi} reps.${src}` };
}

/* a workout not started yet, with the numbers of last time in every set */
function newSession(sel) {
  const day = dayOf(sel.dayKey) || DAYS[0];
  return {
    id: uid(), week: sel.week, dayKey: day.key, name: day.name, startedAt: Date.now(), deload: deloadOn() || undefined,
    exercises: day.exercises.map(ex => {
      const prev = prevFor(ex);
      const sets = [...Array(deloadOn() ? Math.max(1, Math.ceil(ex.sets / 2)) : ex.sets)].map((_, i) => {
        const p = prev ? (prev.sets[i] || prev.sets[prev.sets.length - 1]) : null;
        return { w: ex.noWeight ? 0 : (p ? bellW(ex.name, p.w) : 0), r: p ? p.r : ex.lo, done: false };
      });
      return { slotId: ex.id, name: ex.name, pair: ex.pair, sets };
    })
  };
}
/* `made` is one from newSession that already has its first weights picked */
function startSession(sel, made) {
  active = made ? Object.assign(made, { startedAt: Date.now() }) : newSession(sel);
  settings.override = null; saveSettings(); LSset('mx.active', active);
  open = 0; go('workout');
}

/* When did this workout really happen? Finish is sometimes tapped a day or more later, so use the times
   the sets were logged: split them where there is a gap over 3 hours and keep the biggest group.
   A normal workout (last set under 3 hours ago) still ends when Finish is tapped. */
function workoutTimes(c, now) {
  const GAP = 3 * 36e5, at = c.exercises.flatMap(x => x.sets.filter(t => t.done && t.at).map(t => t.at)).sort((a, b) => a - b);
  if (!at.length) return now - c.startedAt > 2 * GAP ? { start: c.startedAt, end: c.startedAt + 36e5 } : { start: c.startedAt, end: now };
  const g = [[at[0]]];
  for (let i = 1; i < at.length; i++) { if (at[i] - at[i - 1] > GAP) g.push([]); g[g.length - 1].push(at[i]); }
  const b = g.reduce((m, x) => (x.length > m.length ? x : m)), first = b[0], last = b[b.length - 1];
  return { start: c.startedAt <= first && first - c.startedAt <= GAP ? c.startedAt : first, end: b === g[g.length - 1] && now - last <= GAP ? now : last };
}
function finishWorkout(quiet) {
  const c = active, wt = workoutTimes(c, Date.now()), late = dkey(wt.end) !== todayKey();
  const s = {
    id: c.id, week: c.week, dayKey: c.dayKey, name: c.name, startedAt: wt.start, finishedAt: wt.end, deload: c.deload, adj: c.fx ? 1 : undefined, skipped: c.exercises.filter(x => x.skipped && !x.sets.some(t => t.done)).map(x => ({ name: x.name, why: x.skipWhy || '' })), note: '', updatedAt: Date.now(),
    exercises: c.exercises.map(x => ({ slotId: x.orig ? null : x.slotId, name: x.name, nw: x.nw, pair: x.pair, adj: x.low ? 1 : undefined, ps: exOpt(x.name).ps || undefined, bar: exOpt(x.name).ps ? barOf(x.name) || (exOpt(x.name).nb ? 0 : undefined) : undefined, sets: x.sets.filter(t => t.done).map(t => ({ w: t.w, r: t.r, done: true, rest: t.rest, rpe: t.rpe })), cut: (x.cut || []).length || undefined, warm: (x.warm || []).filter(t => t.done).map(t => ({ w: t.w, r: t.r, done: true })) })).filter(x => x.sets.length)
  };
  sessions.push(s); saveSessions();
  active = null; LSset('mx.active', null);
  timer = null; saveTimer();
  settings.override = null; saveSettings();
  if (!late && typeof autoSupps === 'function') autoSupps('train');
  if (quiet) { toast(s.name + ' saved, ' + doneCount(s) + (doneCount(s) === 1 ? ' set' : ' sets')); return; }
  go('summary', { id: s.id }, true);
  if (late) toast('Saved on ' + fd(wt.end) + ', the day you trained');
}

function setW(c, i, j, nw) {
  const sets = c.exercises[i].sets, old = sets[j].w;
  sets[j].w = nw;
  for (let k = j + 1; k < sets.length; k++) if (!sets[k].done && sets[k].w === old) sets[k].w = nw;
}
function syncInputs(i) {
  const c = cur(); if (!c) return;
  document.querySelectorAll('input[data-i="' + i + '"]').forEach(el => {
    if (el.dataset.act !== 'w-in' && el.dataset.act !== 'r-in') return;
    const t = c.exercises[i].sets[+el.dataset.j];
    if (t) el.value = (el.dataset.act === 'w-in' ? dw(t.w) : t.r) || '';
  });
}

/* ---------- rest timer ---------- */
const tel = t => ((t.acc || 0) + (t.state === 'run' && t.start ? (Date.now() - t.start) / 1000 : 0));
function startTimer(min, max, next, ref, force) {
  const run = force || settings.autoStart !== false;
  timer = { state: run ? 'run' : 'idle', start: run ? Date.now() : null, acc: 0, min, max, f1: 0, w: 0, pop: false, next: next || '', ref: ref || null };
  saveTimer();
}
/* The rest is over and nobody has to tap: the next set counts as started, and the rest is written on the set before it. */
const setOn = () => !!(timer && timer.ref && timer.state !== 'idle' && tel(timer) >= timer.min);
function restDone() {
  const f = timer && timer.ref, x = f && active && active.exercises[f.i], t = x && x.sets[f.j];
  if (t && t.done && t.rest !== timer.min) { t.rest = timer.min; LSset('mx.active', active); }
}
/* What comes after this rest: {title: the set, text: exercise and weight, after: what follows the last set}. */
function restNext() {
  const c = active; if (!c || !timer || !timer.ref) return null;
  const i = c.exercises[open] && wlOp(c.exercises[open]) ? open : wlNext(c, open < 0 ? -1 : open), x = c.exercises[i]; if (!x) return null;
  const m = wlMate(c, i), pm = m >= 0 && wlOp(c.exercises[m]) ? c.exercises[m] : null, wlDn = e => e.sets.filter(t => t.done).length;   // the other one of a superset, while it has sets left
  const ex = exOf(x), n = x.sets.length, j = x.sets.findIndex(t => !t.done), t = x.sets[j], k = c.exercises.findIndex((y, m) => m > i && wlOp(y)), y = c.exercises[k >= 0 ? k : c.exercises.findIndex((q, m) => m !== i && wlOp(q))];
  return { title: 'Set ' + (j + 1) + ' of ' + n, text: x.name + ', ' + (ex.noWeight || !t.w ? '' : r1(dw(t.w)) + ' ' + UW() + (exOpt(x.name).ps ? ' each side' : '') + ' \u00d7 ') + (t.r || 0) + (ex.noWeight || !t.w ? ' reps' : ''), after: pm && wlDn(pm) <= wlDn(x) ? 'Then ' + pm.name + ', no rest' : j < n - 1 ? '' : pm ? 'Last set. Then ' + pm.name : y ? 'Last set. Then ' + y.name : 'Last set of the workout' };
}
function stopTimer(log) {
  if (!timer) return;
  const el = Math.round(Math.min(tel(timer), timer.min)), ref = timer.ref;
  if (log && el > 0 && ref && active && active.exercises[ref.i] && active.exercises[ref.i].sets[ref.j]) { active.exercises[ref.i].sets[ref.j].rest = el; persist(); toast('Rest logged: ' + fdur(el * 1000)); }
  timer = null; saveTimer();
}
let actx = null;
function unlockAudio() {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {}
}
function beep(n) {
  if (!settings.sound || !actx) return;
  try {
    for (let i = 0; i < n; i++) {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = 880; g.gain.value = 0.18; o.connect(g); g.connect(actx.destination);
      const t = actx.currentTime + i * 0.25; o.start(t); o.stop(t + 0.15);
    }
  } catch (e) {}
}
function buzz(p) { if (settings.vibrate && navigator.vibrate) navigator.vibrate(p); }
/* one long at 10 seconds left, two short at 5, three strong ones and a beep when the set starts. The Android app does the same with the screen locked (Buzz.kt) */
function alertUser(left) {
  if (NX.rang(left)) return;
  if (left) buzz(left === 10 ? 400 : [250, 150, 250]); else { beep(3); buzz([500, 150, 500, 150, 800]); }
}
function tick() {
  const c = cur(), el = $('#elapsed');
  if (el && c) el.textContent = fdur(Date.now() - c.startedAt);
  restRow(); if (hzOn()) hzTick(); if (skOn()) skTick();
  if (!timer) return;
  const st = timer.state || 'run', s = tel(timer);
  if (st === 'run') {
    if (!timer.f1 && s >= timer.min) {
      timer.f1 = 1; restDone(); saveTimer(); alertUser(0);
    }
    const left = timer.min - s, w = left <= 0 ? 0 : left <= 5 ? 5 : left <= 10 ? 10 : 0;
    if (w && timer.w !== w) { timer.w = w; saveTimer(); if (left > w - 2 && timer.min > w) alertUser(w); }
  }
  const ready = st !== 'idle' && s >= timer.min, rem = Math.max(0, timer.min - s);
  const wt = document.querySelector('[data-wt]'); if (wt) wt.textContent = ready ? 'GO' : fdur(Math.ceil(rem) * 1000);
  const pp = $('#pp-time');
  if (pp) {
    pp.textContent = st === 'idle' ? fdur(timer.min * 1000) : ready ? 'GO' : fdur(Math.ceil(rem) * 1000);
    $('#pp-label').textContent = st === 'idle' ? 'READY TO START' : st === 'pause' ? 'PAUSED' : setOn() ? 'SET STARTED' : ready ? 'REST IS OVER' : 'REST';
    $('#pp-sub').textContent = ready ? 'Rest was ' + fdur(timer.min * 1000) : 'of ' + fdur(timer.min * 1000);
    setTicks(st === 'idle' ? 0 : ready ? 1 : 1 - rem / timer.min);
    $('#pp-card').classList.toggle('ready', ready && st === 'run');
  }
  const ir = $('#ir-time'); if (ir) { ir.textContent = st === 'idle' ? fdur(timer.min * 1000) : ready ? 'GO' : fdur(Math.ceil(rem) * 1000); const f = $('#ir-fill'); if (f) f.style.width = (st === 'idle' ? 0 : Math.min(100, s / timer.max * 100)) + '%'; }
  const m = $('#tmr-main'); if (!m) return;
  const r2 = timer.min - s;
  m.textContent = st === 'idle' ? fdur(timer.min * 1000) : r2 > 0 ? fdur(Math.ceil(r2) * 1000) : '+' + fdur(-r2 * 1000);
  $('#tmr-lab').textContent = st === 'idle' ? 'Ready to start' : st === 'pause' ? 'Paused' : r2 > 0 ? 'Rest, ready at ' + fdur(timer.min * 1000) : (s < timer.max ? 'Ready. Up to ' + fdur(timer.max * 1000) : 'Rest is over');
  $('#tmr-fill').style.width = Math.min(100, s / timer.max * 100) + '%';
  const fs = $('#tfab-st'); if (fs) fs.textContent = st === 'idle' ? 'START' : st === 'pause' ? 'PAUSED' : ready ? 'READY' : 'REST';
  const fb = $('#tfab'); if (fb) fb.classList.toggle('rdy', ready && st === 'run');
}

/* ---------- wake lock ---------- */
let wl = null;
async function wake() {
  const need = skUp() ? SX.open === 'train' && !!active : view.name === 'workout';
  if (NX.on) { NX.awake(need); return; }
  try {
    if (need && !wl && navigator.wakeLock) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); }
    else if (!need && wl) { await wl.release(); wl = null; }
  } catch (e) {}
}

/* ---------- theme ---------- */
/* Carbon, Dusk and Horizon are dark looks: they ignore the Light and System themes, which come back with Classic. */
const LOOKS = { classic: ['Classic', 'Solid colors, one per widget'], carbon: ['Carbon', 'Near black, one accent color per widget'], dusk: ['Dusk', 'Evening sky with see-through cards'], horizon: ['Horizon', 'Blue that moves with your day and your sets'], stack: ['Stack', 'Your widgets over one stack, and weights you hold'] };
const lookOf = () => LOOKS[settings.look] ? settings.look : 'classic', lookOn = () => lookOf() !== 'classic';
function applyTheme() {
  const t = lookOn() ? 'dark' : settings.theme || 'system', r = t === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : t;
  document.documentElement.dataset.theme = r; document.documentElement.dataset.cs = settings.cs || '';
  if (lookOn()) document.documentElement.dataset.look = lookOf(); else delete document.documentElement.dataset.look;
  document.documentElement.style.zoom = '';
  document.documentElement.style.fontSize = ({ 0.82: 14, 0.9: 15, 1: 16 }[settings.scale || 0.9] || 15) + 'px';
  if (typeof NX !== 'undefined') NX.bars(r === 'light');
  const tc = $('#tc'); if (tc) tc.content = { carbon: '#08090b', dusk: '#262463', stack: '#0d0d0c' }[lookOf()] || (r === 'light' ? '#f1f2f7' : '#07080c');
  hzTheme();
}
try { matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if ((settings.theme || 'system') === 'system') applyTheme(); }); } catch (e) {}

/* ---------- navigation ---------- */
function go(name, params, replace) {
  { const sm = document.querySelector('#mdl.sheet'); if (sm) closeModal(); }
  if (name !== 'home') { wEd = false; }
  if (skHere()) { view = { name: 'home', params: {} }; SX.route(name, params || {}); return; }
  view = { name, params: params || {} };
  const st = { name: view.name, params: view.params };
  try { replace ? history.replaceState(st, '') : history.pushState(st, ''); } catch (e) {}
  try { window.scrollTo(0, 0); } catch (e) {}
  render();
}
window.addEventListener('popstate', e => { if (skUp()) { SX.pop(); return; } view = e.state || { name: 'home', params: {} }; render(); });
const ALIAS = { history: 'trends', progress: 'trends', settings: 'me' };
const tabOf = n => ({ exsheet: 'trends', workout: 'train', summary: 'train', info: 'train', session: 'trends', day: 'trends', goals: 'me', profile: 'me', usage: 'me', prog: 'me', progday: 'me', nutai: 'me', datasync: 'me' }[n] || n);

