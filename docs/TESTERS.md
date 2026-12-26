# Adding a tester

This repo is public: no tester names, programs or passwords in it. All of that lives in Supabase.

1. The owner adds the user in Supabase (Authentication, Users, Add user, Create new user): email `<username>@mx.app`, a temporary password, Auto Confirm on. A profile row is made by a trigger. Public sign-up must be off.
2. Add the program: a row in `programs` (`id`, `name`, `data` = `{weeks, days: [{key, name, blurb, exercises: [...]}]}`, same fields as program.js), then set `program_id` and `display_name` on the tester's row in `profiles`.
3. The owner gives the tester the username and temporary password. At the first sign in the app asks for a new password and marks the account with `pw_set`.

Without a program the app refuses the sign in, so a tester never lands on the owner's plan.
Forgotten password: the owner sets a new temporary one in Supabase and removes `pw_set` from `raw_user_meta_data`.
Test: `tools/users-test.js`.

## Demo user
One shared account with made-up data, so friends can see the app full. The account, its program and its data live only in Supabase; it has `pw_set` already, so nobody is asked for a new password.
In the Supabase SQL editor: `select private.demo_fill();` adds the days that are missing, up to today. It never erases anything, so what friends change stays. To start over, delete the account's rows in `sessions`, `day_logs` and `kv` by hand, then run it (phones that are signed in should log out and in again).
Never put real numbers in it.
