# NexBrix Timesheet — assessment submission

I built a small staff timesheet app with React Native, Expo and TypeScript.

**Screen recording (10 seconds):**

![Screen recording](docs/screen-recording.gif)
 [docs/screen-recording.mp4](docs/screen-recording.mp4) — it shows me submitting a 09:00–17:00 shift with a 30-minute unpaid break (7.50 hrs), triggering the "end time must be after start time" error, then reloading the app to show the entry is still there.

**Time I actually spent:** about 45 minutes.

## How to run

```bash
npm install
npx expo start        # then scan the QR code with Expo Go, or press a / i / w
```

- Phone/simulator: `npx expo start`, then open in Expo Go (Android/iOS) or a simulator.
- Web preview (what I recorded): `npx expo start --web`, or `npx expo export --platform web`.
- Typecheck: `npx tsc --noEmit`.

## What I built

- A form with date, start time, end time, unpaid break in minutes, and an optional note.
- Total hours are calculated automatically (end − start − break) and previewed live as I type.
- Clear validation errors: empty fields, invalid date (including impossible dates like 2026-02-30), bad time format, end time before/equal to start time, negative or non-integer break, and a break longer than the shift.
- On submit, the entry appears in a list with its date, hours and a `Submitted` status, and the list header shows the total hours for that entry's week (Monday–Sunday).
- Entries persist on the device with AsyncStorage, so they are still there after the app is closed and reopened. No backend, as specified.
- Bonus (optional in the brief): deleting an entry.

The calculation and validation logic lives in `lib/timesheet.ts` as pure functions, separate from the UI in `App.tsx`, so it can be unit-tested and reused. I verified it directly: 09:00–17:00 minus 30 minutes = 7.50 hrs; end-before-start and invalid-date cases return the expected errors; the weekly total only counts entries in the same Monday–Sunday week.

## What I left out

- Editing an entry (delete + resubmit covers it for now), a calendar week view, and native date/time pickers — I used text inputs with strict format validation to keep it reliable inside the time limit.
- Overnight shifts: an end time earlier than the start time is treated as an error rather than next-day, and the error message says so.
- Any backend, sign-in or sync — on-device storage only, per the brief.

