/* Redline Log — a simple service log for performance cars.
 * Data is stored in this browser (localStorage). Billing is demo-only:
 * see startCheckout() for where a real payment provider plugs in. */
'use strict';

{
    const KEY = 'redline-log-v1';
    const DAY = 86400000;
    const KM_PER_MI = 1.609344;
    const MM_PER_32ND = 0.79375;

    // Default reminder intervals (miles, months, track days). 0 = off.
    const TYPES = [
        { id: 'engine_oil', name: 'Oil change', icon: '🛢', miles: 5000, months: 6, trackDays: 3 },
        { id: 'brake_fluid', name: 'Brake fluid', icon: '🔴', miles: 0, months: 12, trackDays: 2 },
        { id: 'brake_pads', name: 'Brake pads', icon: '🛑', miles: 0, months: 0, trackDays: 5 },
        { id: 'trans_fluid', name: 'Transmission fluid', icon: '⚙', miles: 30000, months: 36, trackDays: 8 },
        { id: 'diff_fluid', name: 'Differential fluid', icon: '⚙', miles: 30000, months: 36, trackDays: 6 },
        { id: 'coolant', name: 'Coolant', icon: '💧', miles: 50000, months: 60, trackDays: 0 },
        { id: 'alignment', name: 'Alignment', icon: '📐', miles: 12000, months: 12, trackDays: 4 },
        { id: 'other', name: 'Other', icon: '🔧', miles: 0, months: 0, trackDays: 0 },
    ];
    // Names for items saved by the earlier version of the app.
    const OLD_NAMES = { ps_fluid: 'Power steering fluid', rotors: 'Brake rotors', spark_plugs: 'Spark plugs', air_filter: 'Air filter', nut_bolt: 'Nut & bolt check' };

    const PRO = { monthly: 5, yearly: 48 };
    const PRO_FEATURES = [
        'Unlimited cars',
        'Reminders by number of track days',
        'Tire life estimate (miles left)',
        'Spending totals',
    ];
    const FREE_FEATURES = [
        'One car',
        'Service and track day log',
        'Reminders by mileage and time',
        'Tire tread tracking',
    ];

    /* ---------- State ---------- */

    const fresh = () => ({
        version: 2,
        settings: { unit: 'mi', currency: '$', activeCarId: null },
        subscription: { plan: 'free', cycle: 'monthly', status: 'active', trialEnds: null, periodEnd: null, hadTrial: false },
        cars: [], services: [], trackDays: [], tireSets: [], intervals: {},
    });

    function migrate(s) {
        const d = fresh();
        const out = Object.assign(d, s, {
            settings: Object.assign(d.settings, s.settings),
            subscription: Object.assign(d.subscription, s.subscription),
        });
        if (out.subscription.plan !== 'free') out.subscription.plan = 'pro';
        for (const t of out.tireSets) {
            for (const m of t.measurements || []) {
                if (m.depth == null) {
                    const v = ['fl', 'fr', 'rl', 'rr'].map(k => m[k]).filter(x => x != null && !isNaN(x));
                    m.depth = v.length ? Math.min(...v) : null;
                }
            }
        }
        out.version = 2;
        return out;
    }

    let state;
    try {
        const raw = localStorage.getItem(KEY);
        state = raw ? migrate(JSON.parse(raw)) : fresh();
    } catch (e) {
        state = fresh();
    }

    const ui = { view: 'home', filter: 'all' };

    function save() {
        try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('Could not save in this browser'); }
    }

    /* ---------- Helpers ---------- */

    const $ = s => document.querySelector(s);
    const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
    const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const num = v => (v === '' || v == null || isNaN(Number(v)) ? null : Number(v));
    const sum = a => a.reduce((x, y) => x + (Number(y) || 0), 0);
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const fmt = (n, d = 0) => (n == null || isNaN(n) ? '—' : Number(n).toLocaleString(undefined, { maximumFractionDigits: d }));
    const money = n => state.settings.currency + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    const unit = () => state.settings.unit;
    const dist = n => `${fmt(n)} ${unit()}`;
    const isMm = () => unit() === 'km';
    const depth = d => (d == null ? '—' : isMm() ? `${fmt(d, 1)} mm` : `${fmt(d, 1)}/32″`);

    const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const today = () => iso(new Date());
    const parse = s => new Date(s + 'T00:00:00');
    const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / DAY);
    const shift = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
    const date = s => (s ? parse(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—');
    const dateTs = ts => new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

    function addMonths(s, n) {
        const d = parse(s);
        const day = d.getDate();
        d.setMonth(d.getMonth() + n);
        if (d.getDate() < day) d.setDate(0);
        return iso(d);
    }

    function span(days) {
        days = Math.round(days);
        if (days <= 1) return days <= 0 ? 'today' : '1 day';
        if (days < 14) return `${days} days`;
        if (days < 60) return `${Math.round(days / 7)} weeks`;
        if (days < 730) return `${Math.round(days / 30.44)} months`;
        return `${fmt(days / 365.25, 1)} years`;
    }

    function toast(msg) {
        const t = $('#toast');
        t.textContent = msg;
        t.classList.add('show');
        clearTimeout(toast.timer);
        toast.timer = setTimeout(() => t.classList.remove('show'), 2400);
    }

    /* ---------- Subscription ---------- */

    function addPeriod(ts, cycle) {
        const d = new Date(ts);
        if (cycle === 'yearly') d.setFullYear(d.getFullYear() + 1); else d.setMonth(d.getMonth() + 1);
        return d.getTime();
    }

    function isPro() {
        const s = state.subscription;
        if (s.plan !== 'pro') return false;
        const now = Date.now();
        if (s.status === 'canceled' && now > s.periodEnd) {
            Object.assign(s, { plan: 'free', status: 'active', trialEnds: null, periodEnd: null });
            save();
            return false;
        }
        if (s.status === 'trialing' && now > s.trialEnds) { s.status = 'active'; save(); }
        if (s.status === 'active' && now > s.periodEnd) {
            while (now > s.periodEnd) s.periodEnd = addPeriod(s.periodEnd, s.cycle);
            save();
        }
        return true;
    }

    /**
     * DEMO checkout: nothing is charged and no payment details are collected.
     * To go live, call your backend here to create a checkout session with a
     * payment provider (e.g. Stripe Checkout), redirect to it, and set the plan
     * from the provider's webhook on your server.
     */
    function startCheckout(cycle) {
        const s = state.subscription;
        const now = Date.now();
        const trial = !s.hadTrial;
        Object.assign(s, {
            plan: 'pro', cycle,
            status: trial ? 'trialing' : 'active',
            trialEnds: trial ? now + 14 * DAY : null,
            periodEnd: trial ? now + 14 * DAY : addPeriod(now, cycle),
            hadTrial: true,
        });
        save();
        return trial;
    }

    function needPro(what) {
        if (isPro()) return true;
        openModal({
            title: 'A Pro feature',
            body: `<p><b>${esc(what)}</b> is part of Pro.</p>
                <ul style="padding-left:20px" class="muted">${PRO_FEATURES.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
                <p class="small muted">${state.settings.currency}${PRO.monthly}/month or ${state.settings.currency}${PRO.yearly}/year.${state.subscription.hadTrial ? '' : ' Try it free for 14 days.'}</p>`,
            submit: 'See plans',
            onSubmit: () => { setTimeout(() => go('plans')); },
        });
        return false;
    }

    /* ---------- Cars, reminders, tires ---------- */

    const carById = id => state.cars.find(c => c.id === id);
    function activeCar() {
        let c = carById(state.settings.activeCarId);
        if (!c && state.cars.length) { c = state.cars[0]; state.settings.activeCarId = c.id; }
        return c || null;
    }
    const carName = c => c.name || [c.year, c.make, c.model].filter(Boolean).join(' ');
    const canAddCar = () => isPro() || state.cars.length < 1;

    function setOdo(car, odo, when) {
        if (odo == null) return;
        car.odoLog = car.odoLog || [];
        car.odoLog.push({ date: when || today(), odo });
        if (odo > (car.odometer || 0)) car.odometer = odo;
    }

    function perDay(car) {
        const log = car.odoLog || [];
        if (log.length < 2) return null;
        let lo = log[0], hi = log[0];
        for (const e of log) { if (e.odo < lo.odo) lo = e; if (e.odo > hi.odo) hi = e; }
        const days = daysBetween(lo.date, hi.date);
        return days >= 14 && hi.odo > lo.odo ? (hi.odo - lo.odo) / days : null;
    }

    const typeOf = id => TYPES.find(t => t.id === id) || { id, name: OLD_NAMES[id] || 'Other', icon: '🔧', miles: 0, months: 0, trackDays: 0 };

    function defaults(t) {
        const k = unit() === 'km' ? KM_PER_MI : 1;
        return { miles: Math.round((t.miles * k) / 500) * 500, months: t.months, trackDays: t.trackDays };
    }
    const interval = (carId, typeId) => (state.intervals[carId] || {})[typeId] || defaults(typeOf(typeId));

    function lastDone(carId, typeId) {
        let best = null;
        for (const s of state.services) {
            if (s.carId === carId && s.type === typeId && (!best || s.date > best.date || (s.date === best.date && s.odometer > best.odometer))) best = s;
        }
        return best;
    }

    const RANK = { overdue: 3, soon: 2, ok: 0 };

    /** One entry per service type that has a reminder: status, a plain sentence, and how much of the interval is used. */
    function reminders(car) {
        const pro = isPro();
        const rate = perDay(car);
        const out = [];
        const untracked = [];
        for (const t of TYPES) {
            const iv = interval(car.id, t.id);
            const useTrack = pro && iv.trackDays > 0;
            if (!iv.miles && !iv.months && !useTrack) continue;
            const last = lastDone(car.id, t.id);
            if (!last) { untracked.push(t); continue; }

            const checks = [];
            if (iv.miles && last.odometer != null) {
                const left = last.odometer + iv.miles - car.odometer;
                checks.push({
                    used: (car.odometer - last.odometer) / iv.miles,
                    soon: left <= Math.max(iv.miles * 0.1, unit() === 'km' ? 800 : 500),
                    text: left > 0 ? `Due in ${dist(left)}${rate ? ` (about ${span(left / rate)})` : ''}` : `Overdue by ${dist(-left)}`,
                });
            }
            if (iv.months) {
                const due = addMonths(last.date, iv.months);
                const left = daysBetween(today(), due);
                const total = Math.max(1, daysBetween(last.date, due));
                checks.push({
                    used: (total - left) / total,
                    soon: left <= 30,
                    text: left > 0 ? `Due in ${span(left)}` : left === 0 ? 'Due today' : `Overdue by ${span(-left)}`,
                });
            }
            if (useTrack) {
                const count = state.trackDays.filter(d => d.carId === car.id && d.date > last.date).length;
                const left = iv.trackDays - count;
                checks.push({
                    used: count / iv.trackDays,
                    soon: left <= 1,
                    text: left > 1 ? `Due in ${left} track days` : left === 1 ? 'Due after your next track day' : left === 0 ? 'Due before your next track day' : `Overdue by ${-left} track day${left === -1 ? '' : 's'}`,
                });
            }
            if (!checks.length) continue;
            const top = checks.reduce((a, b) => (b.used > a.used ? b : a));
            const status = top.used >= 1 ? 'overdue' : checks.some(c => c.soon) ? 'soon' : 'ok';
            out.push({ type: t, last, status, used: top.used, text: status === 'soon' ? (checks.find(c => c.soon) || top).text : top.text });
        }
        out.sort((a, b) => RANK[b.status] - RANK[a.status] || b.used - a.used);
        return { list: out, untracked };
    }

    function tireInfo(set) {
        const ms = (set.measurements || []).slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.odo - b.odo));
        const latest = ms[ms.length - 1];
        const now = latest && latest.depth != null ? latest.depth : set.startDepth;
        const life = clamp((now - set.minDepth) / Math.max(0.1, set.startDepth - set.minDepth), 0, 1);
        const margin = isMm() ? 1.6 : 2;
        const status = now <= set.minDepth ? 'overdue' : now <= set.minDepth + margin || life <= 0.2 ? 'soon' : 'ok';
        const tds = state.trackDays.filter(d => d.tireSetId === set.id);
        const car = carById(set.carId);
        const onSet = Math.max(0, (set.active && car ? car.odometer : latest ? latest.odo : set.installOdo) - set.installOdo);
        let left = null;
        if (set.active && latest && latest.odo > set.installOdo && set.startDepth > now) {
            const wearPerDist = (set.startDepth - now) / (latest.odo - set.installOdo);
            left = Math.max(0, (now - set.minDepth) / wearPerDist - (car ? Math.max(0, car.odometer - latest.odo) : 0));
        }
        return { now, life, status, trackDays: tds.length, sessions: sum(tds.map(d => d.sessions)), onSet, left };
    }

    /* ---------- Views ---------- */

    function render() {
        const car = activeCar();
        const sel = $('#carSelect');
        sel.innerHTML = state.cars.length
            ? state.cars.map(c => `<option value="${esc(c.id)}" ${car && c.id === car.id ? 'selected' : ''}>${esc(carName(c))}</option>`).join('') + '<option value="__add">+ Add a car</option>'
            : '<option value="">No car yet</option>';
        sel.disabled = !state.cars.length;
        document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.view === ui.view));
        $('#view').innerHTML = ({ home: viewHome, history: viewHistory, tires: viewTires, plans: viewPlans }[ui.view] || viewHome)();
    }

    function go(view) {
        ui.view = view;
        try { if (location.hash.slice(1) !== view) history.replaceState(null, '', '#' + view); } catch (e) { /* hash not available */ }
        render();
        window.scrollTo(0, 0);
    }

    const welcome = () => `<div class="card empty">
        <h1>Keep your car track-ready</h1>
        <p>Log oil changes, brake fluid, track days and tires.<br>Redline Log tells you what's due next.</p>
        <div class="row" style="justify-content:center">
            <button class="btn red" data-action="addCar">Add my car</button>
            <button class="btn" data-action="sample">Try with sample data</button>
        </div>
    </div>`;

    function viewHome() {
        const car = activeCar();
        if (!car) return welcome();
        const { list, untracked } = reminders(car);
        const attention = list.filter(r => r.status !== 'ok');
        const fine = list.filter(r => r.status === 'ok');
        const tire = state.tireSets.find(t => t.carId === car.id && t.active);
        const ti = tire && tireInfo(tire);

        const row = (r, btn) => `<div class="item">
            <div><div class="name">${esc(r.type.name)}</div><div class="when ${r.status}">${esc(r.text)}</div></div>
            ${btn || `<button class="btn small" data-action="logService" data-type="${r.type.id}">Done ✓</button>`}
            <div class="bar ${r.status}"><i style="width:${clamp(r.used, 0, 1) * 100}%"></i></div>
        </div>`;

        const attentionCard = attention.length
            ? `<div class="card"><h2>Needs attention</h2>${attention.map(r => row(r)).join('')}</div>`
            : list.length ? `<div class="card all-good"><div class="tick">✓</div><div><h2 style="margin:0">All good</h2><div class="muted">Nothing is due soon.</div></div></div>` : '';

        const tireRow = ti && ti.status !== 'ok'
            ? row({ type: { name: tire.name }, status: ti.status, used: 1 - ti.life, text: `${ti.status === 'overdue' ? 'Worn out' : 'Getting low'}: ${depth(ti.now)} left` },
                '<button class="btn small" data-action="goto" data-view="tires">Check</button>')
            : '';

        const hasTrack = state.trackDays.some(d => d.carId === car.id);
        return `
            <div class="hero">
                <div>
                    <h1>${esc(carName(car))}</h1>
                    <div class="odo">${fmt(car.odometer)}<span>${unit()}</span></div>
                </div>
                <div class="row">
                    <button class="btn" data-action="mileage">Update mileage</button>
                    <button class="btn red" data-action="quickLog">+ Log</button>
                </div>
            </div>
            ${attentionCard}
            ${tireRow ? `<div class="card"><h2>Tires</h2>${tireRow}</div>` : ''}
            ${fine.length ? `<div class="card"><div class="row between"><h2>Coming up</h2><button class="link" data-action="editReminders">Change reminders</button></div>${fine.map(r => row(r)).join('')}</div>` : ''}
            ${untracked.length ? `<div class="card"><h2>Start tracking</h2><p class="muted small">When did you last do these? Log them once and reminders start.</p>
                <div class="chips">${untracked.map(t => `<button class="btn small" data-action="logService" data-type="${t.id}">+ ${esc(t.name)}</button>`).join('')}</div>
                ${fine.length ? '' : '<p style="margin-top:12px"><button class="link" data-action="editReminders">Change reminders</button></p>'}</div>` : ''}
            ${hasTrack && !isPro() ? `<div class="hint">🏁 Track days wear out brake fluid and oil fast. <button class="link" data-action="goto" data-view="plans">Pro</button> adds reminders like “brake fluid every 2 track days”.</div>` : ''}`;
    }

    function viewHistory() {
        const car = activeCar();
        if (!car) return welcome();
        const items = state.services.filter(s => s.carId === car.id).map(s => ({ kind: 'service', d: s }))
            .concat(state.trackDays.filter(t => t.carId === car.id).map(t => ({ kind: 'track', d: t })))
            .filter(x => ui.filter === 'all' || x.kind === ui.filter)
            .sort((a, b) => (a.d.date < b.d.date ? 1 : a.d.date > b.d.date ? -1 : 0));

        const year = String(new Date().getFullYear());
        const allCost = state.services.filter(s => s.carId === car.id).map(s => s.cost).concat(state.trackDays.filter(t => t.carId === car.id).map(t => t.cost));
        const yearCost = state.services.filter(s => s.carId === car.id && s.date.startsWith(year)).map(s => s.cost)
            .concat(state.trackDays.filter(t => t.carId === car.id && t.date.startsWith(year)).map(t => t.cost));
        const trackCount = state.trackDays.filter(t => t.carId === car.id && t.date.startsWith(year)).length;

        const totals = isPro()
            ? `<div class="totals"><div><span class="muted small">Spent in ${year}</span><b>${money(sum(yearCost))}</b></div><div><span class="muted small">Spent all time</span><b>${money(sum(allCost))}</b></div><div><span class="muted small">Track days in ${year}</span><b>${trackCount}</b></div></div>`
            : `<div class="locked"><span>💰 See how much you spend each year</span><button class="btn small red" data-action="goto" data-view="plans">Get Pro</button></div><div style="height:16px"></div>`;

        const entry = x => {
            const d = x.d;
            const title = x.kind === 'track' ? d.track : typeOf(d.type).name;
            const sub = x.kind === 'track'
                ? [date(d.date), d.sessions ? `${d.sessions} sessions` : '', d.bestLap ? `best ${d.bestLap}` : ''].filter(Boolean).join(' · ')
                : [date(d.date), d.odometer != null ? dist(d.odometer) : ''].filter(Boolean).join(' · ');
            return `<div class="entry">
                <div class="ico ${x.kind}">${x.kind === 'track' ? '🏁' : typeOf(d.type).icon}</div>
                <div><div class="title">${esc(title)}</div><div class="muted small">${esc(sub)}</div>${d.notes ? `<div class="small">${esc(d.notes)}</div>` : ''}</div>
                <div class="cost">${d.cost ? `<div>${money(d.cost)}</div>` : ''}<button class="link small" data-action="${x.kind === 'track' ? 'editTrack' : 'editService'}" data-id="${esc(d.id)}">Edit</button></div>
            </div>`;
        };

        const f = (id, label) => `<button class="${ui.filter === id ? 'on' : ''}" data-action="filter" data-f="${id}">${label}</button>`;
        return `${totals}
            <div class="row between" style="margin-bottom:12px">
                <div class="filters" style="margin:0">${f('all', 'All')}${f('service', 'Services')}${f('track', 'Track days')}</div>
                <button class="btn red" data-action="quickLog">+ Log</button>
            </div>
            <div class="card">${items.length ? items.map(entry).join('') : '<p class="muted">Nothing logged yet.</p>'}</div>`;
    }

    function viewTires() {
        const car = activeCar();
        if (!car) return welcome();
        const sets = state.tireSets.filter(t => t.carId === car.id);
        const cur = sets.find(t => t.active);
        const old = sets.filter(t => !t.active);

        let main;
        if (cur) {
            const i = tireInfo(cur);
            main = `<div class="card">
                <div class="row between"><div><h2 style="margin:0">${esc(cur.name)}</h2><div class="muted small">On since ${date(cur.installDate)}</div></div>
                <span class="pill ${i.status}">${{ ok: 'Good', soon: 'Getting low', overdue: 'Replace' }[i.status]}</span></div>
                <div style="margin-top:16px" class="muted small">Tread left (lowest tire)</div>
                <div class="depth">${depth(i.now)}</div>
                <div class="life ${i.status}"><i style="width:${i.life * 100}%"></i></div>
                <div class="stats"><span><b>${Math.round(i.life * 100)}%</b> life left</span><span><b>${dist(i.onSet)}</b> driven</span><span><b>${i.trackDays}</b> track days</span><span>Replace at <b>${depth(cur.minDepth)}</b></span></div>
                ${isPro()
                    ? `<p style="margin-top:12px">${i.left != null ? `About <b>${dist(i.left)}</b> left at your current wear rate.` : '<span class="muted small">Measure again after some driving to estimate how far they will last.</span>'}</p>`
                    : `<div class="locked"><span>📉 How many ${unit()} are left on these tires?</span><button class="btn small red" data-action="goto" data-view="plans">Get Pro</button></div>`}
                <div class="row" style="margin-top:16px">
                    <button class="btn red" data-action="measure" data-id="${esc(cur.id)}">Measure tread</button>
                    <button class="btn ghost" data-action="editTires" data-id="${esc(cur.id)}">Edit</button>
                </div>
            </div>`;
        } else {
            main = `<div class="card empty"><h2>No tires added</h2><p>Add the tires on your car to track tread wear.</p></div>`;
        }

        return `${main}
            <button class="btn wide" data-action="newTires">+ New set of tires</button>
            ${old.length ? `<div class="card" style="margin-top:16px"><h2>Old sets</h2>${old.map(t => `<div class="entry"><div class="ico">⭕</div><div><div class="title">${esc(t.name)}</div><div class="muted small">${date(t.installDate)} · ${depth(tireInfo(t).now)} left</div></div><button class="link small" data-action="mount" data-id="${esc(t.id)}">Put back on</button></div>`).join('')}</div>` : ''}`;
    }

    function viewPlans() {
        const pro = isPro();
        const s = state.subscription;
        const c = state.settings.currency;
        const status = !pro ? '' : s.status === 'trialing' ? `Free trial until ${dateTs(s.trialEnds)}` : s.status === 'canceled' ? `Canceled — Pro until ${dateTs(s.periodEnd)}` : `Renews ${dateTs(s.periodEnd)} (${s.cycle})`;
        return `
            ${pro ? `<div class="card row between"><div><h2 style="margin:0">You're on Pro</h2><div class="muted">${esc(status)}</div></div>
                ${s.status === 'canceled' ? '<button class="btn red" data-action="resume">Keep Pro</button>' : '<button class="btn ghost" data-action="cancel">Cancel</button>'}</div>` : ''}
            <div class="plans">
                <div class="card plan">
                    <h2 style="margin:0">Free</h2>
                    <div class="price">${c}0</div>
                    <ul>${FREE_FEATURES.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
                    <button class="btn" disabled>${pro ? 'Included' : 'Your plan'}</button>
                </div>
                <div class="card plan pro">
                    <div class="row between"><h2 style="margin:0">Pro</h2><span class="pill pro">Best for track days</span></div>
                    <div class="price">${c}${PRO.monthly}<small> / month</small></div>
                    <div class="muted small" style="margin-top:-6px">or ${c}${PRO.yearly} a year (save 20%)</div>
                    <ul><li>Everything in Free</li>${PRO_FEATURES.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
                    ${pro ? '<button class="btn" disabled>Your plan</button>' : `
                        <button class="btn red" data-action="buy" data-cycle="monthly">${s.hadTrial ? `Get Pro — ${c}${PRO.monthly}/month` : 'Start 14-day free trial'}</button>
                        <button class="btn ghost" data-action="buy" data-cycle="yearly">Or pay yearly — ${c}${PRO.yearly}</button>`}
                </div>
            </div>
            <p class="note">Demo billing: no payment is taken or collected. Cancel any time; your data is always kept.</p>`;
    }

    /* ---------- Modals ---------- */

    function openModal({ title, body, submit = 'Save', onSubmit, extra = '' }) {
        $('#modalRoot').innerHTML = `<div class="backdrop"><div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><form>
            <header><h2>${esc(title)}</h2><button type="button" class="close" data-close aria-label="Close">×</button></header>
            <div class="body">${body}</div>
            ${onSubmit ? `<footer>${extra}<button class="btn red" type="submit">${esc(submit)}</button></footer>` : ''}
        </form></div></div>`;
        const form = $('#modalRoot form');
        form.addEventListener('submit', e => {
            e.preventDefault();
            if (onSubmit(Object.fromEntries(new FormData(form))) !== false) closeModal();
        });
        const first = form.querySelector('input, select');
        if (first) setTimeout(() => first.focus(), 30);
    }
    const closeModal = () => { $('#modalRoot').innerHTML = ''; };
    const field = (label, input) => `<label class="f"><span>${label}</span>${input}</label>`;
    const confirmBox = (title, text, label, yes) => openModal({ title, body: `<p>${text}</p>`, submit: label, onSubmit: () => { yes(); } });

    function carForm(car) {
        const c = car || {};
        openModal({
            title: car ? 'Edit car' : 'Add your car',
            body: `${field('Name', `<input name="name" value="${esc(c.name || '')}" placeholder="e.g. Track Miata" maxlength="40">`)}
                <div class="two">
                    ${field('Make', `<input name="make" value="${esc(c.make || '')}" required maxlength="30">`)}
                    ${field('Model', `<input name="model" value="${esc(c.model || '')}" required maxlength="30">`)}
                    ${field('Year', `<input name="year" type="number" min="1900" max="2100" value="${esc(c.year || '')}">`)}
                    ${field(`Mileage (${unit()})`, `<input name="odo" type="number" min="0" value="${esc(c.odometer != null ? c.odometer : '')}" required>`)}
                </div>`,
            extra: car ? `<button type="button" class="btn ghost" data-action="deleteCar" data-id="${esc(car.id)}">Delete</button>` : '',
            onSubmit: d => {
                const odo = num(d.odo) || 0;
                const fields = { name: d.name.trim(), make: d.make.trim(), model: d.model.trim(), year: num(d.year) };
                if (car) {
                    Object.assign(car, fields);
                    if (odo !== car.odometer) { car.odometer = odo; setOdo(car, odo); }
                } else {
                    const n = Object.assign({ id: uid(), odometer: odo, odoLog: [] }, fields);
                    setOdo(n, odo);
                    state.cars.push(n);
                    state.settings.activeCarId = n.id;
                }
                save(); render();
                toast(car ? 'Car saved' : 'Car added');
            },
        });
    }

    function serviceForm(rec, type) {
        const car = activeCar();
        const s = rec || { date: today(), odometer: car.odometer, type: type || 'engine_oil' };
        const known = TYPES.some(t => t.id === s.type);
        openModal({
            title: rec ? 'Edit service' : 'Log a service',
            body: `${field('What did you do?', `<select name="type">${TYPES.map(t => `<option value="${t.id}" ${t.id === s.type ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}${known ? '' : `<option value="${esc(s.type)}" selected>${esc(typeOf(s.type).name)}</option>`}</select>`)}
                <div class="two">
                    ${field('Date', `<input name="date" type="date" value="${esc(s.date)}" required>`)}
                    ${field(`Mileage (${unit()})`, `<input name="odo" type="number" min="0" value="${esc(s.odometer != null ? s.odometer : '')}" required>`)}
                </div>
                ${field(`Cost (${esc(state.settings.currency)}, optional)`, `<input name="cost" type="number" min="0" step="0.01" value="${esc(s.cost != null ? s.cost : '')}">`)}
                ${field('Notes (optional)', `<textarea name="notes" maxlength="500" placeholder="Oil brand, parts, who did it">${esc([s.product, s.shop, s.notes].filter(Boolean).join(' · '))}</textarea>`)}`,
            extra: rec ? `<button type="button" class="btn ghost" data-action="deleteService" data-id="${esc(rec.id)}">Delete</button>` : '',
            onSubmit: d => {
                const v = { type: d.type, date: d.date, odometer: num(d.odo), cost: num(d.cost), notes: d.notes.trim(), product: '', shop: '' };
                if (rec) Object.assign(rec, v); else state.services.push(Object.assign({ id: uid(), carId: car.id }, v));
                setOdo(car, v.odometer, v.date);
                save(); render();
                toast(`${typeOf(v.type).name} saved`);
            },
        });
    }

    function trackForm(rec) {
        const car = activeCar();
        const t = rec || { date: today(), sessions: 4 };
        const tracks = [...new Set(state.trackDays.map(x => x.track))];
        openModal({
            title: rec ? 'Edit track day' : 'Log a track day',
            body: `${field('Track', `<input name="track" list="tracks" value="${esc(t.track || '')}" required maxlength="60"><datalist id="tracks">${tracks.map(x => `<option value="${esc(x)}">`).join('')}</datalist>`)}
                <div class="two">
                    ${field('Date', `<input name="date" type="date" value="${esc(t.date)}" required>`)}
                    ${field('Sessions', `<input name="sessions" type="number" min="0" max="30" value="${esc(t.sessions != null ? t.sessions : '')}">`)}
                    ${field('Best lap (optional)', `<input name="lap" value="${esc(t.bestLap || '')}" placeholder="1:42.3" maxlength="12">`)}
                    ${field(`Cost (${esc(state.settings.currency)}, optional)`, `<input name="cost" type="number" min="0" step="0.01" value="${esc(t.cost != null ? t.cost : '')}">`)}
                </div>
                ${field('Notes (optional)', `<textarea name="notes" maxlength="500" placeholder="Tire pressures, how the car felt">${esc(t.notes || '')}</textarea>`)}`,
            extra: rec ? `<button type="button" class="btn ghost" data-action="deleteTrack" data-id="${esc(rec.id)}">Delete</button>` : '',
            onSubmit: d => {
                const v = { track: d.track.trim(), date: d.date, sessions: num(d.sessions) || 0, bestLap: d.lap.trim(), cost: num(d.cost), notes: d.notes.trim() };
                if (rec) Object.assign(rec, v);
                else {
                    const tire = state.tireSets.find(s => s.carId === car.id && s.active);
                    state.trackDays.push(Object.assign({ id: uid(), carId: car.id, tireSetId: tire ? tire.id : null }, v));
                }
                save(); render();
                toast('Track day saved');
            },
        });
    }

    function tireForm(set) {
        const car = activeCar();
        const s = set || { installDate: today(), installOdo: car.odometer, startDepth: isMm() ? 8 : 10, minDepth: isMm() ? 2.4 : 3 };
        const u = isMm() ? 'mm' : '32nds of an inch';
        openModal({
            title: set ? 'Edit tires' : 'New set of tires',
            body: `${field('Tire name', `<input name="name" value="${esc(s.name || '')}" required maxlength="50" placeholder="Brand and model">`)}
                <div class="two">
                    ${field('Put on', `<input name="date" type="date" value="${esc(s.installDate)}" required>`)}
                    ${field(`Mileage then (${unit()})`, `<input name="odo" type="number" min="0" value="${esc(s.installOdo)}" required>`)}
                    ${field(`New tread (${u})`, `<input name="start" type="number" min="0" step="0.1" value="${esc(s.startDepth)}" required>`)}
                    ${field(`Replace at (${u})`, `<input name="min" type="number" min="0" step="0.1" value="${esc(s.minDepth)}" required>`)}
                </div>`,
            extra: set ? `<button type="button" class="btn ghost" data-action="deleteTires" data-id="${esc(set.id)}">Delete</button>` : '',
            onSubmit: d => {
                const v = { name: d.name.trim(), installDate: d.date, installOdo: num(d.odo) || 0, startDepth: num(d.start), minDepth: num(d.min) };
                if (v.minDepth >= v.startDepth) { toast('“Replace at” must be less than new tread'); return false; }
                if (set) Object.assign(set, v);
                else {
                    state.tireSets.forEach(t => { if (t.carId === car.id) t.active = false; });
                    state.tireSets.push(Object.assign({ id: uid(), carId: car.id, active: true, category: '', measurements: [] }, v));
                }
                save(); render();
                toast('Tires saved');
            },
        });
    }

    function measureForm(set) {
        const car = carById(set.carId);
        const i = tireInfo(set);
        openModal({
            title: 'Measure tread',
            body: `<p class="muted small">Check all four tires and enter the lowest reading.</p>
                ${field(`Tread depth (${isMm() ? 'mm' : '32nds of an inch'})`, `<input name="depth" type="number" min="0" step="0.1" value="${esc(i.now)}" required>`)}
                <div class="two">
                    ${field('Date', `<input name="date" type="date" value="${today()}" required>`)}
                    ${field(`Mileage (${unit()})`, `<input name="odo" type="number" min="0" value="${car ? car.odometer : ''}" required>`)}
                </div>`,
            onSubmit: d => {
                const m = { id: uid(), date: d.date, odo: num(d.odo), depth: num(d.depth) };
                set.measurements = set.measurements || [];
                set.measurements.push(m);
                if (car) setOdo(car, m.odo, m.date);
                save(); render();
                toast(tireInfo(set).status === 'overdue' ? 'Time for new tires' : 'Tread saved');
            },
        });
    }

    function mileageForm() {
        const car = activeCar();
        openModal({
            title: 'Update mileage',
            body: field(`Current mileage (${unit()})`, `<input name="odo" type="number" min="0" value="${car.odometer}" required>`),
            onSubmit: d => {
                const v = num(d.odo);
                if (v < car.odometer) car.odometer = v;
                setOdo(car, v);
                save(); render();
                toast('Mileage updated');
            },
        });
    }

    function remindersForm() {
        const car = activeCar();
        const pro = isPro();
        openModal({
            title: 'Reminders',
            body: `<p class="muted small">You get a reminder at whichever comes first. Leave a box empty to turn it off.</p>
                <table class="rem-table"><thead><tr><th></th><th>Every ${unit()}</th><th>Months</th><th>Track days${pro ? '' : ' (Pro)'}</th></tr></thead><tbody>
                ${TYPES.filter(t => t.id !== 'other').map(t => {
                    const iv = interval(car.id, t.id);
                    const inp = (k, step) => `<input type="number" min="0" step="${step}" name="${t.id}.${k}" value="${iv[k] || ''}" aria-label="${esc(t.name)} ${k}" ${k === 'trackDays' && !pro ? 'disabled' : ''}>`;
                    return `<tr><td>${esc(t.name)}</td><td>${inp('miles', 100)}</td><td>${inp('months', 1)}</td><td>${inp('trackDays', 1)}</td></tr>`;
                }).join('')}
                </tbody></table>`,
            extra: '<button type="button" class="btn ghost" data-action="resetReminders">Defaults</button>',
            onSubmit: d => {
                const next = {};
                for (const t of TYPES) {
                    if (t.id === 'other') continue;
                    const old = interval(car.id, t.id);
                    next[t.id] = {
                        miles: num(d[`${t.id}.miles`]) || 0,
                        months: num(d[`${t.id}.months`]) || 0,
                        trackDays: pro ? num(d[`${t.id}.trackDays`]) || 0 : old.trackDays,
                    };
                }
                state.intervals[car.id] = next;
                save(); render();
                toast('Reminders saved');
            },
        });
    }

    function settingsForm() {
        const s = state.settings;
        openModal({
            title: 'Settings',
            body: `${field('Units', `<select name="unit"><option value="mi" ${s.unit === 'mi' ? 'selected' : ''}>Miles</option><option value="km" ${s.unit === 'km' ? 'selected' : ''}>Kilometres</option></select>`)}
                ${field('Currency symbol', `<input name="currency" value="${esc(s.currency)}" maxlength="3">`)}
                <div class="row">${state.cars.length ? '' : '<button type="button" class="btn" data-action="sample">Load sample data</button>'}
                <button type="button" class="btn ghost" data-action="erase">Erase all data</button></div>`,
            onSubmit: d => {
                convertUnits(d.unit);
                s.currency = d.currency.trim() || '$';
                save(); render();
                toast('Settings saved');
            },
        });
    }

    function quickLog() {
        if (!activeCar()) return carForm();
        openModal({
            title: 'What do you want to log?',
            body: `<div class="choices">
                <button type="button" class="choice" data-action="logService"><span>🔧</span>Service</button>
                <button type="button" class="choice" data-action="logTrack"><span>🏁</span>Track day</button>
                <button type="button" class="choice" data-action="measureCurrent"><span>⭕</span>Tire tread</button>
                <button type="button" class="choice" data-action="mileage"><span>📍</span>Mileage</button>
            </div>`,
        });
    }

    /* ---------- Units ---------- */

    function convertUnits(to) {
        if (to === unit()) return;
        const k = to === 'km' ? KM_PER_MI : 1 / KM_PER_MI;
        const dk = to === 'km' ? MM_PER_32ND : 1 / MM_PER_32ND;
        const d = v => (v == null ? v : Math.round(v * k));
        const p = v => (v == null ? v : Math.round(v * dk * 10) / 10);
        for (const c of state.cars) { c.odometer = d(c.odometer); (c.odoLog || []).forEach(e => { e.odo = d(e.odo); }); }
        state.services.forEach(s => { s.odometer = d(s.odometer); });
        state.trackDays.forEach(t => { if (t.trackMiles != null) t.trackMiles = Math.round(t.trackMiles * k * 10) / 10; });
        state.tireSets.forEach(t => {
            t.installOdo = d(t.installOdo); t.startDepth = p(t.startDepth); t.minDepth = p(t.minDepth);
            (t.measurements || []).forEach(m => { m.odo = d(m.odo); m.depth = p(m.depth); ['fl', 'fr', 'rl', 'rr'].forEach(x => { if (m[x] != null) m[x] = p(m[x]); }); });
        });
        for (const car of Object.values(state.intervals)) for (const iv of Object.values(car)) if (iv.miles) iv.miles = Math.round((iv.miles * k) / 100) * 100;
        state.settings.unit = to;
    }

    /* ---------- Sample data ---------- */

    function sample() {
        const id = uid();
        const car = { id, name: 'Weekend Roadster', year: 2017, make: 'Mazda', model: 'MX-5', odometer: 48210, odoLog: [{ date: shift(-400), odo: 41200 }, { date: shift(-3), odo: 48210 }] };
        const svc = (days, odometer, type, cost, notes) => ({ id: uid(), carId: id, date: shift(-days), odometer, type, cost, notes });
        const tire = { id: uid(), carId: id, name: '200TW track tire', installDate: shift(-410), installOdo: 42000, startDepth: 9, minDepth: 3, active: true, measurements: [
            { id: uid(), date: shift(-200), odo: 44500, depth: 7 }, { id: uid(), date: shift(-10), odo: 47900, depth: 4.5 },
        ] };
        const td = (days, track, lap, cost) => ({ id: uid(), carId: id, date: shift(-days), track, sessions: 5, bestLap: lap, cost, tireSetId: tire.id, notes: '' });
        state.cars.push(car);
        state.services.push(
            svc(120, 45900, 'engine_oil', 68, '5W-30 synthetic + filter'),
            svc(345, 43400, 'brake_fluid', 42, 'DOT 4 racing fluid'),
            svc(330, 43400, 'brake_pads', 289, 'Track pads, front'),
            svc(700, 38900, 'trans_fluid', 55, ''),
            svc(700, 38900, 'diff_fluid', 48, ''),
            svc(220, 44500, 'alignment', 160, 'Track alignment'),
            svc(1400, 30200, 'coolant', 85, ''),
        );
        state.tireSets.push(tire);
        state.trackDays.push(td(300, 'Lakeside Raceway', '1:46.9', 295), td(150, 'Lakeside Raceway', '1:44.1', 295), td(30, 'Canyon Circuit', '1:58.7', 310));
        state.settings.activeCarId = id;
        save();
        go('home');
        toast('Sample data loaded');
    }

    /* ---------- Events ---------- */

    const remove = (list, id) => state[list].filter(x => x.id !== id);

    const actions = {
        goto: d => go(d.view),
        quickLog,
        addCar: () => (canAddCar() ? carForm() : needPro('More than one car')),
        editCar: () => (activeCar() ? carForm(activeCar()) : carForm()),
        settings: settingsForm,
        sample,
        mileage: () => (activeCar() ? mileageForm() : carForm()),
        logService: d => serviceForm(null, d.type),
        editService: d => serviceForm(state.services.find(s => s.id === d.id)),
        logTrack: () => trackForm(),
        editTrack: d => trackForm(state.trackDays.find(t => t.id === d.id)),
        newTires: () => tireForm(),
        editTires: d => tireForm(state.tireSets.find(t => t.id === d.id)),
        measure: d => measureForm(state.tireSets.find(t => t.id === d.id)),
        measureCurrent: () => {
            const t = state.tireSets.find(s => s.carId === activeCar().id && s.active);
            t ? measureForm(t) : tireForm();
        },
        mount: d => {
            const set = state.tireSets.find(t => t.id === d.id);
            state.tireSets.forEach(t => { if (t.carId === set.carId) t.active = false; });
            set.active = true;
            save(); render();
        },
        editReminders: remindersForm,
        resetReminders: () => { delete state.intervals[activeCar().id]; save(); render(); toast('Reminders reset'); },
        filter: d => { ui.filter = d.f; render(); },
        deleteCar: d => confirmBox('Delete this car?', 'Its whole history will be deleted too.', 'Delete', () => {
            state.cars = remove('cars', d.id);
            ['services', 'trackDays', 'tireSets'].forEach(k => { state[k] = state[k].filter(x => x.carId !== d.id); });
            delete state.intervals[d.id];
            save(); render();
        }),
        deleteService: d => confirmBox('Delete this service?', 'This cannot be undone.', 'Delete', () => { state.services = remove('services', d.id); save(); render(); }),
        deleteTrack: d => confirmBox('Delete this track day?', 'This cannot be undone.', 'Delete', () => { state.trackDays = remove('trackDays', d.id); save(); render(); }),
        deleteTires: d => confirmBox('Delete these tires?', 'This cannot be undone.', 'Delete', () => { state.tireSets = remove('tireSets', d.id); save(); render(); }),
        erase: () => confirmBox('Erase everything?', 'All cars and history on this device will be deleted.', 'Erase', () => {
            const sub = state.subscription;
            state = fresh();
            state.subscription = sub;
            save(); go('home');
        }),
        buy: d => {
            const trial = !state.subscription.hadTrial;
            openModal({
                title: trial ? 'Start your free trial' : 'Get Pro',
                body: `<p>Pro, billed ${d.cycle === 'yearly' ? `${state.settings.currency}${PRO.yearly} a year` : `${state.settings.currency}${PRO.monthly} a month`}.</p>
                    ${trial ? `<p>Free until <b>${dateTs(Date.now() + 14 * DAY)}</b>. Cancel before then and you pay nothing.</p>` : ''}
                    <p class="muted small">Demo mode: no payment is taken or collected.</p>`,
                submit: trial ? 'Start free trial' : 'Confirm',
                onSubmit: () => { startCheckout(d.cycle); render(); toast('Welcome to Pro!'); },
            });
        },
        cancel: () => {
            const s = state.subscription;
            const end = s.status === 'trialing' ? s.trialEnds : s.periodEnd;
            confirmBox('Cancel Pro?', `You keep Pro until ${dateTs(end)}. Your data is never deleted.`, 'Cancel Pro', () => {
                s.status = 'canceled'; s.periodEnd = end; save(); render();
            });
        },
        resume: () => {
            const s = state.subscription;
            s.status = s.trialEnds && Date.now() < s.trialEnds ? 'trialing' : 'active';
            save(); render(); toast('Pro kept');
        },
    };

    document.addEventListener('click', e => {
        if (e.target.closest('[data-close]') || e.target.classList.contains('backdrop')) return closeModal();
        const tab = e.target.closest('#tabs button');
        if (tab) return go(tab.dataset.view);
        const el = e.target.closest('[data-action]');
        if (!el || el.disabled || !actions[el.dataset.action]) return;
        e.preventDefault();
        if (el.closest('#modalRoot')) closeModal();
        actions[el.dataset.action](el.dataset);
    });

    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

    $('#carSelect').addEventListener('change', e => {
        if (e.target.value === '__add') { render(); return actions.addCar(); }
        state.settings.activeCarId = e.target.value;
        save(); render();
    });

    const fromHash = () => { const h = location.hash.slice(1); if (['home', 'history', 'tires', 'plans'].includes(h)) ui.view = h; };
    window.addEventListener('hashchange', () => { fromHash(); render(); });
    fromHash();
    render();
}
