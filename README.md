# Spirits-UP! — a quiet mood journal
link: spiritsup.netlify.app

A private, no-account mood journal: thirty-second daily check-ins, patterns over time, and a small toolkit for harder days. Plain HTML/CSS/JS, no build step, no server.

## Features

### Check in
- **One-tap check-in** on a five-step scale (Low → Great), editable all day
- **Optional detail**: 1–10 mood, 1–10 energy, feelings, what the day was about, and a note
- **Gentle follow-up**: a suggestion after each check-in; very low moods surface helplines

### See the pattern
- **Today**: streak, last-7-days strip, 30-day trend line with average, monthly stats
- **History**: browsable month calendar (tap a day to open it) and a timeline of check-ins and journal pages
- **Patterns** (after 5 check-ins), all simple arithmetic on your own entries:
  - average mood by weekday
  - this 30 days vs. the previous 30
  - typical recovery time after a low day
  - feelings you name most
  - which topics (work, sleep, friends…) line up with better days
  - energy ↔ mood correlation
  - "In your own words": notes from hard days that were followed by better ones

### Steady yourself
- **Box breathing**: a dot traces a square, 4 cycles
- **5-4-3-2-1 grounding**: step-by-step, tap to count
- **Journal**: rotating prompts; pages are saved to your history
- **Get help**: always in the header. Emergency numbers, Tele-MANAS (India), 988 (US), Crisis Text Line, Samaritans (UK & Ireland), findahelpline.com

### XP & rewards
- Check-in +50, feelings +15, note +10, before 10am / after 9pm +10
- Each toolkit exercise +20, once per exercise per day
- Streak bonuses at 7 / 14 / 30 / 60 / 100 days
- Editing today's entry only pays out what's new, so you can't farm XP by re-logging
- Spend XP on rewards (self-care menu, creative prompt, slow listening, month in review). Once unlocked, a reward stays yours. Levels follow lifetime XP, so spending never lowers your level

### Data & privacy
- No sign-up: a random `MS-XXXX-XXXX` ID labels your journal
- Everything is stored in this browser's `localStorage`. Nothing is sent anywhere
- **Export / Import** (Settings) moves your journal between devices. Imports merge by day
- Journals from older versions (the `moodshift_*` keys) are picked up automatically

## Files

```
index.html     shell, fonts, theme bootstrap
app.js         the whole app (state, views, toolkit)
styles.css     design system: light & dark
manifest.json  PWA metadata
netlify.toml   static hosting config
```

## Running locally

```
python3 -m http.server 8000
```
Then open http://localhost:8000.

## Disclaimer

Spirits-UP! is a self-reflection tool, not a substitute for professional mental health care. If you're in crisis, contact local emergency services or a helpline.
