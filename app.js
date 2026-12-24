/* ==========================================================================
   Spirits-UP! — a quiet mood journal
   Everything lives in localStorage on this device. Storage keys keep the
   original "moodshift_" prefix so existing journals carry over untouched.
   ========================================================================== */

const KEYS = {
    user: 'moodshift_user',
    theme: 'moodshift_theme',
    entries: id => `moodshift_entries_${id}`,
    profile: id => `moodshift_profile_${id}`,
    journal: id => `moodshift_journal_${id}`
};

const BANDS = [
    null,
    { label: 'Low', range: '1–2', color: 'var(--m1)' },
    { label: 'Down', range: '3–4', color: 'var(--m2)' },
    { label: 'Okay', range: '5–6', color: 'var(--m3)', lightInk: true },
    { label: 'Good', range: '7–8', color: 'var(--m4)', lightInk: true },
    { label: 'Great', range: '9–10', color: 'var(--m5)' }
];
const QUICK_MOODS = [2, 4, 6, 8, 10];

const FEELINGS = ['Anxious', 'Sad', 'Tired', 'Frustrated', 'Lonely', 'Overwhelmed', 'Calm', 'Hopeful', 'Grateful', 'Content', 'Energized', 'Happy'];
const CONTEXTS = ['Work', 'Study', 'Sleep', 'Family', 'Friends', 'Partner', 'Health', 'Exercise', 'Outdoors', 'Money', 'Alone time'];

const PROMPTS = [
    "What felt heavy today, and what did you do to carry it?",
    "Name three small things that went right — the smaller the better.",
    "What would you say to a friend who had the day you just had?",
    "Where in your body do you feel today's mood? Describe it plainly.",
    "What's one thing you can let go of before tomorrow?",
    "What gave you even a little energy today?",
    "What are you avoiding thinking about? Write one sentence about it."
];

const XP = { log: 50, tags: 15, note: 10, early: 10, late: 10, exercise: 20 };
const STREAK_BONUS = { 7: 100, 14: 250, 30: 500, 60: 750, 100: 1000 };

const REWARDS = [
    { id: 'selfcare', icon: 'leaf', title: 'Self-care menu', description: 'Ten small, specific comforts', cost: 100 },
    { id: 'creative', icon: 'pen', title: 'Creative prompt', description: 'A short making or writing exercise', cost: 150 },
    { id: 'playlist', icon: 'music', title: 'Slow listening', description: 'Five pieces for winding down', cost: 200 },
    { id: 'insight', icon: 'chart', title: 'Month in review', description: 'Your last 30 days, written up', cost: 300 }
];

/* ---------- helpers ---------- */

const ID_RE = /^MS-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const isValidId = id => typeof id === 'string' && ID_RE.test(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dayKey = d => { d = new Date(d); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const bandOf = m => (m <= 2 ? 1 : m <= 4 ? 2 : m <= 6 ? 3 : m <= 8 ? 4 : 5);
const cleanTag = t => String(t).replace(/^[^A-Za-z]+/, '').trim();
const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const fmt = (d, o) => new Date(d).toLocaleDateString('en-GB', o);
const time = d => new Date(d).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

const ICON_PATHS = {
    mark: '<circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6.5 14.5c1.6-3.4 3.4-5 5.5-5s3.9 1.6 5.5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="12" cy="6.4" r="1.4" fill="currentColor"/>',
    wind: '<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/>',
    pen: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
    anchor: '<circle cx="12" cy="5" r="2.5"/><path d="M12 7.5V21M5 12H3a9 9 0 0 0 18 0h-2M8 11h8"/>',
    buoy: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="m5.6 5.6 3.9 3.9M14.5 14.5l3.9 3.9M18.4 5.6l-3.9 3.9M9.5 14.5l-3.9 3.9"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    left: '<path d="m15 6-6 6 6 6"/>',
    right: '<path d="m9 6 6 6-6 6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    leaf: '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19 13 11"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
    shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>'
};
const icon = (name, cls = '') => name === 'mark'
    ? `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS.mark}</svg>`
    : `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;

const wordmark = (href = true) => `<a class="wordmark" ${href ? 'href="#" onclick="event.preventDefault(); app.home()"' : ''}>${icon('mark', 'mark')}<span>Spirits-UP!</span></a>`;

/* ==========================================================================
   App
   ========================================================================== */

class SpiritsUp {
    constructor() {
        this.user = null;
        this.entries = [];
        this.journal = [];
        this.view = 'today';
        this.calMonth = new Date();
        this.raf = null;
        this.applyTheme(localStorage.getItem(KEYS.theme) ||
            (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

        const saved = this.read(KEYS.user);
        if (isValidId(saved?.userId)) {
            this.loadUser(saved.userId, saved);
            this.render();
        } else {
            this.showLanding();
        }

        let lastNarrow = window.innerWidth < 720;
        window.addEventListener('resize', () => {
            const n = window.innerWidth < 720;
            if (n !== lastNarrow && this.user && !document.getElementById('sheet')) this.render();
            lastNarrow = n;
        });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') this.closeSheet(); });
        window.addEventListener('scroll', () => {
            document.querySelector('.topbar')?.classList.toggle('scrolled', window.scrollY > 8);
        }, { passive: true });
    }

    /* ---------- storage ---------- */

    read(key) {
        try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
    }

    write(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch {
            this.toast('Could not save — your browser storage may be full', 'error');
        }
    }

    newProfile(userId) {
        return {
            userId,
            createdAt: new Date().toISOString(),
            currentStreak: 0,
            longestStreak: 0,
            totalXP: 0,
            lifetimeXP: 0,
            level: 1,
            lastLogDate: null,
            preferences: { reminderTime: '09:00', moodScale: '1-10' },
            unlockedRewards: [],
            toolkitLog: {}
        };
    }

    /** Fill in fields older versions didn't have. */
    migrate(u) {
        u.unlockedRewards ||= [];
        u.toolkitLog ||= {};
        u.preferences ||= {};
        u.totalXP = Number(u.totalXP) || 0;
        if (typeof u.lifetimeXP !== 'number') {
            const spent = u.unlockedRewards.reduce((s, id) => s + (REWARDS.find(r => r.id === id)?.cost || 0), 0);
            u.lifetimeXP = u.totalXP + spent;
        }
        return u;
    }

    loadUser(userId, fallback) {
        if (!isValidId(userId)) throw new Error('Invalid journal ID');
        const profile = this.read(KEYS.profile(userId)) || fallback || this.newProfile(userId);
        this.user = this.migrate({ ...profile, userId });
        this.entries = (this.read(KEYS.entries(userId)) || [])
            .filter(e => e && e.timestamp && typeof e.mood === 'number')
            .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        this.journal = this.read(KEYS.journal(userId)) || [];
        this.entries.forEach(e => { e.tags = [...new Set((e.tags || []).map(cleanTag))]; e.context ||= []; });
        this.refreshStreak();
        this.save();
    }

    save() {
        const id = this.user.userId;
        this.user.level = this.levelInfo().level;
        this.write(KEYS.user, this.user);
        this.write(KEYS.profile(id), this.user);
        this.write(KEYS.entries(id), this.entries);
        this.write(KEYS.journal(id), this.journal);
    }

    /* ---------- domain ---------- */

    generateId() {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        const rand = new Uint32Array(8);
        crypto.getRandomValues(rand);
        const pick = i => chars[rand[i] % chars.length];
        return `MS-${[0, 1, 2, 3].map(pick).join('')}-${[4, 5, 6, 7].map(pick).join('')}`;
    }

    todayEntry() {
        const k = dayKey(new Date());
        return this.entries.find(e => dayKey(e.timestamp) === k);
    }

    entryOn(key) {
        return this.entries.find(e => dayKey(e.timestamp) === key);
    }

    award(xp) {
        if (xp <= 0) return;
        const before = this.levelInfo().level;
        this.user.totalXP += xp;
        this.user.lifetimeXP += xp;
        const after = this.levelInfo().level;
        if (after > before) setTimeout(() => this.toast(`Level ${after} — keep going`), 600);
    }

    levelInfo() {
        const xp = this.user.lifetimeXP;
        let level = 1, floor = 0, ceil = 100;
        while (xp >= ceil) { level++; floor = ceil; ceil += level * 150; }
        return { level, into: xp - floor, span: ceil - floor, pct: ((xp - floor) / (ceil - floor)) * 100 };
    }

    /** Streaks are derived from the entries themselves, by local calendar day. */
    refreshStreak() {
        const days = new Set(this.entries.map(e => dayKey(e.timestamp)));
        let cursor = new Date();
        if (!days.has(dayKey(cursor))) cursor = addDays(cursor, -1);
        let current = 0;
        while (days.has(dayKey(cursor))) { current++; cursor = addDays(cursor, -1); }

        let longest = 0, run = 0, prev = null;
        [...days].sort().forEach(k => {
            const d = fromKey(k);
            run = prev && Math.round((d - prev) / 864e5) === 1 ? run + 1 : 1;
            longest = Math.max(longest, run);
            prev = d;
        });

        this.user.currentStreak = current;
        this.user.longestStreak = Math.max(longest, this.user.longestStreak || 0);
        return current;
    }

    addEntry({ mood, energyLevel = null, tags = [], context = [], note = '' }) {
        const now = new Date();
        const existing = this.todayEntry();

        let xp = XP.log;
        if (tags.length) xp += XP.tags;
        if (note.trim()) xp += XP.note;
        if (now.getHours() < 10) xp += XP.early;
        if (now.getHours() >= 21) xp += XP.late;

        // Editing today's entry only pays out what's new — no farming by re-logging.
        const previous = existing?.xpEarned || 0;
        const gained = Math.max(0, xp - previous);

        const entry = {
            entryId: existing?.entryId || String(now.getTime()),
            userId: this.user.userId,
            timestamp: existing ? existing.timestamp : now.toISOString(),
            updatedAt: now.toISOString(),
            mood, energyLevel, tags, context, note,
            xpEarned: Math.max(xp, previous)
        };

        if (existing) {
            this.entries[this.entries.indexOf(existing)] = entry;
        } else {
            this.entries.push(entry);
        }
        this.award(gained);

        let bonus = 0;
        if (!existing) {
            const streak = this.refreshStreak();
            this.user.lastLogDate = now.toISOString();
            if (STREAK_BONUS[streak]) {
                bonus = STREAK_BONUS[streak];
                this.award(bonus);
            }
        }
        this.save();
        return { entry, gained, bonus, edited: !!existing };
    }

    completeExercise(id) {
        const k = dayKey(new Date());
        const log = this.user.toolkitLog;
        // keep the log small
        Object.keys(log).forEach(d => { if (d < dayKey(addDays(new Date(), -14))) delete log[d]; });
        log[k] ||= [];
        let gained = 0;
        if (!log[k].includes(id)) { log[k].push(id); gained = XP.exercise; this.award(gained); }
        this.save();
        return gained;
    }

    doneToday(id) {
        return (this.user.toolkitLog[dayKey(new Date())] || []).includes(id);
    }

    stats(days = 30, offset = 0) {
        const end = addDays(new Date(), -offset);
        const start = addDays(end, -days);
        const list = this.entries.filter(e => { const d = new Date(e.timestamp); return d > start && d <= end; });
        if (!list.length) return { avg: null, count: 0, trend: 0, list };
        const moods = list.map(e => e.mood);
        const mid = Math.floor(moods.length / 2);
        const trend = moods.length >= 4 ? avg(moods.slice(mid)) - avg(moods.slice(0, mid)) : 0;
        return { avg: avg(moods), count: list.length, trend, list, high: Math.max(...moods), low: Math.min(...moods) };
    }

    /** Notes the user wrote on hard days that were followed by a clear lift within two days. */
    whatHelped() {
        const out = [];
        this.entries.forEach((e, i) => {
            if (e.mood > 4) return;
            const t = new Date(e.timestamp);
            const lift = this.entries.slice(i + 1).find(n => {
                const dt = (new Date(n.timestamp) - t) / 864e5;
                return dt <= 2.5 && n.mood >= e.mood + 2;
            });
            if (!lift) return;
            const words = [lift.note, e.note].find(s => s && s.trim());
            if (words) out.push({ text: words.trim(), date: lift.note?.trim() ? lift.timestamp : e.timestamp });
        });
        return out.slice(-3).reverse();
    }

    weekdayPattern() {
        const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const buckets = names.map(() => []);
        this.entries.forEach(e => buckets[(new Date(e.timestamp).getDay() + 6) % 7].push(e.mood));
        return names.map((k, i) => ({ k, avg: buckets[i].length ? avg(buckets[i]) : null, n: buckets[i].length }));
    }

    tagCounts(field = 'tags') {
        const counts = {};
        this.entries.forEach(e => (e[field] || []).forEach(t => {
            const c = cleanTag(t);
            if (c) counts[c] = (counts[c] || 0) + 1;
        }));
        return Object.entries(counts).sort((a, b) => b[1] - a[1]);
    }

    contextMoods() {
        const map = {};
        this.entries.forEach(e => (e.context || []).forEach(c => { (map[c] ||= []).push(e.mood); }));
        return Object.entries(map).filter(([, v]) => v.length >= 2)
            .map(([k, v]) => ({ k, avg: avg(v), n: v.length }))
            .sort((a, b) => b.avg - a.avg);
    }

    energyCorrelation() {
        const pairs = this.entries.filter(e => typeof e.energyLevel === 'number');
        if (pairs.length < 5) return null;
        const xs = pairs.map(p => p.energyLevel), ys = pairs.map(p => p.mood);
        const mx = avg(xs), my = avg(ys);
        let num = 0, dx = 0, dy = 0;
        xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); dx += (x - mx) ** 2; dy += (ys[i] - my) ** 2; });
        if (!dx || !dy) return null;
        return { r: num / Math.sqrt(dx * dy), n: pairs.length };
    }

    recoveryDays() {
        const gaps = [];
        this.entries.forEach((e, i) => {
            if (e.mood > 4) return;
            if (i > 0 && this.entries[i - 1].mood <= 4) return; // start of a low stretch only
            const back = this.entries.slice(i + 1).find(n => n.mood >= 6);
            if (back) gaps.push((fromKey(dayKey(back.timestamp)) - fromKey(dayKey(e.timestamp))) / 864e5);
        });
        return gaps.length ? { days: avg(gaps), n: gaps.length } : null;
    }

    suggestion(entry) {
        const tags = entry.tags.map(cleanTag);
        const helped = this.whatHelped();
        if (entry.mood <= 4 && helped.length) {
            return {
                title: 'Something that helped before',
                body: `After a hard day on ${fmt(helped[0].date, { day: 'numeric', month: 'long' })}, you wrote: “${esc(helped[0].text)}”`,
                actions: [['breathing', 'Box breathing'], ['journal', 'Write it out']]
            };
        }
        if (tags.includes('Anxious') || tags.includes('Overwhelmed')) {
            return {
                title: 'Settle the body first',
                body: 'When things feel loud, slowing the breath or naming what\'s around you tends to work faster than thinking it through.',
                actions: [['breathing', 'Box breathing · 2 min'], ['grounding', '5-4-3-2-1 grounding']]
            };
        }
        if (entry.mood <= 4) {
            return {
                title: 'A small next step',
                body: 'Nothing to fix right now. Pick one gentle thing and let that be enough.',
                actions: [['breathing', 'Breathe for two minutes'], ['journal', 'Write a few lines']]
            };
        }
        if (entry.mood >= 7) {
            return {
                title: 'Worth remembering',
                body: 'Good days are data too. Jot down what made today work, so future-you can find it.',
                actions: [['gratitude', 'Note three good things']]
            };
        }
        return {
            title: 'For the middle days',
            body: 'A short pause can tilt an ordinary day in a better direction.',
            actions: [['journal', 'Quick journal'], ['breathing', 'Box breathing']]
        };
    }

    /* ---------- theme ---------- */

    applyTheme(t) {
        document.documentElement.dataset.theme = t;
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#131210' : '#F2EEE6');
    }

    toggleTheme() {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        this.applyTheme(next);
        localStorage.setItem(KEYS.theme, next);
        const btn = document.getElementById('themeBtn');
        if (btn) btn.innerHTML = icon(next === 'dark' ? 'sun' : 'moon');
    }

    /* ==========================================================================
       Landing & onboarding
       ========================================================================== */

    home() {
        if (this.user) this.go('today'); else this.showLanding();
    }

    showLanding() {
        // A deterministic sample month for the hero — illustrative, not user data.
        const sample = [6, 7, 0, 5, 4, 3, 5, 6, 8, 7, 9, 0, 6, 5, 4, 6, 7, 8, 8, 0, 7, 6, 5, 7, 8, 9, 0, 0];
        const cells = sample.map((m, i) => m
            ? `<span style="background:${BANDS[bandOf(m)].color}; opacity:${i > 24 ? 0 : 1}"></span>`
            : '<span></span>').join('');

        document.getElementById('app').innerHTML = `
            <div class="landing">
                <header class="landing-nav">
                    ${wordmark(false)}
                    <nav>
                        <button class="btn btn-quiet btn-sm" onclick="app.showHelp()">Need help now?</button>
                        <button class="btn btn-ghost btn-sm" onclick="app.showLogin()">I have an ID</button>
                    </nav>
                </header>

                <main>
                    <section class="hero">
                        <div>
                            <span class="eyebrow">A quiet mood journal</span>
                            <h1 class="display">Notice how you feel. <em>Then be kind about it.</em></h1>
                            <p class="lede">A thirty-second daily check-in, a calendar that shows your weather over time, and a small toolkit for the harder days. No account. No email. Nothing leaves your device.</p>
                            <div class="hero-actions">
                                <button class="btn btn-primary btn-lg" onclick="app.showIDGeneration()">Start your journal ${icon('arrow')}</button>
                                <button class="btn btn-ghost btn-lg" onclick="app.showLogin()">Open an existing one</button>
                            </div>
                            <p class="hero-note">${icon('lock')} Stored only in this browser. Export any time.</p>
                        </div>

                        <div class="specimen" aria-hidden="true">
                            <div class="specimen-head">
                                <span class="display">${fmt(new Date(), { month: 'long' })}</span>
                                <span class="eyebrow">Sample month</span>
                            </div>
                            <div class="specimen-grid">${cells}</div>
                            <div class="specimen-legend">
                                ${[1, 2, 3, 4, 5].map(b => `<span><i style="background:${BANDS[b].color}"></i>${BANDS[b].label}</span>`).join('')}
                            </div>
                            <div class="specimen-entry">
                                <div class="row">
                                    <span class="mood-pill" style="--c:var(--m4)"><i></i>Good · 8</span>
                                    <span class="eyebrow">Thu 9:14</span>
                                </div>
                                <p>Slept properly for once. Walked the long way to work.</p>
                            </div>
                        </div>
                    </section>

                    <section class="steps">
                        <div class="step">
                            <span class="eyebrow">01 — Check in</span>
                            <h3>Five options, one tap.</h3>
                            <p>Pick how you're arriving. Add energy, feelings, what's going on and a line or two — only if you want to.</p>
                        </div>
                        <div class="step">
                            <span class="eyebrow">02 — See the pattern</span>
                            <h3>Your weather, over weeks.</h3>
                            <p>A calendar, a trend line, and plain-language patterns: your steadier weekdays, what comes with good days, how long hard stretches tend to last.</p>
                        </div>
                        <div class="step">
                            <span class="eyebrow">03 — Steady yourself</span>
                            <h3>Tools for the hard days.</h3>
                            <p>Guided box breathing, 5-4-3-2-1 grounding and journaling prompts — plus helplines, one tap away, always.</p>
                        </div>
                    </section>

                    <section class="privacy-band">
                        <h2 class="display">Private by design, <em>not by promise.</em></h2>
                        <ul>
                            <li><span>01</span>No sign-up. You get a short ID that labels your journal on this device.</li>
                            <li><span>02</span>No server. Entries are kept in your browser's local storage.</li>
                            <li><span>03</span>Yours to move. Export a file and import it on any other device.</li>
                        </ul>
                    </section>
                </main>

                <footer class="landing-foot">
                    <span>Spirits-UP! is a self-reflection tool, not a substitute for professional care.</span>
                    <button class="link" onclick="app.showHelp()">Find a helpline</button>
                </footer>
            </div>`;
    }

    onboardShell(inner) {
        document.getElementById('app').innerHTML = `
            <div class="center-screen">
                <header class="landing-nav">
                    ${wordmark()}
                    <button class="btn btn-quiet btn-sm" onclick="app.showHelp()">Need help now?</button>
                </header>
                <main class="center-body"><div class="onboard">${inner}</div></main>
                <div></div>
            </div>`;
    }

    showIDGeneration() {
        const id = this.generateId();
        this.pendingId = id;
        this.onboardShell(`
            <span class="eyebrow">Step 1 of 1</span>
            <h1 class="display">This is your key.</h1>
            <p class="lede">It labels your journal in this browser. There's no password and no recovery, so keep a copy somewhere you trust.</p>

            <div class="key-card">
                <div class="eyebrow" style="margin-bottom:6px">Your ID</div>
                <div class="key-value">${id}</div>
                <div class="key-actions">
                    <button class="btn btn-ghost btn-sm" onclick="app.copyID('${id}')">${icon('copy')} Copy</button>
                    <button class="btn btn-ghost btn-sm" onclick="app.downloadID('${id}')">${icon('download')} Save as file</button>
                </div>
                <div class="key-note">${icon('info')}<span>Your entries stay on this device. To use another phone or computer, export your journal from Settings and import it there.</span></div>
            </div>

            <label class="check"><input type="checkbox" id="savedCheck" onchange="document.getElementById('goBtn').disabled = !this.checked"> I've kept a copy of my ID</label>
            <button id="goBtn" class="btn btn-primary btn-lg btn-block" disabled onclick="app.confirmNewUser()">Open my journal ${icon('arrow')}</button>
        `);
    }

    confirmNewUser() {
        const id = this.pendingId;
        if (!id) return;
        this.user = this.newProfile(id);
        this.entries = [];
        this.journal = [];
        this.save();
        this.view = 'today';
        this.render();
    }

    copyID(id) {
        navigator.clipboard?.writeText(id).then(() => this.toast('ID copied'), () => this.toast('Copy failed — select it manually', 'error'));
    }

    downloadID(id) {
        this.download(`spirits-up-id-${id}.txt`, `Spirits-UP! journal ID\n\n${id}\n\nKeep this safe. Your entries are stored in the browser where you created them.\nCreated ${new Date().toLocaleString()}\n`, 'text/plain');
        this.toast('ID saved');
    }

    download(name, text, type) {
        const url = URL.createObjectURL(new Blob([text], { type }));
        const a = Object.assign(document.createElement('a'), { href: url, download: name });
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    showLogin() {
        this.onboardShell(`
            <span class="eyebrow">Welcome back</span>
            <h1 class="display">Open your journal.</h1>
            <p class="lede">Enter the ID you saved. If your journal is on another device, import its backup file instead.</p>
            <form onsubmit="event.preventDefault(); app.performLogin()">
                <div class="field">
                    <label class="field-label" for="loginId">Your ID</label>
                    <input class="input mono-input" id="loginId" placeholder="MS-XXXX-XXXX" autocomplete="off" spellcheck="false" maxlength="12" autofocus>
                </div>
                <button class="btn btn-primary btn-lg btn-block" type="submit">Continue ${icon('arrow')}</button>
            </form>
            <hr style="border:0;border-top:1px solid var(--line);margin:28px 0">
            <button class="btn btn-ghost btn-block" onclick="app.pickImport()">${icon('upload')} Import a backup file</button>
        `);
    }

    performLogin() {
        const id = document.getElementById('loginId').value.trim().toUpperCase();
        if (!isValidId(id)) {
            this.toast('That doesn\'t look like an ID — it should be MS-XXXX-XXXX', 'error');
            return;
        }
        const exists = localStorage.getItem(KEYS.entries(id)) !== null || localStorage.getItem(KEYS.profile(id)) !== null;
        if (!exists) {
            this.toast('No journal with that ID on this device. Try importing a backup.', 'error');
            return;
        }
        const legacy = this.read(KEYS.user);
        this.loadUser(id, legacy?.userId === id ? legacy : null);
        this.view = 'today';
        this.render();
        this.toast('Welcome back');
    }

    pickImport() {
        const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'application/json,.json' });
        input.onchange = () => {
            const file = input.files[0];
            if (!file) return;
            file.text().then(txt => this.importData(txt)).catch(() => this.toast('Could not read that file', 'error'));
        };
        input.click();
    }

    importData(txt) {
        let data;
        try { data = JSON.parse(txt); } catch { this.toast('That file isn\'t a valid backup', 'error'); return; }
        const id = typeof data?.user?.userId === 'string' ? data.user.userId.trim().toUpperCase() : null;
        if (!data || typeof data.user !== 'object' || !Array.isArray(data.entries)) { this.toast('That file isn\'t a Spirits-UP! backup', 'error'); return; }
        if (!isValidId(id)) { this.toast('That backup has an invalid journal ID', 'error'); return; }

        // merge with anything already on this device for the same ID
        const existing = this.read(KEYS.entries(id)) || [];
        const byDay = new Map(existing.map(e => [dayKey(e.timestamp), e]));
        data.entries.forEach(e => {
            if (!e || typeof e !== 'object' || isNaN(new Date(e.timestamp)) || !Number.isFinite(e.mood)) return;
            e.mood = Math.min(10, Math.max(1, Math.round(e.mood)));
            e.tags = Array.isArray(e.tags) ? e.tags.map(String) : [];
            e.context = Array.isArray(e.context) ? e.context.map(String) : [];
            e.note = typeof e.note === 'string' ? e.note : '';
            e.energyLevel = Number.isFinite(e.energyLevel) ? Math.min(10, Math.max(1, Math.round(e.energyLevel))) : null;
            e.userId = id;
            const k = dayKey(e.timestamp);
            const cur = byDay.get(k);
            if (!cur || new Date(e.updatedAt || e.timestamp) >= new Date(cur.updatedAt || cur.timestamp)) byDay.set(k, e);
        });
        this.write(KEYS.entries(id), [...byDay.values()]);
        const incomingJournal = (Array.isArray(data.journal) ? data.journal : [])
            .filter(j => j && typeof j.text === 'string' && !isNaN(new Date(j.timestamp)))
            .map(j => ({ id: String(j.id ?? j.timestamp), timestamp: j.timestamp, prompt: String(j.prompt ?? ''), text: j.text }));
        const journal = [...(this.read(KEYS.journal(id)) || []), ...incomingJournal];
        this.write(KEYS.journal(id), [...new Map(journal.map(j => [j.id, j])).values()]);

        this.write(KEYS.profile(id), this.mergeProfiles(this.read(KEYS.profile(id)), data.user, id));

        this.closeSheet();
        this.loadUser(id);
        this.view = 'today';
        this.render();
        this.toast(`Imported ${data.entries.length} entries`);
    }

    /**
     * Combine a profile already on this device with one from a backup.
     * Both may count the same shared history, so XP can't simply be added:
     * we keep the larger balance and lifetime total, and union everything that
     * is set-like (unlocked rewards, toolkit log). XP earned independently on
     * both devices after they diverged may therefore be under-counted.
     */
    mergeProfiles(local, incomingRaw, id) {
        const num = v => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.floor(Number(v)) : 0);
        const known = new Set(REWARDS.map(r => r.id));
        const clean = p => {
            if (!p || typeof p !== 'object') return null;
            const log = {};
            if (p.toolkitLog && typeof p.toolkitLog === 'object') {
                Object.entries(p.toolkitLog).forEach(([k, v]) => {
                    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(v)) log[k] = v.filter(x => ['breathing', 'grounding', 'journal'].includes(x));
                });
            }
            return this.migrate({
                ...this.newProfile(id),
                createdAt: isNaN(new Date(p.createdAt)) ? new Date().toISOString() : p.createdAt,
                totalXP: num(p.totalXP),
                lifetimeXP: typeof p.lifetimeXP === 'number' ? num(p.lifetimeXP) : undefined,
                longestStreak: num(p.longestStreak),
                lastLogDate: isNaN(new Date(p.lastLogDate)) ? null : p.lastLogDate,
                unlockedRewards: Array.isArray(p.unlockedRewards) ? p.unlockedRewards.filter(r => known.has(r)) : [],
                toolkitLog: log
            });
        };
        const a = clean(local), b = clean(incomingRaw);
        if (!a) return b;
        const toolkitLog = { ...a.toolkitLog };
        Object.entries(b.toolkitLog).forEach(([k, v]) => { toolkitLog[k] = [...new Set([...(toolkitLog[k] || []), ...v])]; });
        return {
            ...a,
            createdAt: new Date(a.createdAt) < new Date(b.createdAt) ? a.createdAt : b.createdAt,
            totalXP: Math.max(a.totalXP, b.totalXP),
            lifetimeXP: Math.max(a.lifetimeXP, b.lifetimeXP),
            longestStreak: Math.max(a.longestStreak, b.longestStreak),
            lastLogDate: [a.lastLogDate, b.lastLogDate].filter(Boolean).sort().pop() || null,
            unlockedRewards: [...new Set([...a.unlockedRewards, ...b.unlockedRewards])],
            toolkitLog
        };
    }

    exportData() {
        const data = { app: 'spirits-up', version: 2, exportDate: new Date().toISOString(), user: this.user, entries: this.entries, journal: this.journal };
        this.download(`spirits-up-${this.user.userId}-${dayKey(new Date())}.json`, JSON.stringify(data, null, 2), 'application/json');
        this.toast('Backup downloaded');
    }

    logout() {
        if (!confirm('Sign out of this journal? Your entries stay on this device — you\'ll need your ID to open them again.')) return;
        localStorage.removeItem(KEYS.user);
        this.user = null;
        this.closeSheet();
        this.showLanding();
    }

    deleteAccount() {
        if (!confirm('Delete this journal and every entry in it? This cannot be undone.')) return;
        const typed = prompt(`Type ${this.user.userId} to confirm.`);
        if ((typed || '').trim().toUpperCase() !== this.user.userId) { this.toast('Not deleted — the ID didn\'t match', 'error'); return; }
        const id = this.user.userId;
        [KEYS.user, KEYS.entries(id), KEYS.profile(id), KEYS.journal(id)].forEach(k => localStorage.removeItem(k));
        this.user = null;
        this.closeSheet();
        this.showLanding();
        this.toast('Journal deleted');
    }

    /* ==========================================================================
       App shell
       ========================================================================== */

    go(view) {
        this.view = view;
        this.render();
        window.scrollTo({ top: 0 });
    }

    render() {
        const dark = document.documentElement.dataset.theme === 'dark';
        const tab = (v, label) => `<button class="tab" ${this.view === v ? 'aria-current="page"' : ''} onclick="app.go('${v}')">${label}</button>`;
        const body = { today: () => this.viewToday(), history: () => this.viewHistory(), patterns: () => this.viewPatterns() }[this.view]();

        document.getElementById('app').innerHTML = `
            <div class="shell">
                <header class="topbar">
                    ${wordmark()}
                    <nav class="tabs" aria-label="Sections">
                        ${tab('today', 'Today')}${tab('history', 'History')}${tab('patterns', 'Patterns')}
                    </nav>
                    <div class="topbar-actions">
                        <button class="help-link" onclick="app.showHelp()">${icon('buoy')}<span>Get help</span></button>
                        <button class="icon-btn" id="themeBtn" onclick="app.toggleTheme()" aria-label="Toggle dark mode">${icon(dark ? 'sun' : 'moon')}</button>
                        <button class="icon-btn" onclick="app.showSettings()" aria-label="Settings">${icon('gear')}</button>
                    </div>
                </header>
                <main>${body}</main>
            </div>`;
    }

    /* ---------- Today ---------- */

    viewToday() {
        const now = new Date();
        const h = now.getHours();
        const greet = h < 5 ? 'Still up?' : h < 12 ? 'Good morning.' : h < 18 ? 'Good afternoon.' : 'Good evening.';
        const today = this.todayEntry();
        const s = this.stats(30);
        const lvl = this.levelInfo();
        const lede = today
            ? `You checked in at ${time(today.timestamp)}. You can change it any time today.`
            : this.entries.length ? 'How are you arriving today?' : 'Your first check-in takes about thirty seconds.';

        return `
            <section class="page-head">
                <div>
                    <span class="eyebrow">${fmt(now, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
                    <h1 class="display">${greet}</h1>
                    <p class="lede">${lede}</p>
                </div>
            </section>

            <div class="grid">
                <article class="panel span-8">${this.checkinPanel(today)}</article>

                <article class="panel span-4">
                    <div class="panel-head"><h2 class="panel-title">Streak</h2><span class="panel-sub">Best ${this.user.longestStreak}</span></div>
                    <div class="streak">
                        <span class="display num">${this.user.currentStreak}</span>
                        <span class="streak-label">${this.user.currentStreak === 1 ? 'day' : 'days'}</span>
                    </div>
                    ${this.weekDots()}
                    <div class="level-row"><strong>Level ${lvl.level}</strong><span class="muted mono">${lvl.into} / ${lvl.span}</span></div>
                    <div class="bar"><i style="width:${lvl.pct.toFixed(1)}%"></i></div>
                    <div class="balance">
                        <span class="num">${this.user.totalXP} <span class="muted">XP to spend</span></span>
                        <button class="text-btn" onclick="app.showRewards()">Rewards ${icon('arrow')}</button>
                    </div>
                </article>

                <article class="panel span-12">
                    <div class="panel-head">
                        <div><h2 class="panel-title">Last 30 days</h2></div>
                        <div class="chart-legend">${[1, 2, 3, 4, 5].map(b => `<span style="--c:${BANDS[b].color}"><i></i>${BANDS[b].label}</span>`).join('')}</div>
                    </div>
                    ${this.entries.length ? this.trendChart() : `<div class="empty"><p class="display">Nothing here yet.</p><p>Check in for a few days and your trend line will draw itself here.</p></div>`}
                </article>

                <article class="panel span-7">
                    <div class="panel-head"><h2 class="panel-title">Toolkit</h2><span class="panel-sub">+${XP.exercise} XP each, once a day</span></div>
                    <div class="tools">
                        ${this.toolCard('breathing', 'wind', 'Box breathing', 'Four counts in, hold, out, hold.')}
                        ${this.toolCard('grounding', 'anchor', 'Grounding', '5-4-3-2-1 with your senses.')}
                        ${this.toolCard('journal', 'pen', 'Journal', 'One prompt, a few honest lines.')}
                    </div>
                </article>

                <article class="panel span-5">
                    <div class="panel-head"><h2 class="panel-title">This month</h2><button class="text-btn" onclick="app.go('history')">Calendar ${icon('arrow')}</button></div>
                    <div class="stats">
                        <div class="stat"><div class="stat-value num">${s.avg ? s.avg.toFixed(1) : '—'}</div><div class="stat-label">Average mood</div></div>
                        <div class="stat"><div class="stat-value num">${s.count}<small>/30</small></div><div class="stat-label">Days logged</div></div>
                        <div class="stat"><div class="stat-value num ${s.trend > 0.05 ? 'up' : s.trend < -0.05 ? 'down' : ''}">${s.count >= 4 ? (s.trend > 0 ? '+' : s.trend < 0 ? '−' : '') + Math.abs(s.trend).toFixed(1) : '—'}</div><div class="stat-label">Trend</div></div>
                    </div>
                    <p class="disclaimer">${icon('info')}<span>Trend compares the second half of the month with the first.</span></p>
                </article>
            </div>`;
    }

    checkinPanel(today) {
        const sel = today ? QUICK_MOODS.reduce((p, m) => (Math.abs(m - today.mood) < Math.abs(p - today.mood) ? m : p)) : null;
        const scale = `
            <div class="scale" role="group" aria-label="How are you feeling?">
                ${QUICK_MOODS.map(m => {
                    const b = BANDS[bandOf(m)];
                    return `<button class="scale-btn ${sel === m ? 'selected' : ''}" style="--c:${b.color}" onclick="app.quickLog(${m})" aria-pressed="${sel === m}">
                        <span class="swatch"></span>
                        <span><span class="label">${b.label}</span><span class="range">${b.range}</span></span>
                    </button>`;
                }).join('')}
            </div>`;

        if (today) {
            const b = BANDS[bandOf(today.mood)];
            const chips = [...new Set([...today.tags.map(cleanTag), ...(today.context || [])])];
            return `
                <div class="panel-head"><h2 class="panel-title">Today's check-in</h2><span class="panel-sub mono">${time(today.timestamp)}</span></div>
                <div class="logged-state" style="--c:${b.color}">
                    <div class="big-swatch"></div>
                    <div>
                        <div class="display">${b.label} <span class="muted">· ${today.mood}/10</span></div>
                        ${chips.length ? `<div class="chips-inline">${chips.map(c => `<span class="tag">${esc(c)}</span>`).join('')}</div>` : ''}
                    </div>
                </div>
                ${today.note ? `<p class="quote" style="margin-bottom:22px">${esc(today.note)}</p>` : ''}
                ${scale}
                <div class="checkin-foot">
                    <span class="muted" style="font-size:13.5px">Tap a different option to update it.</span>
                    <button class="btn btn-ghost btn-sm" onclick="app.showDetailedLog()">${today.note || today.tags.length ? 'Edit details' : 'Add details'}</button>
                </div>`;
        }
        return `
            <div class="panel-head"><h2 class="panel-title">Check in</h2><span class="panel-sub">+${XP.log} XP</span></div>
            <p class="checkin-q">How are you, <em>really?</em></p>
            ${scale}
            <div class="checkin-foot">
                <span class="muted" style="font-size:13.5px">One tap is enough. Details are optional.</span>
                <button class="btn btn-ghost btn-sm" onclick="app.showDetailedLog()">Add energy, feelings & a note</button>
            </div>`;
    }

    weekDots() {
        const start = addDays(new Date(), -6);
        return `<div class="week-dots">${[0, 1, 2, 3, 4, 5, 6].map(i => {
            const d = addDays(start, i);
            const e = this.entryOn(dayKey(d));
            return `<div><i class="${e ? 'on' : ''} ${i === 6 && !e ? 'today' : ''}" style="${e ? `--c:${BANDS[bandOf(e.mood)].color}` : ''}" title="${fmt(d, { weekday: 'long' })}${e ? ` · ${e.mood}/10` : ''}"></i>${fmt(d, { weekday: 'narrow' })}</div>`;
        }).join('')}</div>`;
    }

    toolCard(id, ic, title, sub) {
        return `<button class="tool" onclick="app.openTool('${id}')">
            <span class="tool-icon">${icon(ic)}</span>
            <span><h3>${title}</h3><p>${sub}</p>${this.doneToday(id) ? '<span class="done">Done today</span>' : ''}</span>
        </button>`;
    }

    trendChart() {
        const narrow = window.innerWidth < 720;
        const W = narrow ? 380 : 1060, H = narrow ? 200 : 220, L = 22, R = 6, T = 12, B = 28;
        const days = 30;
        const start = addDays(new Date(), -(days - 1));
        const x = i => L + (i / (days - 1)) * (W - L - R);
        const y = m => T + (1 - (m - 1) / 9) * (H - T - B);
        const pts = [];
        for (let i = 0; i < days; i++) {
            const d = addDays(start, i);
            const e = this.entryOn(dayKey(d));
            if (e) pts.push({ i, m: e.mood, d });
        }
        const solid = [], gaps = [];
        pts.forEach((p, j) => {
            if (!j) return;
            const q = pts[j - 1];
            (p.i - q.i === 1 ? solid : gaps).push(`M${x(q.i)},${y(q.m)}L${x(p.i)},${y(p.m)}`);
        });
        const area = pts.length > 1
            ? `M${x(pts[0].i)},${y(1)} ${pts.map(p => `L${x(p.i)},${y(p.m)}`).join(' ')} L${x(pts[pts.length - 1].i)},${y(1)}Z`
            : '';
        const mean = avg(pts.map(p => p.m));
        const ticks = narrow ? [0, 14, 29] : [0, 7, 14, 21, 29];

        return `<div class="chart-wrap">
            <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mood over the last 30 days, average ${mean.toFixed(1)}">
                ${[1, 4, 7, 10].map(v => `<line class="grid-line" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="axis-label" x="0" y="${y(v) + 4}">${v}</text>`).join('')}
                ${ticks.map(i => `<text class="axis-label" x="${x(i)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === 29 ? 'end' : 'middle'}">${i === 29 ? 'Today' : fmt(addDays(start, i), { day: 'numeric', month: 'short' })}</text>`).join('')}
                ${area ? `<path class="area" d="${area}"/>` : ''}
                ${pts.length > 1 ? `<line class="avg-line" x1="${L}" x2="${W - R}" y1="${y(mean)}" y2="${y(mean)}"/><text class="avg-label" x="${L + 6}" y="${y(mean) - 6}">avg ${mean.toFixed(1)}</text>` : ''}
                <path class="gap-line" d="${gaps.join('')}"/>
                <path class="line" d="${solid.join('')}"/>
                ${pts.map(p => `<circle class="dot" cx="${x(p.i)}" cy="${y(p.m)}" r="${narrow ? 4 : 5}" fill="${BANDS[bandOf(p.m)].color}"><title>${fmt(p.d, { weekday: 'short', day: 'numeric', month: 'short' })} · ${p.m}/10</title></circle>`).join('')}
            </svg>
        </div>`;
    }

    quickLog(mood) {
        const today = this.todayEntry();
        const keep = today ? { energyLevel: today.energyLevel, tags: today.tags, context: today.context || [], note: today.note } : {};
        const res = this.addEntry({ ...keep, mood });
        this.render();
        this.showConfirmation(res);
    }

    /* ---------- Detailed log ---------- */

    showDetailedLog() {
        const e = this.todayEntry();
        const state = {
            mood: e?.mood || 6,
            energy: e?.energyLevel || 5,
            tags: new Set((e?.tags || []).map(cleanTag)),
            context: new Set(e?.context || [])
        };
        this.draft = state;

        const seg = (name, val, cls = '') => `<div class="seg ${cls}" role="group" data-seg="${name}">
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button type="button" style="--c:${BANDS[bandOf(n)].color}" aria-pressed="${n === val}" onclick="app.setSeg('${name}', ${n}, this)">${n}</button>`).join('')}
        </div>`;
        const chips = (name, list, set) => `<div class="chip-set">${list.map(t => `<button type="button" class="chip" aria-pressed="${set.has(t)}" onclick="app.toggleChip('${name}', '${t}', this)">${t}</button>`).join('')}</div>`;

        this.openSheet(`
            <span class="eyebrow">${fmt(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}</span>
            <h2 class="display">${e ? 'Edit today' : 'Check in, properly'}</h2>
            <p class="lede">Everything except mood is optional.</p>

            <div class="field">
                <div class="field-label">Mood <span class="muted" id="moodLabel">${BANDS[bandOf(state.mood)].label}</span></div>
                ${seg('mood', state.mood)}
                <div class="seg-ends"><span>Very low</span><span>Very good</span></div>
            </div>
            <div class="field">
                <div class="field-label">Energy <span class="muted">1 drained · 10 wired</span></div>
                ${seg('energy', state.energy, 'energy')}
            </div>
            <div class="field">
                <div class="field-label">Feelings <span class="muted">+${XP.tags} XP</span></div>
                ${chips('tags', FEELINGS, state.tags)}
            </div>
            <div class="field">
                <div class="field-label">What's it about?</div>
                ${chips('context', CONTEXTS, state.context)}
            </div>
            <div class="field">
                <label class="field-label" for="moodNote">A line or two <span class="muted">+${XP.note} XP</span></label>
                <textarea class="textarea" id="moodNote" placeholder="What happened, what helped, what didn't…">${esc(e?.note || '')}</textarea>
            </div>

            <div class="sheet-actions">
                <button class="btn btn-ghost" onclick="app.closeSheet()">Cancel</button>
                <button class="btn btn-primary" onclick="app.saveDetailed()">Save entry</button>
            </div>`);
    }

    setSeg(name, n, el) {
        this.draft[name] = n;
        el.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el));
        if (name === 'mood') document.getElementById('moodLabel').textContent = BANDS[bandOf(n)].label;
    }

    toggleChip(name, t, el) {
        const set = this.draft[name];
        set.has(t) ? set.delete(t) : set.add(t);
        el.setAttribute('aria-pressed', set.has(t));
    }

    saveDetailed() {
        const d = this.draft;
        const res = this.addEntry({
            mood: d.mood,
            energyLevel: d.energy,
            tags: [...d.tags],
            context: [...d.context],
            note: document.getElementById('moodNote').value.trim()
        });
        this.closeSheet();
        this.render();
        this.showConfirmation(res);
    }

    showConfirmation({ entry, gained, bonus, edited }) {
        const b = BANDS[bandOf(entry.mood)];
        const sug = this.suggestion(entry);
        this.openSheet(`
            <div class="confirm-top" style="--c:${b.color}">
                <div class="big-swatch"></div>
                <div>
                    <span class="eyebrow">${edited ? 'Updated' : 'Logged'}</span>
                    <h2 class="display" style="margin:4px 0 0">${b.label}, ${entry.mood}/10</h2>
                    <div class="confirm-meta">
                        <span>${gained ? `+${gained} XP` : 'No new XP'}</span>
                        ${bonus ? `<span>+${bonus} streak bonus</span>` : ''}
                        ${this.user.currentStreak > 1 ? `<span>${this.user.currentStreak}-day streak</span>` : ''}
                    </div>
                </div>
            </div>
            <div class="suggest">
                <h3>${sug.title}</h3>
                <p>${sug.body}</p>
                <div class="suggest-actions">
                    ${sug.actions.map(([a, label]) => `<button class="btn btn-ghost btn-sm" onclick="app.closeSheet(); app.openTool('${a}')">${label}</button>`).join('')}
                </div>
            </div>
            ${entry.mood <= 2 ? `<div class="gentle"><span>If today feels like too much, you don't have to handle it alone.</span><button class="btn btn-danger btn-sm" onclick="app.closeSheet(); app.showHelp()">Talk to someone</button></div>` : ''}
            <div class="sheet-actions">
                ${entry.note || entry.tags.length ? '' : '<button class="btn btn-ghost" onclick="app.closeSheet(); app.showDetailedLog()">Add details</button>'}
                <button class="btn btn-primary" onclick="app.closeSheet()">Done</button>
            </div>`);
    }

    /* ---------- History ---------- */

    viewHistory() {
        const items = [
            ...this.entries.map(e => ({ type: 'entry', t: new Date(e.timestamp), e })),
            ...this.journal.map(j => ({ type: 'journal', t: new Date(j.timestamp), j }))
        ].sort((a, b) => b.t - a.t).slice(0, 40);

        return `
            <section class="page-head">
                <div>
                    <span class="eyebrow">${this.entries.length} check-ins · ${this.journal.length} journal pages</span>
                    <h1 class="display">History</h1>
                </div>
            </section>
            <div class="grid">
                <article class="panel span-5 sticky" style="align-self:start">${this.calendar()}</article>
                <article class="panel span-7">
                    <div class="panel-head"><h2 class="panel-title">Recent</h2><span class="panel-sub">Newest first</span></div>
                    ${items.length ? `<div class="timeline">${items.map(it => this.timelineItem(it)).join('')}</div>`
                        : `<div class="empty"><p class="display">A blank page.</p><p>Your check-ins and journal pages will collect here.</p></div>`}
                </article>
            </div>`;
    }

    calendar() {
        const m = this.calMonth;
        const y = m.getFullYear(), mo = m.getMonth();
        const first = new Date(y, mo, 1);
        const days = new Date(y, mo + 1, 0).getDate();
        const lead = (first.getDay() + 6) % 7;
        const todayK = dayKey(new Date());
        const isCurrent = y === new Date().getFullYear() && mo === new Date().getMonth();
        const logged = this.entries.filter(e => { const d = new Date(e.timestamp); return d.getFullYear() === y && d.getMonth() === mo; }).length;

        let cells = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<div class="cal-dow">${d}</div>`).join('');
        cells += '<div></div>'.repeat(lead);
        for (let d = 1; d <= days; d++) {
            const k = dayKey(new Date(y, mo, d));
            const e = this.entryOn(k);
            const cls = ['cal-day', k === todayK ? 'today' : '', k > todayK ? 'future' : ''];
            if (e) {
                const b = BANDS[bandOf(e.mood)];
                cells += `<button class="${cls.join(' ')} has ${b.lightInk ? 'light-ink' : ''}" style="--c:${b.color}" onclick="app.showDay('${k}')" title="${e.mood}/10">${d}</button>`;
            } else {
                cells += `<div class="${cls.join(' ')}">${d}</div>`;
            }
        }
        return `
            <div class="cal-head">
                <div><span class="display">${fmt(first, { month: 'long' })}</span> <span class="muted mono" style="font-size:13px">${y}</span></div>
                <div class="cal-nav">
                    <button class="icon-btn" onclick="app.shiftMonth(-1)" aria-label="Previous month">${icon('left')}</button>
                    <button class="icon-btn" onclick="app.shiftMonth(1)" aria-label="Next month" ${isCurrent ? 'disabled style="opacity:.3"' : ''}>${icon('right')}</button>
                </div>
            </div>
            <div class="cal">${cells}</div>
            <div class="checkin-foot">
                <span class="muted mono" style="font-size:12px">${logged} DAY${logged === 1 ? '' : 'S'} LOGGED</span>
                <div class="chart-legend">${[1, 2, 3, 4, 5].map(b => `<span style="--c:${BANDS[b].color}" title="${BANDS[b].label}"><i></i></span>`).join('')}</div>
            </div>`;
    }

    shiftMonth(n) {
        const m = new Date(this.calMonth.getFullYear(), this.calMonth.getMonth() + n, 1);
        if (m > new Date()) return;
        this.calMonth = m;
        this.render();
    }

    timelineItem(it) {
        const d = it.t;
        const date = `<div class="t-date"><div class="d">${d.getDate()}</div><div class="w">${fmt(d, { weekday: 'short' })} ${fmt(d, { month: 'short' })}</div></div>`;
        if (it.type === 'journal') {
            return `<div class="t-item">${date}<div class="t-body">
                <div class="row"><span class="kind">Journal</span><span class="score">${time(d)}</span></div>
                <div class="journal-prompt">${esc(it.j.prompt)}</div>
                <p class="note">${esc(it.j.text.length > 280 ? it.j.text.slice(0, 280) + '…' : it.j.text)}</p>
            </div></div>`;
        }
        const e = it.e, b = BANDS[bandOf(e.mood)];
        const chips = [...new Set([...e.tags.map(cleanTag), ...(e.context || [])])];
        return `<button class="t-item" onclick="app.showDay('${dayKey(e.timestamp)}')">${date}<div class="t-body">
            <div class="row">
                <span class="mood-pill" style="--c:${b.color}"><i></i>${b.label}</span>
                <span class="score">${e.mood}/10${e.energyLevel ? ` · energy ${e.energyLevel}` : ''} · ${time(d)}</span>
            </div>
            ${chips.length ? `<div class="chips-inline">${chips.map(c => `<span class="tag">${esc(c)}</span>`).join('')}</div>` : ''}
            ${e.note ? `<p class="note">${esc(e.note)}</p>` : ''}
        </div></button>`;
    }

    showDay(k) {
        const e = this.entryOn(k);
        if (!e) return;
        const b = BANDS[bandOf(e.mood)];
        const chips = [...new Set([...e.tags.map(cleanTag), ...(e.context || [])])];
        const isToday = k === dayKey(new Date());
        this.openSheet(`
            <span class="eyebrow">${fmt(e.timestamp, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
            <div class="confirm-top" style="--c:${b.color}; margin-top:16px">
                <div class="big-swatch"></div>
                <div>
                    <h2 class="display" style="margin:0">${b.label}, ${e.mood}/10</h2>
                    <div class="confirm-meta"><span>${time(e.timestamp)}</span>${e.energyLevel ? `<span>Energy ${e.energyLevel}/10</span>` : ''}</div>
                </div>
            </div>
            ${chips.length ? `<div class="chips-inline" style="margin-bottom:18px">${chips.map(c => `<span class="tag">${esc(c)}</span>`).join('')}</div>` : ''}
            ${e.note ? `<p class="quote">${esc(e.note)}</p>` : '<p class="muted">No note this day.</p>'}
            <div class="sheet-actions">
                ${isToday ? '<button class="btn btn-ghost" onclick="app.closeSheet(); app.showDetailedLog()">Edit</button>' : ''}
                <button class="btn btn-primary" onclick="app.closeSheet()">Close</button>
            </div>`);
    }

    /* ---------- Patterns ---------- */

    viewPatterns() {
        const head = `
            <section class="page-head">
                <div>
                    <span class="eyebrow">From ${this.entries.length} check-ins</span>
                    <h1 class="display">Patterns</h1>
                    <p class="lede">Simple arithmetic on your own entries — useful for noticing things, not for diagnosing them.</p>
                </div>
            </section>`;

        if (this.entries.length < 5) {
            return head + `<article class="panel"><div class="empty">
                <p class="display">Give it a week.</p>
                <p>Patterns need a few data points to mean anything. You have ${this.entries.length} of 5 check-ins so far.</p>
                <div class="bar" style="max-width:320px;margin-top:20px"><i style="width:${this.entries.length * 20}%"></i></div>
            </div></article>`;
        }

        const week = this.weekdayPattern();
        const valid = week.filter(w => w.avg !== null && w.n >= 1);
        const best = valid.reduce((a, b) => (b.avg > a.avg ? b : a), valid[0]);
        const worst = valid.reduce((a, b) => (b.avg < a.avg ? b : a), valid[0]);
        const full = { Mon: 'Mondays', Tue: 'Tuesdays', Wed: 'Wednesdays', Thu: 'Thursdays', Fri: 'Fridays', Sat: 'Saturdays', Sun: 'Sundays' };

        const tags = this.tagCounts().slice(0, 6);
        const maxTag = tags[0]?.[1] || 1;
        const ctx = this.contextMoods().slice(0, 6);
        const corr = this.energyCorrelation();
        const rec = this.recoveryDays();
        const helped = this.whatHelped();
        const now = this.stats(30), prev = this.stats(30, 30);

        const corrText = !corr ? null
            : Math.abs(corr.r) < 0.2 ? 'Your energy and mood <em>move fairly independently</em> — a tired day isn\'t automatically a bad one.'
            : corr.r > 0 ? `Mood tends to <em>rise with energy</em> (r = ${corr.r.toFixed(2)}). Sleep, food and movement are probably worth watching.`
            : `Interesting: mood tends to <em>dip when energy is high</em> (r = ${corr.r.toFixed(2)}). Restlessness may be part of the picture.`;

        return head + `
            <div class="grid">
                <article class="panel span-7">
                    <div class="panel-head"><h2 class="panel-title">By day of the week</h2><span class="panel-sub">Average mood</span></div>
                    <p class="insight-big" style="margin-bottom:26px">${best && worst && best.k !== worst.k
                        ? `${full[best.k]} tend to be your <em>steadiest</em>. ${full[worst.k]} ask more of you.`
                        : 'Your mood looks <em>even</em> across the week.'}</p>
                    <div class="bars">${week.map(w => `
                        <div class="bar-col ${w.avg === null ? 'empty' : ''}">
                            <div class="track"><div class="fill" style="height:${w.avg ? (w.avg / 10) * 100 : 3}%; --c:${w.avg ? BANDS[bandOf(Math.round(w.avg))].color : 'var(--surface-2)'}"></div></div>
                            <span class="v">${w.avg ? w.avg.toFixed(1) : '–'}</span>
                            <span class="k">${w.k}</span>
                        </div>`).join('')}
                    </div>
                </article>

                <article class="panel span-5">
                    <div class="panel-head"><h2 class="panel-title">30 days vs. the 30 before</h2></div>
                    <div class="stats" style="grid-template-columns:1fr 1fr">
                        <div class="stat"><div class="stat-value num">${now.avg ? now.avg.toFixed(1) : '—'}</div><div class="stat-label">Recent average</div></div>
                        <div class="stat"><div class="stat-value num">${prev.avg ? prev.avg.toFixed(1) : '—'}</div><div class="stat-label">Previous average</div></div>
                    </div>
                    <hr style="border:0;border-top:1px solid var(--line);margin:24px 0">
                    ${rec ? `<p class="insight-big">After a low day, you're usually back above 6 in <em>${rec.days < 1.5 ? 'about a day' : `about ${Math.round(rec.days)} days`}</em>.</p><p class="muted" style="margin-top:8px;font-size:13.5px">Based on ${rec.n} low stretch${rec.n === 1 ? '' : 'es'}. Worth remembering when you're in one.</p>`
                        : '<p class="muted">Recovery time will show once you have a low day followed by a better one.</p>'}
                </article>

                <article class="panel span-6">
                    <div class="panel-head"><h2 class="panel-title">Feelings you name most</h2></div>
                    ${tags.length ? `<div class="hbars">${tags.map(([t, n]) => `<div class="hbar"><span>${esc(t)}</span><div class="track"><i style="width:${(n / maxTag) * 100}%"></i></div><span class="v">${n}×</span></div>`).join('')}</div>`
                        : '<p class="muted">Add feelings to your check-ins and they\'ll be tallied here.</p>'}
                </article>

                <article class="panel span-6">
                    <div class="panel-head"><h2 class="panel-title">What comes with better days</h2><span class="panel-sub">Average mood by topic</span></div>
                    ${ctx.length ? `<div class="hbars">${ctx.map(c => `<div class="hbar" style="--c:${BANDS[bandOf(Math.round(c.avg))].color}"><span>${esc(c.k)}</span><div class="track"><i style="width:${c.avg * 10}%"></i></div><span class="v">${c.avg.toFixed(1)}</span></div>`).join('')}</div>`
                        : '<p class="muted">Tag what your day was about (work, sleep, friends…) and this will show which ones line up with better moods.</p>'}
                </article>

                ${corrText ? `<article class="panel span-6">
                    <div class="panel-head"><h2 class="panel-title">Energy & mood</h2><span class="panel-sub">${corr.n} entries</span></div>
                    <p class="insight-big">${corrText}</p>
                </article>` : ''}

                <article class="panel span-${corrText ? 6 : 12}">
                    <div class="panel-head"><h2 class="panel-title">In your own words</h2><span class="panel-sub">Notes from hard days that got better</span></div>
                    ${helped.length ? helped.map(h => `<blockquote class="quote">${esc(h.text)}<cite>${fmt(h.date, { day: 'numeric', month: 'long' })}</cite></blockquote>`).join('')
                        : '<p class="muted">When a low day is followed by a better one, any note you wrote around it will surface here — your own record of what helps.</p>'}
                </article>
            </div>
            <p class="disclaimer">${icon('info')}<span>These are correlations in a small, personal dataset. If low moods are persistent or getting in the way of life, please talk to a doctor or counsellor.</span></p>`;
    }

    /* ==========================================================================
       Toolkit
       ========================================================================== */

    openTool(id) {
        ({
            breathing: () => this.showBreathing(),
            grounding: () => this.showGrounding(),
            journal: () => this.showJournal(),
            gratitude: () => this.showJournal(PROMPTS[1])
        }[id] || (() => {}))();
    }

    finishTool(id, label) {
        const gained = this.completeExercise(id);
        this.closeSheet();
        this.render();
        this.toast(gained ? `${label} · +${gained} XP` : `${label} — nicely done`);
    }

    showBreathing() {
        // 240×240 stage; the dot traces a square: up (in), across (hold), down (out), back (hold)
        const S = 240, P = 30, side = S - P * 2;
        this.openSheet(`
            <span class="eyebrow">Box breathing · 4 cycles · about 1 minute</span>
            <h2 class="display">Follow the dot.</h2>
            <p class="lede">Breathe in as it rises, hold across the top, out as it falls, hold along the bottom.</p>
            <div class="breath">
                <div class="breath-stage">
                    <svg viewBox="0 0 ${S} ${S}">
                        <rect class="breath-fill" id="bFill" x="${P}" y="${P}" width="${side}" height="${side}" rx="22"/>
                        <rect class="breath-track" x="${P}" y="${P}" width="${side}" height="${side}" rx="22"/>
                        <circle class="breath-dot" id="bDot" cx="${P}" cy="${S - P}" r="8"/>
                    </svg>
                    <div class="breath-text"><div class="display" id="bPhase">Ready</div><div class="mono" id="bCount">&nbsp;</div></div>
                </div>
                <div class="breath-cycles" id="bCycles">${'<i></i>'.repeat(4)}</div>
            </div>
            <div class="sheet-actions">
                <button class="btn btn-ghost" onclick="app.closeSheet()">Stop</button>
                <button class="btn btn-primary" id="bStart" onclick="app.startBreathing()">Begin</button>
            </div>`, { onClose: () => this.stopBreathing() });
    }

    startBreathing() {
        const S = 240, P = 30;
        const corners = [[P, S - P], [P, P], [S - P, P], [S - P, S - P], [P, S - P]];
        const names = ['Breathe in', 'Hold', 'Breathe out', 'Hold'];
        const PH = 4000, CYCLES = 4;
        const dot = document.getElementById('bDot'), fill = document.getElementById('bFill');
        const phaseEl = document.getElementById('bPhase'), countEl = document.getElementById('bCount');
        const cyc = document.querySelectorAll('#bCycles i');
        const startBtn = document.getElementById('bStart');
        if (startBtn) { startBtn.disabled = true; startBtn.textContent = 'Breathing…'; }
        const t0 = performance.now();
        const ease = t => 0.5 - Math.cos(Math.PI * t) / 2;

        const tick = now => {
            const t = now - t0;
            const cycle = Math.floor(t / (PH * 4));
            if (cycle >= CYCLES) { this.raf = null; this.finishTool('breathing', 'Four calm cycles'); return; }
            const phase = Math.floor(t / PH) % 4;
            const p = (t % PH) / PH;
            const [x1, y1] = corners[phase], [x2, y2] = corners[phase + 1];
            dot.setAttribute('cx', x1 + (x2 - x1) * ease(p));
            dot.setAttribute('cy', y1 + (y2 - y1) * ease(p));
            const scale = phase === 0 ? 0.35 + 0.65 * ease(p) : phase === 1 ? 1 : phase === 2 ? 1 - 0.65 * ease(p) : 0.35;
            fill.style.transform = `scale(${scale})`;
            phaseEl.textContent = names[phase];
            countEl.textContent = String(4 - Math.floor(p * 4));
            cyc.forEach((c, i) => c.classList.toggle('on', i < cycle || (i === cycle && phase === 3)));
            this.raf = requestAnimationFrame(tick);
        };
        this.raf = requestAnimationFrame(tick);
    }

    stopBreathing() {
        if (this.raf) cancelAnimationFrame(this.raf);
        this.raf = null;
    }

    showGrounding(step = 0) {
        const steps = [
            { n: 5, sense: 'see', hint: 'Let your eyes move slowly. Name five things, out loud or in your head.' },
            { n: 4, sense: 'touch', hint: 'The chair under you, fabric, air on your skin. Notice four textures.' },
            { n: 3, sense: 'hear', hint: 'Near and far. A fan, traffic, your own breathing.' },
            { n: 2, sense: 'smell', hint: 'Anything at all — or two smells you like, remembered.' },
            { n: 1, sense: 'taste', hint: 'Whatever is there right now. Take a sip of water if you like.' }
        ];
        const s = steps[step];
        const last = step === steps.length - 1;
        const html = `
            <div class="ground-progress">${steps.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>
            <div class="ground-num">${s.n}</div>
            <p class="ground-sense">things you can <em>${s.sense}</em></p>
            <p class="muted">${s.hint}</p>
            <div class="ground-taps" aria-label="Tap as you name each one">
                ${Array.from({ length: s.n }, (_, i) => `<button aria-pressed="false" onclick="this.setAttribute('aria-pressed', this.getAttribute('aria-pressed') !== 'true')">${i + 1}</button>`).join('')}
            </div>
            <p class="muted" style="font-size:12.5px">Tap a circle as you name each one.</p>
            <div class="sheet-actions">
                ${step ? `<button class="btn btn-ghost" onclick="app.showGrounding(${step - 1})">Back</button>` : '<button class="btn btn-ghost" onclick="app.closeSheet()">Close</button>'}
                <button class="btn btn-primary" onclick="${last ? "app.finishTool('grounding', 'Grounded')" : `app.showGrounding(${step + 1})`}">${last ? 'Finish' : 'Next'}</button>
            </div>`;
        const sheet = document.querySelector('.sheet[data-tool="grounding"]');
        if (sheet) {
            sheet.querySelector('.sheet-body').innerHTML = html;
        } else {
            this.openSheet(html, { tool: 'grounding' });
        }
    }

    showJournal(prompt) {
        this.prompt = prompt || PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
        this.openSheet(`
            <span class="eyebrow">Journal · ${fmt(new Date(), { day: 'numeric', month: 'long' })}</span>
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin:14px 0 6px">
                <p class="prompt-card" id="jPrompt">${esc(this.prompt)}</p>
                <button class="icon-btn" onclick="app.shufflePrompt()" aria-label="Different prompt" title="Different prompt">${icon('shuffle')}</button>
            </div>
            <textarea class="textarea journal" id="journalText" placeholder="Start anywhere. Nobody else will read this."></textarea>
            <div class="sheet-actions">
                <button class="btn btn-ghost" onclick="app.closeSheet()">Discard</button>
                <button class="btn btn-primary" onclick="app.saveJournal()">Save page</button>
            </div>`);
        setTimeout(() => document.getElementById('journalText')?.focus(), 50);
    }

    shufflePrompt() {
        const others = PROMPTS.filter(p => p !== this.prompt);
        this.prompt = others[Math.floor(Math.random() * others.length)];
        document.getElementById('jPrompt').textContent = this.prompt;
    }

    saveJournal() {
        const text = document.getElementById('journalText').value.trim();
        if (!text) { this.toast('Write a line first — even one word counts', 'error'); return; }
        this.journal.push({ id: String(Date.now()), timestamp: new Date().toISOString(), prompt: this.prompt, text });
        this.finishTool('journal', 'Page saved');
    }

    /* ==========================================================================
       Rewards
       ========================================================================== */

    showRewards() {
        const bal = this.user.totalXP;
        this.openSheet(`
            <span class="eyebrow">Balance · ${bal} XP</span>
            <h2 class="display">Rewards</h2>
            <p class="lede">Spend XP on small comforts. Once unlocked, they're yours to reopen whenever you need them.</p>
            <div class="rewards">
                ${REWARDS.map(r => {
                    const owned = this.user.unlockedRewards.includes(r.id);
                    const can = bal >= r.cost;
                    return `<div class="reward">
                        <span class="tool-icon">${icon(r.icon)}</span>
                        <div><h3>${r.title}</h3><p>${r.description}</p></div>
                        ${owned ? `<button class="btn btn-ghost btn-sm" onclick="app.openReward('${r.id}')">Open</button>`
                            : `<button class="btn ${can ? 'btn-primary' : 'btn-ghost'} btn-sm" ${can ? '' : 'disabled'} onclick="app.unlockReward('${r.id}')">${r.cost} XP</button>`}
                    </div>`;
                }).join('')}
            </div>
            <p class="disclaimer">${icon('info')}<span>Spending XP never lowers your level — levels follow everything you've ever earned.</span></p>`);
    }

    unlockReward(id) {
        const r = REWARDS.find(x => x.id === id);
        if (!r || this.user.unlockedRewards.includes(id)) return;
        if (this.user.totalXP < r.cost) { this.toast('Not enough XP yet', 'error'); return; }
        this.user.totalXP -= r.cost;
        this.user.unlockedRewards.push(id);
        this.save();
        this.render();
        this.openReward(id);
    }

    openReward(id) {
        this.closeSheet();
        const back = `<div class="sheet-actions"><button class="btn btn-ghost" onclick="app.showRewards()">All rewards</button><button class="btn btn-primary" onclick="app.closeSheet()">Close</button></div>`;
        const list = items => `<ul class="list-plain">${items.map((t, i) => `<li><span class="mono">${pad(i + 1)}</span><span>${t}</span></li>`).join('')}</ul>`;

        if (id === 'selfcare') {
            this.openSheet(`<span class="eyebrow">Reward</span><h2 class="display">Self-care menu</h2><p class="lede">Pick one. Not the most productive one — the kindest one.</p>
                ${list(['Make a warm drink and drink it without your phone.', 'Shower, then put on the softest thing you own.', 'Send a voice note to someone who makes you laugh.', 'Ten minutes outside. No destination.', 'Read one chapter of something comforting.', 'Stretch on the floor for five minutes.', 'Tidy one surface — just one.', 'Eat something nourishing, slowly.', 'Put on an episode you\'ve already seen.', 'Go to bed thirty minutes earlier than usual.'])}${back}`);
        } else if (id === 'creative') {
            const prompts = ['Draw today\'s mood as weather — no people, just sky.', 'Write a letter to yourself from a year ago. Don\'t send it.', 'List ten small things that made you smile this month.', 'Describe your bedroom as if it were a scene in a novel.', 'Make a six-word story about this week.'];
            this.openSheet(`<span class="eyebrow">Reward · 10–15 minutes</span><h2 class="display">Creative prompt</h2>
                <p class="prompt-card" style="margin:16px 0 8px">${prompts[Math.floor(Math.random() * prompts.length)]}</p>
                <p class="muted">Process over product. Nobody is grading this.</p>${back}`);
        } else if (id === 'playlist') {
            this.openSheet(`<span class="eyebrow">Reward · headphones on</span><h2 class="display">Slow listening</h2><p class="lede">Five pieces for winding down. Lie down, close your eyes, let one play all the way through.</p>
                ${list(['Marconi Union — Weightless', 'Claude Debussy — Clair de lune', 'Erik Satie — Gymnopédie No. 1', 'Arvo Pärt — Spiegel im Spiegel', 'Brian Eno — 1/1 (Music for Airports)'])}${back}`);
        } else if (id === 'insight') {
            const now = this.stats(30), prev = this.stats(30, 30);
            const top = this.tagCounts().slice(0, 3).map(([t]) => t);
            const week = this.weekdayPattern().filter(w => w.avg !== null);
            const best = week.sort((a, b) => b.avg - a.avg)[0];
            const delta = now.avg && prev.avg ? now.avg - prev.avg : null;
            this.openSheet(`<span class="eyebrow">Reward · ${fmt(addDays(new Date(), -29), { day: 'numeric', month: 'short' })} – ${fmt(new Date(), { day: 'numeric', month: 'short' })}</span>
                <h2 class="display">Month in review</h2>
                <div style="font-family:var(--serif);font-size:21px;line-height:1.45;display:grid;gap:14px;margin-top:18px">
                    <p>You checked in on <strong>${now.count}</strong> of the last 30 days${now.avg ? `, with an average mood of <strong>${now.avg.toFixed(1)}</strong>` : ''}.</p>
                    ${delta !== null ? `<p>${Math.abs(delta) < 0.2 ? 'That\'s about the same as the month before — steady.' : delta > 0 ? `That's <strong>${delta.toFixed(1)} higher</strong> than the month before.` : `That's ${Math.abs(delta).toFixed(1)} lower than the month before. Harder months happen; you kept showing up.`}</p>` : ''}
                    ${top.length ? `<p>The feelings you named most were ${top.map(t => `<em>${esc(t.toLowerCase())}</em>`).join(', ')}.</p>` : ''}
                    ${best ? `<p>Your best day of the week has been <strong>${best.k}</strong>.</p>` : ''}
                    <p>Your longest streak so far is <strong>${this.user.longestStreak} days</strong>.</p>
                </div>
                ${back}`);
        }
    }

    /* ==========================================================================
       Help & settings
       ========================================================================== */

    showHelp() {
        const item = (region, name, number, href, urgent) => `
            <div class="help-item ${urgent ? 'help-urgent' : ''}">
                <div><div class="region">${region}</div><h3>${name}</h3><div class="number">${number}</div></div>
                ${href ? `<a class="btn ${urgent ? 'btn-danger' : 'btn-ghost'} btn-sm" href="${href}" ${href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>${href.startsWith('http') ? 'Open' : `${icon('phone')} Call`}</a>` : ''}
            </div>`;
        this.openSheet(`
            <span class="eyebrow">You don't have to do this alone</span>
            <h2 class="display">Talk to someone now.</h2>
            <p class="lede">If you might act on thoughts of harming yourself, call your local emergency number. Otherwise, these lines are free, confidential and open around the clock.</p>
            <div class="help-list">
                ${item('Emergency', 'Local emergency services', '112 · 911 · 999', null, true)}
                ${item('India', 'Tele-MANAS', '14416 or 1-800-891-4416', 'tel:14416')}
                ${item('United States', '988 Suicide & Crisis Lifeline', 'Call or text 988', 'tel:988')}
                ${item('US · UK · Canada', 'Crisis Text Line', 'Text HOME to 741741 (US) · 85258 (UK)', null)}
                ${item('UK & Ireland', 'Samaritans', '116 123', 'tel:116123')}
                ${item('Anywhere else', 'Find a Helpline', 'findahelpline.com', 'https://findahelpline.com')}
            </div>
            <p class="disclaimer">${icon('info')}<span>Spirits-UP! is a self-reflection tool. It isn't monitored and can't respond in an emergency.</span></p>`);
    }

    showSettings() {
        const dark = document.documentElement.dataset.theme === 'dark';
        this.openSheet(`
            <span class="eyebrow">Settings</span>
            <h2 class="display">Your journal</h2>
            <div style="margin-top:20px">
                <div class="setting">
                    <div><h3>Journal ID</h3><p class="mono" style="font-size:14px;color:var(--ink)">${this.user.userId}</p></div>
                    <button class="btn btn-ghost btn-sm" onclick="app.copyID('${this.user.userId}')">${icon('copy')} Copy</button>
                </div>
                <div class="setting">
                    <div><h3>Export backup</h3><p>Everything, as a JSON file. Do this now and then.</p></div>
                    <button class="btn btn-ghost btn-sm" onclick="app.exportData()">${icon('download')} Export</button>
                </div>
                <div class="setting">
                    <div><h3>Import backup</h3><p>Merge a file from another device into this one.</p></div>
                    <button class="btn btn-ghost btn-sm" onclick="app.pickImport()">${icon('upload')} Import</button>
                </div>
                <div class="setting">
                    <div><h3>Dark mode</h3><p>Easier on the eyes at night.</p></div>
                    <label class="switch"><input type="checkbox" ${dark ? 'checked' : ''} onchange="app.toggleTheme()" aria-label="Dark mode"><span></span></label>
                </div>
                <div class="setting">
                    <div><h3>Sign out</h3><p>Entries stay on this device.</p></div>
                    <button class="btn btn-ghost btn-sm" onclick="app.logout()">Sign out</button>
                </div>
                <div class="setting">
                    <div><h3 style="color:var(--danger)">Delete journal</h3><p>Erase every entry from this device.</p></div>
                    <button class="btn btn-ghost btn-sm" style="color:var(--danger)" onclick="app.deleteAccount()">Delete</button>
                </div>
            </div>
            <p class="disclaimer">${icon('lock')}<span>Spirits-UP! has no server. Nothing you write is sent anywhere.</span></p>`);
    }

    /* ==========================================================================
       Sheet & toast
       ========================================================================== */

    openSheet(html, opts = {}) {
        this.closeSheet(true);
        this.lastFocus = document.activeElement;
        const overlay = document.createElement('div');
        overlay.className = 'overlay';
        overlay.id = 'sheet';
        overlay.innerHTML = `<div class="sheet ${opts.wide ? 'wide' : ''}" role="dialog" aria-modal="true" ${opts.tool ? `data-tool="${opts.tool}"` : ''}>
            <button class="icon-btn sheet-close" onclick="app.closeSheet()" aria-label="Close">${icon('x')}</button>
            <div class="sheet-body">${html}</div>
        </div>`;
        overlay.addEventListener('mousedown', e => { if (e.target === overlay) this.closeSheet(); });
        document.body.appendChild(overlay);
        document.body.style.overflow = 'hidden';
        this.sheetOnClose = opts.onClose || null;
        overlay.querySelector('.sheet-body button, .sheet-body input, .sheet-body textarea')?.focus({ preventScroll: true });
    }

    closeSheet(silent) {
        const el = document.getElementById('sheet');
        if (!el) return;
        this.sheetOnClose?.();
        this.sheetOnClose = null;
        el.remove();
        document.body.style.overflow = '';
        if (!silent) this.lastFocus?.focus?.({ preventScroll: true });
    }

    toast(msg, type = 'info') {
        let stack = document.querySelector('.toast-stack');
        if (!stack) { stack = document.createElement('div'); stack.className = 'toast-stack'; stack.setAttribute('role', 'status'); document.body.appendChild(stack); }
        const t = document.createElement('div');
        t.className = `toast ${type}`;
        t.innerHTML = `<i></i><span>${esc(msg)}</span>`;
        stack.appendChild(t);
        setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3200);
    }
}

const app = new SpiritsUp();
