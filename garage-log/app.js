/* Redline Log — service log for performance cars.
 * Everything is stored in localStorage. Subscriptions run in demo mode:
 * see startCheckout() for where a real payment provider plugs in. */
'use strict';

(() => {
    const STORE_KEY = 'redline-log-v1';
    const DAY = 86400000;
    const KM_PER_MI = 1.609344;
    const MM_PER_32ND = 0.79375;

    /* ------------------------------------------------------------------ */
    /* Catalog                                                             */
    /* ------------------------------------------------------------------ */

    // Default intervals are in miles; converted when the garage uses km.
    // trackDays = "due after this many track days" (Paddock plan and up).
    const SERVICE_TYPES = [
        { id: 'engine_oil', name: 'Engine oil & filter', fluid: true, miles: 5000, months: 6, trackDays: 3 },
        { id: 'brake_fluid', name: 'Brake fluid flush', fluid: true, miles: 0, months: 12, trackDays: 2 },
        { id: 'trans_fluid', name: 'Transmission fluid', fluid: true, miles: 30000, months: 36, trackDays: 8 },
        { id: 'diff_fluid', name: 'Differential fluid', fluid: true, miles: 30000, months: 36, trackDays: 6 },
        { id: 'coolant', name: 'Coolant', fluid: true, miles: 50000, months: 60, trackDays: 0 },
        { id: 'ps_fluid', name: 'Power steering fluid', fluid: true, miles: 50000, months: 48, trackDays: 0 },
        { id: 'brake_pads', name: 'Brake pads', miles: 0, months: 0, trackDays: 5 },
        { id: 'rotors', name: 'Brake rotors', miles: 0, months: 0, trackDays: 0 },
        { id: 'spark_plugs', name: 'Spark plugs', miles: 30000, months: 48, trackDays: 0 },
        { id: 'air_filter', name: 'Engine air filter', miles: 15000, months: 24, trackDays: 0 },
        { id: 'alignment', name: 'Alignment', miles: 12000, months: 12, trackDays: 4 },
        { id: 'nut_bolt', name: 'Nut & bolt inspection', miles: 0, months: 0, trackDays: 1 },
        { id: 'other', name: 'Other / modification', miles: 0, months: 0, trackDays: 0 },
    ];

    const TIRE_CATEGORIES = ['Street', '200TW', 'R-compound', 'Slick', 'Winter'];
    const CONDITIONS = ['Dry', 'Damp', 'Wet', 'Mixed'];

    const PLANS = {
        free: { id: 'free', rank: 0, name: 'Street', monthly: 0, yearly: 0, tagline: 'Keep one car healthy.' },
        pro: { id: 'pro', rank: 1, name: 'Paddock', monthly: 5, yearly: 48, tagline: 'For drivers who track regularly.' },
        crew: { id: 'crew', rank: 2, name: 'Pit Crew', monthly: 10, yearly: 96, tagline: 'Full ownership costs and resale-ready records.' },
    };

    const FEATURES = {
        unlimitedCars: { plan: 'pro', label: 'Unlimited cars' },
        trackIntervals: { plan: 'pro', label: 'Track-day based service intervals' },
        tireProjection: { plan: 'pro', label: 'Tire wear charts & remaining-life projection' },
        export: { plan: 'pro', label: 'CSV & JSON export' },
        notifications: { plan: 'pro', label: 'Browser alerts for overdue service' },
        analytics: { plan: 'crew', label: 'Cost analytics & cost per mile' },
        report: { plan: 'crew', label: 'Printable service history for resale' },
        customTypes: { plan: 'crew', label: 'Custom service items & intervals' },
    };

    const FREE_FEATURES = [
        '1 car',
        'Service log for fluids, brakes & parts',
        'Mileage and time-based reminders',
        'Track day log with best laps',
        'Tire tread depth tracking',
        'JSON backup restore',
    ];

    /* ------------------------------------------------------------------ */
    /* State                                                               */
    /* ------------------------------------------------------------------ */

    function defaultState() {
        return {
            version: 1,
            settings: { unit: 'mi', currency: '$', activeCarId: null, notifications: false },
            subscription: { plan: 'free', cycle: 'monthly', status: 'active', trialEnds: null, periodEnd: null, hadTrial: false },
            cars: [],
            services: [],
            trackDays: [],
            tireSets: [],
            intervals: {},
            customTypes: [],
        };
    }

    function load() {
        try {
            const raw = localStorage.getItem(STORE_KEY);
            if (raw) return normalize(JSON.parse(raw));
        } catch (e) {
            console.warn('Could not read saved data', e);
        }
        return defaultState();
    }

    function normalize(s) {
        const d = defaultState();
        return Object.assign(d, s, {
            settings: Object.assign(d.settings, s.settings),
            subscription: Object.assign(d.subscription, s.subscription),
        });
    }

    let state = load();
    const ui = { view: 'dashboard', billingCycle: 'yearly', serviceFilter: 'all', trackYear: 'all' };

    function save() {
        try {
            localStorage.setItem(STORE_KEY, JSON.stringify(state));
        } catch (e) {
            toast('Could not save — browser storage is full or blocked.');
        }
    }

    const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

    /* ------------------------------------------------------------------ */
    /* Helpers                                                             */
    /* ------------------------------------------------------------------ */

    const $ = (sel, root = document) => root.querySelector(sel);

    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    function num(v) {
        if (v === '' || v == null) return null;
        const n = Number(v);
        return isNaN(n) ? null : n;
    }

    const sum = arr => arr.reduce((a, b) => a + (Number(b) || 0), 0);
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const roundTo = (v, step) => Math.round(v / step) * step;

    function fmtNum(n, digits = 0) {
        if (n == null || isNaN(n)) return '—';
        return Number(n).toLocaleString(undefined, { maximumFractionDigits: digits });
    }

    function fmtMoney(n) {
        if (n == null || isNaN(n)) return '—';
        return state.settings.currency + Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    const distU = () => state.settings.unit;
    const fmtDist = n => `${fmtNum(n)} ${distU()}`;
    const depthIsMm = () => state.settings.unit === 'km';
    const depthU = () => (depthIsMm() ? 'mm' : '/32″');
    const fmtDepth = d => (d == null || isNaN(d) ? '—' : depthIsMm() ? `${fmtNum(d, 1)} mm` : `${fmtNum(d, 1)}/32″`);

    function isoDate(d) {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    const todayStr = () => isoDate(new Date());
    const parseDate = s => new Date(s + 'T00:00:00');
    const daysBetween = (a, b) => Math.round((parseDate(b) - parseDate(a)) / DAY);

    function addMonths(s, n) {
        const d = parseDate(s);
        const day = d.getDate();
        d.setMonth(d.getMonth() + n);
        if (d.getDate() < day) d.setDate(0);
        return isoDate(d);
    }

    function shiftDays(n) {
        const d = new Date();
        d.setDate(d.getDate() + n);
        return isoDate(d);
    }

    const fmtDate = s => (s ? parseDate(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—');
    const fmtTs = ts => new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

    function relDays(days) {
        days = Math.round(days);
        if (days <= 0) return 'today';
        if (days === 1) return '1 day';
        if (days < 14) return `${days} days`;
        if (days < 60) return `${Math.round(days / 7)} weeks`;
        if (days < 730) return `${Math.round(days / 30.44)} months`;
        return `${fmtNum(days / 365.25, 1)} years`;
    }

    function parseLap(s) {
        if (!s) return null;
        const parts = String(s).trim().split(':');
        if (parts.length > 2 || parts.some(p => p === '' || isNaN(Number(p)))) return null;
        return parts.length === 2 ? Number(parts[0]) * 60 + Number(parts[1]) : Number(parts[0]);
    }

    function toast(msg) {
        const el = $('#toast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toast.t);
        toast.t = setTimeout(() => el.classList.remove('show'), 2600);
    }

    function download(name, text, type) {
        const url = URL.createObjectURL(new Blob([text], { type }));
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    const STATUS_RANK = { overdue: 3, soon: 2, unknown: 1, ok: 0 };
    const worst = list => list.reduce((w, s) => (STATUS_RANK[s] > STATUS_RANK[w] ? s : w), 'ok');
    const STATUS_LABEL = { overdue: 'Overdue', soon: 'Due soon', ok: 'OK', unknown: 'No record' };

    /* ------------------------------------------------------------------ */
    /* Subscription                                                        */
    /* ------------------------------------------------------------------ */

    function addPeriod(ts, cycle) {
        const d = new Date(ts);
        if (cycle === 'yearly') d.setFullYear(d.getFullYear() + 1);
        else d.setMonth(d.getMonth() + 1);
        return d.getTime();
    }

    function refreshSubscription() {
        const s = state.subscription;
        if (s.plan === 'free') return;
        const now = Date.now();
        let changed = false;
        if (s.status === 'canceled' && s.periodEnd && now > s.periodEnd) {
            Object.assign(s, { plan: 'free', status: 'active', trialEnds: null, periodEnd: null });
            changed = true;
        } else if (s.status === 'trialing' && s.trialEnds && now > s.trialEnds) {
            s.status = 'active';
            s.periodEnd = addPeriod(s.trialEnds, s.cycle);
            changed = true;
        }
        if (s.status === 'active' && s.periodEnd && now > s.periodEnd) {
            while (now > s.periodEnd) s.periodEnd = addPeriod(s.periodEnd, s.cycle);
            changed = true;
        }
        if (changed) save();
    }

    function plan() {
        refreshSubscription();
        return PLANS[state.subscription.plan] || PLANS.free;
    }

    const has = feature => plan().rank >= PLANS[FEATURES[feature].plan].rank;

    function requireFeature(feature) {
        if (has(feature)) return true;
        openUpgrade(feature);
        return false;
    }

    const canAddCar = () => has('unlimitedCars') || state.cars.length < 1;

    /**
     * DEMO checkout. Nothing is charged and no payment details are collected.
     * To go live, replace the body with a call to your backend that creates a
     * checkout session with your payment provider (e.g. Stripe Checkout) and
     * redirects to it; then set state.subscription from your webhook/API.
     */
    function startCheckout(planId, cycle) {
        const s = state.subscription;
        const now = Date.now();
        const trial = !s.hadTrial;
        Object.assign(s, {
            plan: planId,
            cycle,
            status: trial ? 'trialing' : 'active',
            trialEnds: trial ? now + 14 * DAY : null,
            periodEnd: trial ? now + 14 * DAY : addPeriod(now, cycle),
            hadTrial: true,
        });
        save();
        return trial;
    }

    function changePlan(planId, cycle) {
        const s = state.subscription;
        if (s.plan === 'free') return startCheckout(planId, cycle);
        s.plan = planId;
        s.cycle = cycle;
        if (s.status === 'canceled') s.status = s.trialEnds && Date.now() < s.trialEnds ? 'trialing' : 'active';
        save();
        return false;
    }

    /* ------------------------------------------------------------------ */
    /* Domain                                                              */
    /* ------------------------------------------------------------------ */

    const carById = id => state.cars.find(c => c.id === id);

    function activeCar() {
        let car = carById(state.settings.activeCarId);
        if (!car && state.cars.length) {
            car = state.cars[0];
            state.settings.activeCarId = car.id;
        }
        return car || null;
    }

    const carLabel = c => (c ? c.name || [c.year, c.make, c.model].filter(Boolean).join(' ') : '');
    const carSpec = c => [c.year, c.make, c.model, c.trim].filter(Boolean).join(' ');

    function recordOdo(car, odo, date) {
        if (odo == null || isNaN(odo)) return;
        car.odoLog = car.odoLog || [];
        car.odoLog.push({ date: date || todayStr(), odo });
        if (odo > (car.odometer || 0)) car.odometer = odo;
    }

    /** Average distance per day, from the lowest and highest odometer readings we know of. */
    function distPerDay(car) {
        const log = (car.odoLog || []).filter(e => e.odo != null);
        if (log.length < 2) return null;
        let lo = log[0], hi = log[0];
        for (const e of log) {
            if (e.odo < lo.odo) lo = e;
            if (e.odo > hi.odo) hi = e;
        }
        const days = daysBetween(lo.date, hi.date);
        if (days < 14) return null;
        const r = (hi.odo - lo.odo) / days;
        return r > 0 ? r : null;
    }

    const allTypes = () => SERVICE_TYPES.concat(state.customTypes || []);
    const typeById = id => allTypes().find(t => t.id === id) || { id, name: 'Removed item', miles: 0, months: 0, trackDays: 0 };

    function defaultInterval(t) {
        const k = state.settings.unit === 'km' && !t.custom ? KM_PER_MI : 1;
        return { miles: t.custom ? t.miles : roundTo(t.miles * k, 500), months: t.months, trackDays: t.trackDays };
    }

    function getInterval(carId, typeId) {
        const o = (state.intervals[carId] || {})[typeId];
        return o || defaultInterval(typeById(typeId));
    }

    function lastService(carId, typeId) {
        let best = null;
        for (const s of state.services) {
            if (s.carId !== carId || s.type !== typeId) continue;
            if (!best || s.date > best.date || (s.date === best.date && (s.odometer || 0) > (best.odometer || 0))) best = s;
        }
        return best;
    }

    function computeReminders(car) {
        const out = [];
        const trackOK = has('trackIntervals');
        const rate = distPerDay(car);
        const today = todayStr();

        for (const t of allTypes()) {
            const iv = getInterval(car.id, t.id);
            const useTrack = trackOK && iv.trackDays > 0;
            if (!iv.miles && !iv.months && !useTrack) continue;

            const last = lastService(car.id, t.id);
            if (!last) {
                out.push({ type: t, status: 'unknown', parts: [], used: 0 });
                continue;
            }

            const parts = [];
            if (iv.miles && last.odometer != null) {
                const due = last.odometer + iv.miles;
                const left = due - car.odometer;
                const used = (car.odometer - last.odometer) / iv.miles;
                const status = left <= 0 ? 'overdue' : left <= Math.max(iv.miles * 0.1, distU() === 'km' ? 800 : 500) ? 'soon' : 'ok';
                parts.push({
                    status, used,
                    text: left > 0 ? `${fmtDist(left)} left` : `${fmtDist(-left)} over`,
                    sub: `at ${fmtNum(due)}${left > 0 && rate ? ` · ≈ ${relDays(left / rate)}` : ''}`,
                });
            }
            if (iv.months) {
                const due = addMonths(last.date, iv.months);
                const left = daysBetween(today, due);
                const total = Math.max(1, daysBetween(last.date, due));
                const status = left <= 0 ? 'overdue' : left <= 30 ? 'soon' : 'ok';
                parts.push({
                    status, used: (total - left) / total,
                    text: left > 0 ? `${relDays(left)} left` : left === 0 ? 'due today' : `${relDays(-left)} over`,
                    sub: `by ${fmtDate(due)}`,
                });
            }
            if (useTrack) {
                const count = state.trackDays.filter(d => d.carId === car.id && d.date > last.date).length;
                const left = iv.trackDays - count;
                const status = left <= 0 ? 'overdue' : left <= 1 ? 'soon' : 'ok';
                parts.push({
                    status, used: count / iv.trackDays,
                    text: left > 0 ? `${left} track day${left === 1 ? '' : 's'} left` : left === 0 ? 'due before next event' : `${-left} track day${left === -1 ? '' : 's'} over`,
                    sub: `${count} of ${iv.trackDays} since`,
                });
            }
            if (!parts.length) continue;
            out.push({
                type: t, last, parts,
                status: worst(parts.map(p => p.status)),
                used: Math.max(...parts.map(p => p.used)),
            });
        }
        return out.sort((a, b) => STATUS_RANK[b.status] - STATUS_RANK[a.status] || b.used - a.used);
    }

    /** Has any interval with a track-day component that free users can't see? */
    const hasHiddenTrackIntervals = car =>
        !has('trackIntervals') && state.trackDays.some(d => d.carId === car.id);

    function sortedMeasurements(set) {
        return (set.measurements || []).slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.odo || 0) - (b.odo || 0)));
    }

    const cornerVals = m => ['fl', 'fr', 'rl', 'rr'].map(k => m[k]).filter(v => v != null && !isNaN(v));

    function tireInfo(set) {
        const ms = sortedMeasurements(set);
        const latest = ms[ms.length - 1] || null;
        const corners = latest
            ? { fl: latest.fl, fr: latest.fr, rl: latest.rl, rr: latest.rr }
            : { fl: set.startDepth, fr: set.startDepth, rl: set.startDepth, rr: set.startDepth };
        const vals = cornerVals(corners);
        const minDepth = vals.length ? Math.min(...vals) : set.startDepth;
        const car = carById(set.carId);

        const tds = state.trackDays.filter(d => d.tireSetId === set.id);
        const heatCycles = sum(tds.map(d => d.sessions));
        const trackDist = sum(tds.map(d => d.trackMiles));
        const distOnSet = Math.max(0, (set.active && car ? car.odometer : latest ? latest.odo : set.installOdo) - set.installOdo);

        const span = Math.max(0.1, set.startDepth - set.minDepth);
        const lifeLeft = clamp((minDepth - set.minDepth) / span, 0, 1);
        const soonMargin = depthIsMm() ? 1.6 : 2;
        let status = minDepth <= set.minDepth ? 'overdue' : minDepth <= set.minDepth + soonMargin || lifeLeft <= 0.2 ? 'soon' : 'ok';
        const ageYears = set.installDate ? daysBetween(set.installDate, todayStr()) / 365.25 : 0;
        const aged = ageYears >= 5;
        if (aged && status === 'ok') status = 'soon';

        let projection = null;
        if (set.active && latest && latest.odo > set.installOdo && set.startDepth > minDepth) {
            const ratePerDist = (set.startDepth - minDepth) / (latest.odo - set.installOdo);
            const remaining = Math.max(0, (minDepth - set.minDepth) / ratePerDist - (set.active && car ? Math.max(0, car.odometer - latest.odo) : 0));
            const r = car ? distPerDay(car) : null;
            projection = { ratePer1k: ratePerDist * 1000, remaining, eta: r ? remaining / r : null };
        }

        const cornerStatus = {};
        for (const k of ['fl', 'fr', 'rl', 'rr']) {
            const v = corners[k];
            cornerStatus[k] = v == null ? 'ok' : v <= set.minDepth ? 'overdue' : v <= set.minDepth + soonMargin ? 'soon' : 'ok';
        }

        const front = cornerVals({ fl: corners.fl, fr: corners.fr });
        const rear = cornerVals({ rl: corners.rl, rr: corners.rr });
        const imbalance = front.length && rear.length ? Math.abs(Math.min(...front) - Math.min(...rear)) : 0;

        return { ms, latest, corners, cornerStatus, minDepth, status, lifeLeft, heatCycles, trackDist, trackDays: tds.length, distOnSet, projection, aged, ageYears, imbalance };
    }

    function carTotals(carId, sinceDate) {
        const inRange = d => !sinceDate || d >= sinceDate;
        const services = state.services.filter(s => s.carId === carId && inRange(s.date));
        const tracks = state.trackDays.filter(t => t.carId === carId && inRange(t.date));
        const tires = state.tireSets.filter(t => t.carId === carId && inRange(t.installDate || ''));
        return {
            service: sum(services.map(s => s.cost)),
            track: sum(tracks.map(t => t.cost)),
            tireCost: sum(tires.map(t => t.cost)),
            services, tracks, tireSets: tires,
        };
    }

    /* ------------------------------------------------------------------ */
    /* Rendering                                                           */
    /* ------------------------------------------------------------------ */

    const VIEWS = {
        dashboard: viewDashboard,
        service: viewService,
        track: viewTrack,
        tires: viewTires,
        garage: viewGarage,
        analytics: viewAnalytics,
        plans: viewPlans,
        report: viewReport,
    };

    function render() {
        const car = activeCar();
        const sel = $('#carSelect');
        sel.innerHTML = state.cars.length
            ? state.cars.map(c => `<option value="${c.id}" ${car && c.id === car.id ? 'selected' : ''}>${esc(carLabel(c))}</option>`).join('') +
              `<option value="__add">+ Add another car${canAddCar() ? '' : ' (Paddock)'}</option>`
            : '<option value="">No cars yet</option>';
        sel.disabled = !state.cars.length;

        document.querySelectorAll('#nav button').forEach(b => {
            b.classList.toggle('active', b.dataset.view === ui.view || (ui.view === 'report' && b.dataset.view === 'analytics'));
            const lock = b.dataset.view === 'analytics' && !has('analytics');
            const existing = b.querySelector('.lock');
            if (lock && !existing) b.insertAdjacentHTML('beforeend', '<span class="lock">🔒</span>');
            if (!lock && existing) existing.remove();
        });

        const p = plan();
        const s = state.subscription;
        $('#planChip').innerHTML = p.id === 'free'
            ? `<strong>Street (free)</strong>Upgrade for track-aware intervals →`
            : `<strong>${esc(p.name)}</strong>${s.status === 'trialing' ? `Trial ends ${fmtTs(s.trialEnds)}` : s.status === 'canceled' ? `Ends ${fmtTs(s.periodEnd)}` : `Renews ${fmtTs(s.periodEnd)}`}`;

        $('#view').innerHTML = (VIEWS[ui.view] || viewDashboard)();
    }

    function go(view) {
        ui.view = view;
        render();
        window.scrollTo(0, 0);
    }

    function emptyGarage() {
        return `<div class="panel empty">
            <h2>Welcome to Redline Log</h2>
            <p>Add your car to start tracking fluids, track days and tire wear.<br>Reminders fire on whichever comes first: mileage or time.</p>
            <div class="row">
                <button class="btn primary" data-action="addCar">Add your car</button>
                <button class="btn" data-action="loadSample">Load a sample garage</button>
            </div>
        </div>`;
    }

    function pageHead(title, sub, actions = '') {
        return `<div class="page-head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="row">${actions}</div></div>`;
    }

    /* ---------- Dashboard ---------- */

    function viewDashboard() {
        const car = activeCar();
        if (!car) return emptyGarage();

        const reminders = computeReminders(car);
        const tracked = reminders.filter(r => r.status !== 'unknown');
        const untracked = reminders.filter(r => r.status === 'unknown');
        const tires = state.tireSets.filter(t => t.carId === car.id && t.active).map(t => ({ set: t, info: tireInfo(t) }));

        const statuses = tracked.map(r => r.status).concat(tires.map(t => t.info.status));
        const overdue = statuses.filter(s => s === 'overdue').length;
        const soon = statuses.filter(s => s === 'soon').length;
        const yearStart = `${new Date().getFullYear()}-01-01`;
        const totals = carTotals(car.id, yearStart);
        const rate = distPerDay(car);

        const reminderRows = tracked.map(r => `
            <div class="reminder">
                <span class="dot ${r.status}" title="${STATUS_LABEL[r.status]}"></span>
                <div>
                    <div class="name">${esc(r.type.name)}</div>
                    <div class="parts">${r.parts.map(p => `<span class="part ${p.status}"><b>${esc(p.text)}</b> <span>${esc(p.sub)}</span></span>`).join('')}</div>
                    <div class="bar ${r.status}"><i style="width:${clamp(r.used, 0, 1) * 100}%"></i></div>
                </div>
                <button class="btn small" data-action="addService" data-type="${r.type.id}">Log</button>
            </div>`).join('');

        const untrackedBlock = untracked.length ? `
            <details class="untracked" ${tracked.length ? '' : 'open'}>
                <summary>${untracked.length} item${untracked.length === 1 ? '' : 's'} with intervals but no record yet — log the last time each was done to start the clock</summary>
                <div class="chips">${untracked.map(r => `<button class="btn small" data-action="addService" data-type="${r.type.id}">+ ${esc(r.type.name)}</button>`).join('')}</div>
            </details>` : '';

        const trackHint = hasHiddenTrackIntervals(car)
            ? `<div class="hint">🏁 Track days wear fluids and pads far faster than street miles. <a data-action="upgrade" data-feature="trackIntervals">Paddock</a> adds “every N track days” reminders alongside mileage and time.</div>`
            : '';

        const tireRows = tires.length ? tires.map(({ set, info }) => `
            <div class="reminder">
                <span class="dot ${info.status}"></span>
                <div>
                    <div class="name">${esc(set.name)} <span class="badge">${esc(set.category)}</span></div>
                    <div class="parts">
                        <span class="part ${info.status}"><b>${fmtDepth(info.minDepth)}</b> <span>lowest corner · replace at ${fmtDepth(set.minDepth)}</span></span>
                        <span class="part"><span>${fmtDist(info.distOnSet)} · ${info.heatCycles} heat cycles</span></span>
                        ${info.aged ? `<span class="part soon"><b>${fmtNum(info.ageYears, 1)} yrs old</b></span>` : ''}
                    </div>
                    <div class="bar ${info.status}"><i style="width:${(1 - info.lifeLeft) * 100}%"></i></div>
                </div>
                <button class="btn small" data-action="measureTire" data-id="${set.id}">Measure</button>
            </div>`).join('')
            : `<p class="muted small">No active tire set. <a class="link" data-action="addTireSet">Add your current tires</a> to track tread wear.</p>`;

        const recent = state.services.filter(s => s.carId === car.id).map(s => ({ date: s.date, html: `${esc(typeById(s.type).name)}${s.product ? ` <span class="muted">· ${esc(s.product)}</span>` : ''}` }))
            .concat(state.trackDays.filter(t => t.carId === car.id).map(t => ({ date: t.date, html: `🏁 ${esc(t.track)}${t.bestLap ? ` <span class="muted mono">· ${esc(t.bestLap)}</span>` : ''}` })))
            .sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);

        return `
            <div class="hero">
                <div style="position:relative;z-index:1">
                    <h1>${esc(carLabel(car))}</h1>
                    <div class="sub">${esc(carSpec(car))}${rate ? ` · averaging ${fmtNum(rate * 30.44)} ${distU()}/month` : ''}</div>
                </div>
                <div class="odo">
                    <div class="odo-value">${fmtNum(car.odometer)}<small>${distU()}</small></div>
                    <button class="btn small" data-action="updateOdo">Update odometer</button>
                </div>
            </div>

            <div class="tiles">
                <div class="tile ${overdue ? 'over' : ''}"><div class="label">Overdue</div><div class="value">${overdue}</div></div>
                <div class="tile ${soon ? 'soon' : ''}"><div class="label">Due soon</div><div class="value">${soon}</div></div>
                <div class="tile"><div class="label">Track days ${new Date().getFullYear()}</div><div class="value">${totals.tracks.length}</div></div>
                <div class="tile"><div class="label">Spent ${new Date().getFullYear()}</div><div class="value">${fmtMoney(totals.service + totals.track + totals.tireCost)}</div></div>
            </div>

            <div class="grid two">
                <div class="panel">
                    <div class="panel-head"><h2>Service reminders</h2><button class="link small" data-action="goto" data-view="garage">Edit intervals</button></div>
                    ${reminderRows || (untracked.length ? '' : '<p class="muted small">No intervals set. Edit intervals in Garage.</p>')}
                    ${untrackedBlock}
                    ${trackHint}
                </div>
                <div class="grid" style="align-content:start">
                    <div class="panel">
                        <div class="panel-head"><h2>Tires</h2><button class="link small" data-action="goto" data-view="tires">All sets</button></div>
                        ${tireRows}
                    </div>
                    <div class="panel">
                        <div class="panel-head"><h2>Recent activity</h2></div>
                        ${recent.length ? `<ul class="activity">${recent.map(r => `<li><span class="when">${fmtDate(r.date)}</span><span>${r.html}</span></li>`).join('')}</ul>` : '<p class="muted small">Nothing logged yet.</p>'}
                    </div>
                </div>
            </div>`;
    }

    /* ---------- Service log ---------- */

    function viewService() {
        const car = activeCar();
        if (!car) return emptyGarage();
        const types = allTypes();
        const usedTypes = new Set(state.services.filter(s => s.carId === car.id).map(s => s.type));
        const rows = state.services
            .filter(s => s.carId === car.id && (ui.serviceFilter === 'all' || (ui.serviceFilter === 'fluids' ? typeById(s.type).fluid : s.type === ui.serviceFilter)))
            .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.odometer || 0) - (a.odometer || 0)));

        const filterOpts = `<option value="all">All services</option><option value="fluids" ${ui.serviceFilter === 'fluids' ? 'selected' : ''}>Fluids only</option>` +
            types.filter(t => usedTypes.has(t.id)).map(t => `<option value="${t.id}" ${ui.serviceFilter === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('');

        return pageHead('Service log', `${esc(carLabel(car))} · every fluid change, part and fix`,
            `${has('export') ? '' : '<span class="badge accent">CSV export: Paddock</span>'}<button class="btn" data-action="exportCsv">Export CSV</button><button class="btn primary" data-action="addService">+ Add service</button>`) + `
            <div class="filters"><select data-change="serviceFilter" aria-label="Filter services">${filterOpts}</select></div>
            <div class="panel">
                ${rows.length ? `<div class="table-wrap"><table class="table">
                    <thead><tr><th>Date</th><th class="num">Odometer</th><th>Service</th><th>Details</th><th class="num">Cost</th><th></th></tr></thead>
                    <tbody>${rows.map(s => `<tr>
                        <td>${fmtDate(s.date)}</td>
                        <td class="num mono">${fmtNum(s.odometer)}</td>
                        <td><b>${esc(typeById(s.type).name)}</b>${s.shop ? `<div class="muted small">${esc(s.shop)}</div>` : ''}</td>
                        <td>${esc(s.product || '')}${s.notes ? `<div class="muted small">${esc(s.notes)}</div>` : ''}</td>
                        <td class="num">${s.cost != null ? fmtMoney(s.cost) : '—'}</td>
                        <td class="actions"><button class="btn small ghost" data-action="editService" data-id="${s.id}">Edit</button></td>
                    </tr>`).join('')}</tbody>
                    <tfoot><tr><td colspan="4">${rows.length} record${rows.length === 1 ? '' : 's'}</td><td class="num">${fmtMoney(sum(rows.map(r => r.cost)))}</td><td></td></tr></tfoot>
                </table></div>` : `<div class="empty"><h2>No services logged</h2><p>Start with your last oil change and brake fluid flush.</p><div class="row"><button class="btn primary" data-action="addService">+ Add service</button></div></div>`}
            </div>`;
    }

    /* ---------- Track days ---------- */

    function viewTrack() {
        const car = activeCar();
        if (!car) return emptyGarage();
        const all = state.trackDays.filter(t => t.carId === car.id);
        const years = [...new Set(all.map(t => t.date.slice(0, 4)))].sort().reverse();
        const list = all.filter(t => ui.trackYear === 'all' || t.date.startsWith(ui.trackYear)).sort((a, b) => (a.date < b.date ? 1 : -1));

        const bests = {};
        for (const t of all) {
            const secs = parseLap(t.bestLap);
            if (secs == null) continue;
            const key = t.track.trim().toLowerCase();
            if (!bests[key] || secs < bests[key].secs) bests[key] = { secs, lap: t.bestLap, track: t.track, date: t.date, count: 0 };
        }
        for (const t of all) {
            const key = t.track.trim().toLowerCase();
            if (bests[key]) bests[key].count++;
        }

        const cards = list.map(t => {
            const d = parseDate(t.date);
            const tire = state.tireSets.find(s => s.id === t.tireSetId);
            const isPb = bests[t.track.trim().toLowerCase()] && bests[t.track.trim().toLowerCase()].lap === t.bestLap && parseLap(t.bestLap) != null;
            return `<div class="panel td-card">
                <div class="td-date"><div class="m">${d.toLocaleDateString(undefined, { month: 'short' })}</div><div class="d">${d.getDate()}</div><div class="y">${d.getFullYear()}</div></div>
                <div>
                    <h3>${esc(t.track)} ${t.organizer ? `<span class="muted small">· ${esc(t.organizer)}</span>` : ''} ${isPb ? '<span class="badge accent">PB</span>' : ''}</h3>
                    <div class="stats">
                        ${t.bestLap ? `<span>Best <b class="mono">${esc(t.bestLap)}</b></span>` : ''}
                        <span><b>${fmtNum(t.sessions)}</b> sessions</span>
                        ${t.trackMiles ? `<span><b>${fmtNum(t.trackMiles, 1)}</b> track ${distU()}</span>` : ''}
                        <span>${esc(t.conditions || 'Dry')}</span>
                        ${tire ? `<span>on ${esc(tire.name)}</span>` : ''}
                        ${t.cost ? `<span>${fmtMoney(t.cost)}</span>` : ''}
                    </div>
                    ${t.notes ? `<p class="small" style="margin-top:8px">${esc(t.notes)}</p>` : ''}
                </div>
                <div class="row"><button class="btn small ghost" data-action="editTrack" data-id="${t.id}">Edit</button></div>
            </div>`;
        }).join('');

        const bestRows = Object.values(bests).sort((a, b) => b.count - a.count);

        return pageHead('Track days', `${esc(carLabel(car))} · sessions, laps and what they cost the car`, `<button class="btn primary" data-action="addTrack">+ Add track day</button>`) + `
            <div class="tiles">
                <div class="tile"><div class="label">Track days</div><div class="value">${list.length}</div></div>
                <div class="tile"><div class="label">Sessions</div><div class="value">${fmtNum(sum(list.map(t => t.sessions)))}</div></div>
                <div class="tile"><div class="label">Track ${distU()}</div><div class="value">${fmtNum(sum(list.map(t => t.trackMiles)))}</div></div>
                <div class="tile"><div class="label">Entry fees</div><div class="value">${fmtMoney(sum(list.map(t => t.cost)))}</div></div>
            </div>
            <div class="grid two">
                <div>
                    ${years.length > 1 ? `<div class="filters"><select data-change="trackYear" aria-label="Season"><option value="all">All seasons</option>${years.map(y => `<option ${ui.trackYear === y ? 'selected' : ''}>${y}</option>`).join('')}</select></div>` : ''}
                    <div class="list">${cards || `<div class="panel empty"><h2>No track days yet</h2><p>Log events to track sessions, best laps and wear on fluids and tires.</p></div>`}</div>
                </div>
                <div class="panel" style="align-self:start">
                    <div class="panel-head"><h2>Personal bests</h2></div>
                    ${bestRows.length ? `<table class="table"><thead><tr><th>Track</th><th class="num">Best</th><th class="num">Visits</th></tr></thead><tbody>
                        ${bestRows.map(b => `<tr><td>${esc(b.track)}<div class="muted small">${fmtDate(b.date)}</div></td><td class="num mono">${esc(b.lap)}</td><td class="num">${b.count}</td></tr>`).join('')}
                    </tbody></table>` : '<p class="muted small">Add a best lap (e.g. 1:42.318) to see PBs per track.</p>'}
                </div>
            </div>`;
    }

    /* ---------- Tires ---------- */

    function tireChart(set, info) {
        const pts = [{ x: 0, y: set.startDepth }].concat(info.ms.map(m => ({ x: m.odo - set.installOdo, y: Math.min(...cornerVals(m)) }))).filter(p => !isNaN(p.y) && isFinite(p.y));
        const W = 340, H = 150, L = 34, R = 10, T = 10, B = 24;
        let maxX = Math.max(1, ...pts.map(p => p.x));
        const projEnd = info.projection ? info.distOnSet + info.projection.remaining : null;
        if (projEnd && projEnd < maxX * 4) maxX = Math.max(maxX, projEnd);
        const maxY = Math.max(set.startDepth, ...pts.map(p => p.y));
        const sx = x => L + (x / maxX) * (W - L - R);
        const sy = y => T + (1 - y / maxY) * (H - T - B);
        const ticksY = [0, maxY / 2, maxY].map(v => `<line class="grid-line" x1="${L}" x2="${W - R}" y1="${sy(v)}" y2="${sy(v)}"/><text x="${L - 6}" y="${sy(v) + 4}" text-anchor="end">${fmtNum(v, 1)}</text>`).join('');
        const ticksX = [0, maxX / 2, maxX].map(v => `<text x="${sx(v)}" y="${H - 8}" text-anchor="middle">${fmtNum(v)} ${distU()}</text>`).join('');
        const line = pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x)},${sy(p.y)}`).join(' ');
        const last = pts[pts.length - 1];
        const proj = projEnd && projEnd < maxX * 1.01 ? `<path class="proj" d="M${sx(last.x)},${sy(last.y)} L${sx(projEnd)},${sy(set.minDepth)}"/>` : '';
        return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Tread depth by distance on this set">
            ${ticksY}${ticksX}
            <line class="min-line" x1="${L}" x2="${W - R}" y1="${sy(set.minDepth)}" y2="${sy(set.minDepth)}"/>
            <path class="series" d="${line}"/>${proj}
            ${pts.map(p => `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="3.5"/>`).join('')}
        </svg>`;
    }

    function viewTires() {
        const car = activeCar();
        if (!car) return emptyGarage();
        const sets = state.tireSets.filter(t => t.carId === car.id).sort((a, b) => (b.active - a.active) || (a.installDate < b.installDate ? 1 : -1));

        const cards = sets.map(set => {
            const info = tireInfo(set);
            const corner = (k, label) => `<div class="corner ${info.cornerStatus[k]}"><div class="pos">${label}</div><div class="val">${fmtDepth(info.corners[k])}</div></div>`;
            const proj = info.projection
                ? `<div class="stats" style="margin-top:10px">
                        <span>Wear <b>${fmtDepth(info.projection.ratePer1k)}</b> per 1,000 ${distU()}</span>
                        <span>≈ <b>${fmtDist(info.projection.remaining)}</b> left${info.projection.eta ? ` (${relDays(info.projection.eta)})` : ''}</span>
                   </div>${tireChart(set, info)}`
                : `<p class="muted small" style="margin-top:10px">Add a measurement after some driving to project remaining life.</p>`;
            const projBlock = !set.active ? '' : has('tireProjection') ? proj
                : `<div class="locked"><div class="blur">${info.projection ? proj : `<div class="stats"><span>Wear <b>0.8/32″</b> per 1,000 ${distU()}</span><span>≈ <b>3,400 ${distU()}</b> left</span></div><svg class="chart" viewBox="0 0 560 120"><path class="series" d="M44,20 L200,50 L380,80"/></svg>`}</div>
                    <div class="unlock"><b>Wear rate & remaining life</b><button class="btn small primary" data-action="upgrade" data-feature="tireProjection">Unlock with Paddock</button></div></div>`;
            return `<div class="panel tire-card">
                <div class="panel-head">
                    <div><h2>${esc(set.name)}</h2><div class="muted small">${esc(set.category)}${set.size ? ` · ${esc(set.size)}` : ''} · installed ${fmtDate(set.installDate)} at ${fmtNum(set.installOdo)} ${distU()}</div></div>
                    <span class="badge ${set.active ? info.status : ''}">${set.active ? STATUS_LABEL[info.status] : 'Retired'}</span>
                </div>
                <div class="corners">
                    ${corner('fl', 'Front left')}<div class="car-outline" aria-hidden="true"></div>${corner('fr', 'Front right')}
                    ${corner('rl', 'Rear left')}${corner('rr', 'Rear right')}
                </div>
                <div class="life"><span class="muted">Life</span><div class="bar ${info.status}"><i style="width:${info.lifeLeft * 100}%"></i></div><b>${Math.round(info.lifeLeft * 100)}%</b></div>
                <div class="stats" style="margin-top:8px">
                    <span><b>${fmtDist(info.distOnSet)}</b> on set</span>
                    <span><b>${info.trackDays}</b> track days</span>
                    <span><b>${info.heatCycles}</b> heat cycles</span>
                    ${info.imbalance >= (depthIsMm() ? 1.6 : 2) ? `<span class="badge soon">Front/rear differ by ${fmtDepth(info.imbalance)}</span>` : ''}
                    ${info.aged ? `<span class="badge soon">${fmtNum(info.ageYears, 1)} years old</span>` : ''}
                </div>
                ${projBlock}
                <div class="row" style="margin-top:14px">
                    ${set.active ? `<button class="btn small primary" data-action="measureTire" data-id="${set.id}">+ Measurement</button>` : ''}
                    <button class="btn small" data-action="editTireSet" data-id="${set.id}">Edit</button>
                    <button class="btn small ghost" data-action="toggleTireActive" data-id="${set.id}">${set.active ? 'Retire set' : 'Mount again'}</button>
                </div>
            </div>`;
        }).join('');

        return pageHead('Tires', `${esc(carLabel(car))} · tread depth per corner, heat cycles and replacement timing`, `<button class="btn primary" data-action="addTireSet">+ Add tire set</button>`) +
            (cards ? `<div class="grid cards">${cards}</div>` : `<div class="panel empty"><h2>No tire sets</h2><p>Add your street and track sets. Assign a set to each track day to count heat cycles.</p><div class="row"><button class="btn primary" data-action="addTireSet">+ Add tire set</button></div></div>`);
    }

    /* ---------- Garage & settings ---------- */

    function viewGarage() {
        const car = activeCar();
        const carCards = state.cars.map(c => {
            const r = computeReminders(c).filter(x => x.status !== 'unknown');
            const o = r.filter(x => x.status === 'overdue').length;
            const s = r.filter(x => x.status === 'soon').length;
            return `<div class="panel car-card ${car && c.id === car.id ? 'active' : ''}">
                <div class="panel-head"><div><h2>${esc(carLabel(c))}</h2><div class="muted small">${esc(carSpec(c))}</div></div>
                ${o ? `<span class="badge overdue">${o} overdue</span>` : s ? `<span class="badge soon">${s} soon</span>` : '<span class="badge ok">All good</span>'}</div>
                <div class="stats"><span><b class="mono">${fmtNum(c.odometer)}</b> ${distU()}</span><span><b>${state.services.filter(x => x.carId === c.id).length}</b> services</span><span><b>${state.trackDays.filter(x => x.carId === c.id).length}</b> track days</span></div>
                <div class="row" style="margin-top:14px">
                    ${car && c.id === car.id ? '<span class="badge accent">Selected</span>' : `<button class="btn small" data-action="selectCar" data-id="${c.id}">Select</button>`}
                    <button class="btn small ghost" data-action="editCar" data-id="${c.id}">Edit</button>
                </div>
            </div>`;
        }).join('');

        const trackOK = has('trackIntervals');
        const customOK = has('customTypes');
        const intervalRows = car ? allTypes().map(t => {
            const iv = getInterval(car.id, t.id);
            const def = defaultInterval(t);
            const changed = k => (iv[k] || 0) !== (def[k] || 0) ? 'changed' : '';
            return `<tr data-type="${t.id}">
                <td>${esc(t.name)}${t.custom ? ' <span class="badge">custom</span>' : ''}</td>
                <td class="num"><input type="number" min="0" step="100" data-interval="miles" value="${iv.miles || ''}" placeholder="—" class="${changed('miles')}" aria-label="${esc(t.name)} ${distU()}"></td>
                <td class="num"><input type="number" min="0" step="1" data-interval="months" value="${iv.months || ''}" placeholder="—" class="${changed('months')}" aria-label="${esc(t.name)} months"></td>
                <td class="num"><input type="number" min="0" step="1" data-interval="trackDays" value="${iv.trackDays || ''}" placeholder="—" class="${changed('trackDays')}" ${trackOK ? '' : 'disabled'} aria-label="${esc(t.name)} track days"></td>
                <td class="actions">${t.custom ? `<button class="btn small ghost danger" data-action="deleteCustomType" data-id="${t.id}">Remove</button>` : ''}</td>
            </tr>`;
        }).join('') : '';

        const s = state.settings;
        return pageHead('Garage', 'Your cars, service intervals and app settings',
            `<button class="btn primary" data-action="addCar">+ Add car${canAddCar() ? '' : ' 🔒'}</button>`) + `
            ${state.cars.length ? `<div class="grid cards">${carCards}</div>` : emptyGarage()}

            ${car ? `<div class="panel" style="margin-top:18px">
                <div class="panel-head">
                    <div><h2>Service intervals · ${esc(carLabel(car))}</h2><p class="muted small">Reminders fire at whichever comes first. Leave blank to disable a trigger.</p></div>
                    <div class="row"><button class="btn small ghost" data-action="resetIntervals">Reset to defaults</button>
                    <button class="btn small" data-action="addCustomType">+ Custom item${customOK ? '' : ' 🔒'}</button></div>
                </div>
                <div class="table-wrap"><table class="table interval-table">
                    <thead><tr><th>Item</th><th class="num">Every ${distU()}</th><th class="num">Every months</th><th class="num">Every track days${trackOK ? '' : ' 🔒'}</th><th></th></tr></thead>
                    <tbody>${intervalRows}</tbody>
                </table></div>
                ${trackOK ? '' : `<div class="hint">Track-day intervals (e.g. brake fluid every 2 events, oil every 3) are part of <a data-action="upgrade" data-feature="trackIntervals">Paddock</a>.</div>`}
            </div>` : ''}

            <div class="panel" style="margin-top:18px">
                <div class="panel-head"><h2>Settings & data</h2></div>
                <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">
                    <label class="field"><span>Units</span>
                        <select data-change="unit"><option value="mi" ${s.unit === 'mi' ? 'selected' : ''}>Miles · tread in 32nds</option><option value="km" ${s.unit === 'km' ? 'selected' : ''}>Kilometres · tread in mm</option></select></label>
                    <label class="field"><span>Currency symbol</span><input data-change="currency" value="${esc(s.currency)}" maxlength="3"></label>
                    <div class="field"><span>Overdue alerts ${has('notifications') ? '' : '🔒'}</span>
                        <button class="btn" data-action="toggleNotifications">${s.notifications && has('notifications') ? 'Browser alerts on — turn off' : 'Enable browser alerts'}</button></div>
                </div>
                <div class="row" style="margin-top:16px">
                    <button class="btn" data-action="exportJson">Export backup (JSON)${has('export') ? '' : ' 🔒'}</button>
                    <button class="btn" data-action="importJson">Restore from backup</button>
                    ${state.cars.length ? '' : '<button class="btn" data-action="loadSample">Load sample garage</button>'}
                    <span class="spacer"></span>
                    <button class="btn ghost danger" data-action="resetAll">Erase all data</button>
                </div>
            </div>`;
    }

    /* ---------- Analytics (Pit Crew) ---------- */

    function analyticsBody(car) {
        const t = carTotals(car.id);
        const byCat = {};
        for (const s of t.services) {
            const name = typeById(s.type).name;
            byCat[name] = (byCat[name] || 0) + (Number(s.cost) || 0);
        }
        if (t.track) byCat['Track day entry fees'] = t.track;
        if (t.tireCost) byCat['Tires'] = t.tireCost;
        const cats = Object.entries(byCat).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
        const maxCat = Math.max(1, ...cats.map(c => c[1]));
        const total = t.service + t.track + t.tireCost;

        const odos = (car.odoLog || []).map(e => e.odo).concat(state.services.filter(s => s.carId === car.id).map(s => s.odometer)).filter(v => v != null);
        const distLogged = odos.length ? car.odometer - Math.min(...odos) : 0;
        const perDist = distLogged > 0 ? total / distLogged : null;
        const perTrack = t.tracks.length ? (t.track + sum(t.services.filter(s => ['brake_pads', 'rotors', 'brake_fluid'].includes(s.type)).map(s => s.cost)) + t.tireCost) / t.tracks.length : null;

        const months = [];
        const now = new Date();
        for (let i = 11; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const key = isoDate(d).slice(0, 7);
            const v = sum(t.services.filter(s => s.date.startsWith(key)).map(s => s.cost)) + sum(t.tracks.filter(x => x.date.startsWith(key)).map(x => x.cost)) + sum(t.tireSets.filter(x => (x.installDate || '').startsWith(key)).map(x => x.cost));
            months.push({ label: d.toLocaleDateString(undefined, { month: 'short' }), v });
        }
        const maxM = Math.max(1, ...months.map(m => m.v));

        return `
            <div class="tiles">
                <div class="tile"><div class="label">Total logged</div><div class="value">${fmtMoney(total)}</div></div>
                <div class="tile"><div class="label">Cost per ${distU()}</div><div class="value">${perDist != null ? fmtMoney(perDist) : '—'}</div></div>
                <div class="tile"><div class="label">Cost per track day</div><div class="value">${perTrack != null ? fmtMoney(perTrack) : '—'}</div></div>
                <div class="tile"><div class="label">Last 12 months</div><div class="value">${fmtMoney(sum(months.map(m => m.v)))}</div></div>
            </div>
            <div class="grid two">
                <div class="panel"><div class="panel-head"><h2>Where the money goes</h2></div>
                    ${cats.length ? cats.map(([k, v]) => `<div class="hbar"><span>${esc(k)}</span><div class="track"><i style="width:${(v / maxCat) * 100}%"></i></div><span class="amt">${fmtMoney(v)}</span></div>`).join('') : '<p class="muted small">Add costs to services, track days and tires to see a breakdown.</p>'}
                </div>
                <div class="panel"><div class="panel-head"><h2>Monthly spend</h2></div>
                    <div class="months">${months.map(m => `<div class="col" title="${esc(m.label)}: ${fmtMoney(m.v)}"><i style="height:${(m.v / maxM) * 100}%"></i><span>${esc(m.label)}</span></div>`).join('')}</div>
                    <p class="muted small" style="margin-top:10px">Cost per track day includes entry fees, brake work and tire purchases, spread across events.</p>
                </div>
            </div>`;
    }

    function viewAnalytics() {
        const car = activeCar();
        if (!car) return emptyGarage();
        const head = pageHead('Costs', `${esc(carLabel(car))} · what it really costs to run`,
            `<button class="btn" data-action="openReport">Service report${has('report') ? '' : ' 🔒'}</button>`);
        if (has('analytics')) return head + analyticsBody(car);
        return head + `<div class="locked"><div class="blur">${analyticsBody(car)}</div>
            <div class="unlock"><h2>Cost analytics is a Pit Crew feature</h2><p class="muted">Cost per ${distU()}, cost per track day, category breakdown and monthly spend.</p>
            <button class="btn primary" data-action="upgrade" data-feature="analytics">See Pit Crew</button></div></div>`;
    }

    /* ---------- Report (Pit Crew) ---------- */

    function viewReport() {
        const car = activeCar();
        if (!car) return emptyGarage();
        if (!has('report')) { ui.view = 'analytics'; return viewAnalytics(); }
        const services = state.services.filter(s => s.carId === car.id).sort((a, b) => (a.date < b.date ? -1 : 1));
        const tracks = state.trackDays.filter(t => t.carId === car.id);
        const fluids = SERVICE_TYPES.filter(t => t.fluid).map(t => ({ t, last: lastService(car.id, t.id) }));
        return `<div class="report">
            <div class="row no-print" style="margin-bottom:16px"><button class="btn ghost" data-action="goto" data-view="analytics">← Back</button><span class="spacer"></span><button class="btn primary" data-action="print">Print / save as PDF</button></div>
            <h1>${esc(carLabel(car))} — Service history</h1>
            <div class="muted">${esc(carSpec(car))}${car.vin ? ` · VIN ${esc(car.vin)}` : ''} · generated ${fmtDate(todayStr())}</div>
            <div class="meta">
                <div class="tile"><div class="label">Odometer</div><div class="value">${fmtDist(car.odometer)}</div></div>
                <div class="tile"><div class="label">Service records</div><div class="value">${services.length}</div></div>
                <div class="tile"><div class="label">Track days</div><div class="value">${tracks.length}</div></div>
                <div class="tile"><div class="label">Documented spend</div><div class="value">${fmtMoney(sum(services.map(s => s.cost)))}</div></div>
            </div>
            <div class="panel" style="margin-bottom:18px"><h2 style="margin-bottom:10px">Fluids — last changed</h2>
                <table class="table"><tbody>${fluids.map(f => `<tr><td>${esc(f.t.name)}</td><td>${f.last ? fmtDate(f.last.date) : '<span class="muted">No record</span>'}</td><td class="num">${f.last ? fmtDist(f.last.odometer) : ''}</td><td>${f.last ? esc(f.last.product || '') : ''}</td></tr>`).join('')}</tbody></table>
            </div>
            <div class="panel"><h2 style="margin-bottom:10px">Full log</h2>
                <table class="table"><thead><tr><th>Date</th><th class="num">Odometer</th><th>Service</th><th>Details</th><th>By</th></tr></thead>
                <tbody>${services.map(s => `<tr><td>${fmtDate(s.date)}</td><td class="num">${fmtNum(s.odometer)}</td><td>${esc(typeById(s.type).name)}</td><td>${esc(s.product || '')}${s.notes ? ` — ${esc(s.notes)}` : ''}</td><td>${esc(s.shop || '')}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">No records.</td></tr>'}</tbody></table>
            </div>
        </div>`;
    }

    /* ---------- Plans ---------- */

    function featureList(planId) {
        if (planId === 'free') return FREE_FEATURES.map(f => `<li>${esc(f)}</li>`).join('');
        const own = Object.values(FEATURES).filter(f => f.plan === planId).map(f => `<li>${esc(f.label)}</li>`).join('');
        const inherit = planId === 'pro' ? '<li class="inherit">Everything in Street</li>' : '<li class="inherit">Everything in Paddock</li>';
        return inherit + own;
    }

    function viewPlans() {
        const cur = plan();
        const s = state.subscription;
        const cycle = ui.billingCycle;
        const cards = Object.values(PLANS).map(p => {
            const price = cycle === 'yearly' ? p.yearly / 12 : p.monthly;
            const isCur = p.id === cur.id;
            let btn;
            if (isCur) btn = `<button class="btn" disabled>Current plan</button>`;
            else if (p.id === 'free') btn = `<button class="btn ghost" data-action="cancelSub">Downgrade to Street</button>`;
            else if (p.rank > cur.rank) btn = `<button class="btn primary" data-action="checkout" data-plan="${p.id}">${s.hadTrial || cur.id !== 'free' ? 'Upgrade' : 'Start 14-day free trial'}</button>`;
            else btn = `<button class="btn" data-action="checkout" data-plan="${p.id}">Switch to ${esc(p.name)}</button>`;
            return `<div class="panel plan ${p.id === 'pro' ? 'featured' : ''}">
                <div class="row"><h2>${esc(p.name)}</h2>${p.id === 'pro' ? '<span class="badge accent">Most popular</span>' : ''}${isCur ? '<span class="badge ok">Your plan</span>' : ''}</div>
                <p class="muted small">${esc(p.tagline)}</p>
                <div class="price">${p.monthly ? `${state.settings.currency}${fmtNum(price, 2)}<small> / month</small>` : 'Free'}</div>
                <div class="muted small" style="margin-top:-10px">${p.monthly ? (cycle === 'yearly' ? `Billed ${state.settings.currency}${p.yearly} yearly — save ${Math.round((1 - p.yearly / (p.monthly * 12)) * 100)}%` : 'Billed monthly') : 'Forever'}</div>
                <ul>${featureList(p.id)}</ul>
                ${btn}
            </div>`;
        }).join('');

        const statusText = {
            trialing: `Free trial — ends ${fmtTs(s.trialEnds)}, then ${state.settings.currency}${s.cycle === 'yearly' ? cur.yearly + '/year' : cur.monthly + '/month'}`,
            active: `Active — renews ${fmtTs(s.periodEnd)} (${s.cycle})`,
            canceled: `Canceled — access until ${fmtTs(s.periodEnd)}, then back to Street`,
        }[s.status];

        const manage = cur.id !== 'free' ? `<div class="panel sub-panel" style="margin-bottom:18px">
            <div><h2>${esc(cur.name)} subscription</h2><p class="muted small">${esc(statusText || '')}</p></div>
            <div class="row">
                ${s.status === 'canceled' ? '<button class="btn primary" data-action="resumeSub">Resume subscription</button>' : '<button class="btn ghost danger" data-action="cancelSub">Cancel subscription</button>'}
                ${s.status !== 'canceled' ? `<button class="btn" data-action="switchCycle">Switch to ${s.cycle === 'yearly' ? 'monthly' : 'yearly'} billing</button>` : ''}
            </div>
        </div>` : '';

        return pageHead('Plans', 'The free plan covers one car end to end. Upgrade when you start tracking more.',
            `<div class="cycle-toggle" role="group" aria-label="Billing period"><button class="${cycle === 'monthly' ? 'on' : ''}" data-action="setCycle" data-cycle="monthly">Monthly</button><button class="${cycle === 'yearly' ? 'on' : ''}" data-action="setCycle" data-cycle="yearly">Yearly · save 20%</button></div>`) +
            manage + `<div class="plans">${cards}</div>
            <div class="demo-note"><b>Demo billing.</b> Subscriptions in this build activate locally and no payment is taken or collected. Connect a payment provider in <code>startCheckout()</code> in <code>app.js</code> before charging customers.</div>`;
    }

    /* ------------------------------------------------------------------ */
    /* Modals & forms                                                      */
    /* ------------------------------------------------------------------ */

    function openModal({ title, body, submitLabel = 'Save', onSubmit, wide, extraFooter = '' }) {
        const root = $('#modalRoot');
        root.innerHTML = `<div class="modal-backdrop">
            <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
                <form>
                    <header><h2>${esc(title)}</h2><button type="button" class="icon-btn" data-close aria-label="Close">×</button></header>
                    <div class="modal-body">${body}</div>
                    ${onSubmit ? `<footer>${extraFooter}<span class="spacer"></span><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary" type="submit">${esc(submitLabel)}</button></footer>` : ''}
                </form>
            </div>
        </div>`;
        const form = $('form', root);
        form.addEventListener('submit', e => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(form));
            if (onSubmit(data, form) !== false) closeModal();
        });
        const first = form.querySelector('input:not([type=hidden]), select, textarea');
        if (first) setTimeout(() => first.focus(), 30);
    }

    function closeModal() {
        $('#modalRoot').innerHTML = '';
    }

    const field = (label, input, extra = '') => `<label class="field" ${extra}><span>${label}</span>${input}</label>`;
    const opt = (value, label, selected) => `<option value="${esc(value)}" ${selected ? 'selected' : ''}>${esc(label)}</option>`;

    function confirmModal(title, message, label, onYes) {
        openModal({ title, body: `<p>${message}</p>`, submitLabel: label, onSubmit: () => { onYes(); } });
    }

    /* ---------- Car ---------- */

    function carForm(car) {
        const c = car || {};
        openModal({
            title: car ? 'Edit car' : 'Add a car',
            body: `
                ${field('Nickname', `<input name="name" value="${esc(c.name || '')}" placeholder="e.g. Track Miata" maxlength="60">`)}
                <div class="fields-2">
                    ${field('Year', `<input name="year" type="number" min="1900" max="2100" value="${esc(c.year || '')}">`)}
                    ${field('Make', `<input name="make" value="${esc(c.make || '')}" required maxlength="40">`)}
                    ${field('Model', `<input name="model" value="${esc(c.model || '')}" required maxlength="40">`)}
                    ${field('Trim / spec', `<input name="trim" value="${esc(c.trim || '')}" placeholder="e.g. Club, 6MT" maxlength="40">`)}
                    ${field(`Current odometer (${distU()})`, `<input name="odometer" type="number" min="0" value="${esc(c.odometer != null ? c.odometer : '')}" required>`)}
                    ${field('VIN (optional, shown on report)', `<input name="vin" value="${esc(c.vin || '')}" maxlength="20">`)}
                </div>`,
            extraFooter: car ? `<button type="button" class="btn ghost danger" data-action="deleteCar" data-id="${car.id}">Delete car</button>` : '',
            onSubmit: d => {
                const odo = num(d.odometer);
                if (car) {
                    Object.assign(car, { name: d.name.trim(), year: num(d.year), make: d.make.trim(), model: d.model.trim(), trim: d.trim.trim(), vin: d.vin.trim() });
                    if (odo != null && odo !== car.odometer) { car.odometer = odo; recordOdo(car, odo); }
                } else {
                    const nc = { id: uid(), name: d.name.trim(), year: num(d.year), make: d.make.trim(), model: d.model.trim(), trim: d.trim.trim(), vin: d.vin.trim(), odometer: odo || 0, odoLog: [] };
                    recordOdo(nc, odo || 0);
                    state.cars.push(nc);
                    state.settings.activeCarId = nc.id;
                }
                save();
                render();
                toast(car ? 'Car updated' : 'Car added — now log your last services');
            },
        });
    }

    /* ---------- Service ---------- */

    function serviceForm(svc, presetType) {
        const car = activeCar();
        if (!car) return carForm();
        const s = svc || { date: todayStr(), odometer: car.odometer, type: presetType || 'engine_oil' };
        const typeOpts = allTypes().map(t => opt(t.id, t.name, t.id === s.type)).join('');
        openModal({
            title: svc ? 'Edit service' : 'Log a service',
            body: `
                ${field('Service', `<select name="type" required>${typeOpts}</select>`)}
                <div class="fields-2">
                    ${field('Date', `<input name="date" type="date" value="${esc(s.date)}" max="${shiftDays(1)}" required>`)}
                    ${field(`Odometer (${distU()})`, `<input name="odometer" type="number" min="0" value="${esc(s.odometer != null ? s.odometer : '')}" required>`)}
                </div>
                ${field('Product / spec', `<input name="product" value="${esc(s.product || '')}" placeholder="e.g. 5W-30 full synthetic, 4.8 qt · DOT 4 racing fluid" maxlength="120">`)}
                <div class="fields-2">
                    ${field('Done by', `<input name="shop" value="${esc(s.shop || '')}" placeholder="DIY or shop name" maxlength="60">`)}
                    ${field(`Cost (${esc(state.settings.currency)})`, `<input name="cost" type="number" min="0" step="0.01" value="${esc(s.cost != null ? s.cost : '')}">`)}
                </div>
                ${field('Notes', `<textarea name="notes" maxlength="1000" placeholder="Observations, torque specs, what you found">${esc(s.notes || '')}</textarea>`)}`,
            extraFooter: svc ? `<button type="button" class="btn ghost danger" data-action="deleteService" data-id="${svc.id}">Delete</button>` : '',
            onSubmit: d => {
                const rec = { type: d.type, date: d.date, odometer: num(d.odometer), product: d.product.trim(), shop: d.shop.trim(), cost: num(d.cost), notes: d.notes.trim() };
                if (svc) Object.assign(svc, rec);
                else state.services.push(Object.assign({ id: uid(), carId: car.id }, rec));
                recordOdo(car, rec.odometer, rec.date);
                save();
                render();
                toast(`${typeById(rec.type).name} saved`);
            },
        });
    }

    /* ---------- Track day ---------- */

    function trackForm(td) {
        const car = activeCar();
        if (!car) return carForm();
        const activeTire = state.tireSets.find(t => t.carId === car.id && t.active);
        const t = td || { date: todayStr(), sessions: 4, conditions: 'Dry', tireSetId: activeTire ? activeTire.id : '' };
        const knownTracks = [...new Set(state.trackDays.map(x => x.track))];
        const tireOpts = '<option value="">—</option>' + state.tireSets.filter(s => s.carId === car.id).map(s => opt(s.id, s.name + (s.active ? '' : ' (retired)'), s.id === t.tireSetId)).join('');
        openModal({
            title: td ? 'Edit track day' : 'Log a track day',
            body: `
                <div class="fields-2">
                    ${field('Track', `<input name="track" list="trackList" value="${esc(t.track || '')}" required maxlength="80" placeholder="Circuit name"><datalist id="trackList">${knownTracks.map(k => `<option value="${esc(k)}">`).join('')}</datalist>`)}
                    ${field('Date', `<input name="date" type="date" value="${esc(t.date)}" required>`)}
                    ${field('Organizer / group', `<input name="organizer" value="${esc(t.organizer || '')}" maxlength="60" placeholder="e.g. HPDE Intermediate">`)}
                    ${field('Conditions', `<select name="conditions">${CONDITIONS.map(c => opt(c, c, c === t.conditions)).join('')}</select>`)}
                    ${field('Sessions', `<input name="sessions" type="number" min="0" max="30" value="${esc(t.sessions != null ? t.sessions : '')}" required>`)}
                    ${field(`Track ${distU()} (approx.)`, `<input name="trackMiles" type="number" min="0" step="0.1" value="${esc(t.trackMiles != null ? t.trackMiles : '')}">`)}
                    ${field('Best lap', `<input name="bestLap" value="${esc(t.bestLap || '')}" placeholder="1:42.318" pattern="^(\\d+:)?\\d{1,2}(\\.\\d+)?$" title="m:ss.sss">`)}
                    ${field('Tires used', `<select name="tireSetId">${tireOpts}</select>`)}
                    ${field(`Entry fee (${esc(state.settings.currency)})`, `<input name="cost" type="number" min="0" step="0.01" value="${esc(t.cost != null ? t.cost : '')}">`)}
                </div>
                ${field('Notes', `<textarea name="notes" maxlength="1000" placeholder="Pressures, setup changes, what to work on">${esc(t.notes || '')}</textarea>`)}`,
            extraFooter: td ? `<button type="button" class="btn ghost danger" data-action="deleteTrack" data-id="${td.id}">Delete</button>` : '',
            onSubmit: d => {
                const rec = { track: d.track.trim(), date: d.date, organizer: d.organizer.trim(), conditions: d.conditions, sessions: num(d.sessions) || 0, trackMiles: num(d.trackMiles), bestLap: d.bestLap.trim(), tireSetId: d.tireSetId || null, cost: num(d.cost), notes: d.notes.trim() };
                if (td) Object.assign(td, rec);
                else state.trackDays.push(Object.assign({ id: uid(), carId: car.id }, rec));
                save();
                render();
                toast('Track day saved');
                if (!td && !has('trackIntervals') && state.trackDays.filter(x => x.carId === car.id).length === 1) {
                    setTimeout(() => toast('Tip: Paddock adds brake-fluid & oil reminders by track day count'), 2800);
                }
            },
        });
    }

    /* ---------- Tires ---------- */

    function tireSetForm(set) {
        const car = activeCar();
        if (!car) return carForm();
        const s = set || { installDate: todayStr(), installOdo: car.odometer, startDepth: depthIsMm() ? 8 : 10, minDepth: depthIsMm() ? 2.4 : 3, category: '200TW', active: true };
        openModal({
            title: set ? 'Edit tire set' : 'Add a tire set',
            body: `
                ${field('Tire', `<input name="name" value="${esc(s.name || '')}" required maxlength="60" placeholder="Brand & model">`)}
                <div class="fields-2">
                    ${field('Category', `<select name="category">${TIRE_CATEGORIES.map(c => opt(c, c, c === s.category)).join('')}</select>`)}
                    ${field('Size', `<input name="size" value="${esc(s.size || '')}" maxlength="40" placeholder="e.g. 225/45R17">`)}
                    ${field('Installed on', `<input name="installDate" type="date" value="${esc(s.installDate)}" required>`)}
                    ${field(`Odometer at install (${distU()})`, `<input name="installOdo" type="number" min="0" value="${esc(s.installOdo)}" required>`)}
                    ${field(`New tread depth (${depthU()})`, `<input name="startDepth" type="number" min="0" step="0.1" value="${esc(s.startDepth)}" required>`)}
                    ${field(`Replace at (${depthU()})`, `<input name="minDepth" type="number" min="0" step="0.1" value="${esc(s.minDepth)}" required>`)}
                    ${field(`Cost for the set (${esc(state.settings.currency)})`, `<input name="cost" type="number" min="0" step="0.01" value="${esc(s.cost != null ? s.cost : '')}">`)}
                </div>
                ${set ? '' : `<label class="check"><input type="checkbox" name="active" checked> Currently mounted (retires other mounted sets)</label>`}`,
            extraFooter: set ? `<button type="button" class="btn ghost danger" data-action="deleteTireSet" data-id="${set.id}">Delete</button>` : '',
            onSubmit: d => {
                const rec = { name: d.name.trim(), category: d.category, size: d.size.trim(), installDate: d.installDate, installOdo: num(d.installOdo) || 0, startDepth: num(d.startDepth), minDepth: num(d.minDepth), cost: num(d.cost) };
                if (rec.minDepth >= rec.startDepth) { toast('Replace-at depth must be below new tread depth'); return false; }
                if (set) Object.assign(set, rec);
                else {
                    const active = !!d.active;
                    if (active) state.tireSets.forEach(t => { if (t.carId === car.id) t.active = false; });
                    state.tireSets.push(Object.assign({ id: uid(), carId: car.id, active, measurements: [] }, rec));
                }
                save();
                render();
                toast('Tire set saved');
            },
        });
    }

    function measureForm(set) {
        const car = carById(set.carId);
        const last = sortedMeasurements(set).pop();
        const prev = k => (last ? last[k] : set.startDepth);
        openModal({
            title: `Tread depth · ${set.name}`,
            body: `
                <div class="fields-2">
                    ${field('Date', `<input name="date" type="date" value="${todayStr()}" required>`)}
                    ${field(`Odometer (${distU()})`, `<input name="odo" type="number" min="${set.installOdo}" value="${car ? car.odometer : ''}" required>`)}
                </div>
                <p class="muted small">Measure the lowest point across each tire (${depthU()}). Previous values are pre-filled.</p>
                <div class="fields-4">
                    ${['fl', 'fr', 'rl', 'rr'].map(k => field(k.toUpperCase(), `<input name="${k}" type="number" min="0" step="0.1" value="${esc(prev(k))}" required>`)).join('')}
                </div>`,
            onSubmit: d => {
                const m = { id: uid(), date: d.date, odo: num(d.odo), fl: num(d.fl), fr: num(d.fr), rl: num(d.rl), rr: num(d.rr) };
                set.measurements = set.measurements || [];
                set.measurements.push(m);
                if (car) recordOdo(car, m.odo, m.date);
                save();
                render();
                const info = tireInfo(set);
                toast(info.status === 'overdue' ? 'At or below replacement depth — time for new tires' : 'Measurement saved');
            },
        });
    }

    function odoForm() {
        const car = activeCar();
        openModal({
            title: 'Update odometer',
            body: field(`Current reading (${distU()})`, `<input name="odo" type="number" min="0" value="${car.odometer}" required>`) +
                `<p class="muted small">Regular updates make mileage reminders and “≈ when due” estimates accurate.</p>`,
            onSubmit: d => {
                const v = num(d.odo);
                if (v < car.odometer) {
                    car.odometer = v;
                }
                recordOdo(car, v);
                save();
                render();
                toast('Odometer updated');
            },
        });
    }

    function customTypeForm() {
        openModal({
            title: 'Custom service item',
            body: `${field('Name', `<input name="name" required maxlength="50" placeholder="e.g. Clutch fluid, Supercharger oil, Harness check">`)}
                <div class="fields-2">
                    ${field(`Every ${distU()}`, `<input name="miles" type="number" min="0">`)}
                    ${field('Every months', `<input name="months" type="number" min="0">`)}
                    ${field('Every track days', `<input name="trackDays" type="number" min="0">`)}
                </div>
                <label class="check"><input type="checkbox" name="fluid"> This is a fluid</label>`,
            onSubmit: d => {
                state.customTypes.push({ id: 'c_' + uid(), custom: true, name: d.name.trim(), fluid: !!d.fluid, miles: num(d.miles) || 0, months: num(d.months) || 0, trackDays: num(d.trackDays) || 0 });
                save();
                render();
                toast('Custom item added');
            },
        });
    }

    function quickLog() {
        if (!activeCar()) return carForm();
        openModal({
            title: 'What are you logging?',
            body: `<div class="choice-grid">
                <button type="button" class="choice" data-action="addService"><strong>Service</strong><span>Fluid change, pads, parts</span></button>
                <button type="button" class="choice" data-action="addTrack"><strong>Track day</strong><span>Sessions & best lap</span></button>
                <button type="button" class="choice" data-action="measureActiveTire"><strong>Tread depth</strong><span>Measure mounted tires</span></button>
                <button type="button" class="choice" data-action="updateOdo"><strong>Odometer</strong><span>Update mileage</span></button>
            </div>`,
        });
    }

    function openUpgrade(feature) {
        const f = FEATURES[feature];
        const p = PLANS[f.plan];
        const others = Object.values(FEATURES).filter(x => PLANS[x.plan].rank <= p.rank && x !== f).map(x => `<li>${esc(x.label)}</li>`).join('');
        openModal({
            title: `Unlock with ${p.name}`,
            body: `<p><b>${esc(f.label)}</b> is included in <b>${esc(p.name)}</b> — from ${state.settings.currency}${fmtNum(p.yearly / 12, 2)}/month billed yearly.</p>
                <div><p class="muted small" style="margin-bottom:6px">Also included:</p><ul style="padding-left:18px" class="small">${others}</ul></div>`,
            submitLabel: state.subscription.hadTrial ? 'See plans' : 'Start 14-day free trial',
            onSubmit: () => {
                if (state.subscription.hadTrial) { setTimeout(() => go('plans')); return; }
                setTimeout(() => checkoutForm(p.id));
            },
        });
    }

    function checkoutForm(planId) {
        const p = PLANS[planId];
        const s = state.subscription;
        let cycle = ui.billingCycle;
        const isNew = s.plan === 'free';
        const trial = isNew && !s.hadTrial;
        const priceLine = c => c === 'yearly' ? `${state.settings.currency}${p.yearly} / year` : `${state.settings.currency}${p.monthly} / month`;
        openModal({
            title: isNew ? `Subscribe to ${p.name}` : `Switch to ${p.name}`,
            body: `
                ${field('Billing', `<select name="cycle">${opt('yearly', `Yearly — ${priceLine('yearly')}`, cycle === 'yearly')}${opt('monthly', `Monthly — ${priceLine('monthly')}`, cycle === 'monthly')}</select>`)}
                <div class="checkout-sum">
                    <div class="row"><span>Plan</span><b>${esc(p.name)}</b></div>
                    <div class="row"><span>Due today</span><b>${trial ? `${state.settings.currency}0.00` : isNew ? 'First period' : 'Prorated difference'}</b></div>
                    ${trial ? `<div class="row"><span>Trial ends</span><b>${fmtTs(Date.now() + 14 * DAY)}</b></div>` : ''}
                    <div class="muted small">Cancel any time from Plans. Your data stays if you downgrade; locked features simply hide.</div>
                </div>
                <div class="demo-note" style="margin-top:0"><b>Demo mode:</b> no payment is taken or collected. In production this button hands off to your payment provider's hosted checkout.</div>`,
            submitLabel: trial ? 'Start free trial' : 'Confirm',
            onSubmit: d => {
                cycle = d.cycle;
                ui.billingCycle = cycle;
                const startedTrial = changePlan(planId, cycle);
                render();
                toast(startedTrial ? `${p.name} trial started — enjoy!` : `You're on ${p.name}`);
            },
        });
    }

    /* ------------------------------------------------------------------ */
    /* Sample data                                                         */
    /* ------------------------------------------------------------------ */

    function loadSample() {
        const id = uid();
        const odo = 48210;
        const car = { id, name: 'Weekend Roadster', year: 2017, make: 'Mazda', model: 'MX-5', trim: 'Club 6MT', vin: '', odometer: odo, odoLog: [
            { date: shiftDays(-400), odo: 41200 }, { date: shiftDays(-200), odo: 44800 }, { date: shiftDays(-3), odo },
        ] };
        const svc = (days, odometer, type, product, cost, shop = 'DIY', notes = '') => ({ id: uid(), carId: id, date: shiftDays(-days), odometer, type, product, cost, shop, notes });
        const services = [
            svc(120, 45900, 'engine_oil', '5W-30 full synthetic, 4.5 qt + OEM filter', 68),
            svc(330, 43400, 'brake_fluid', 'DOT 4 high-temp racing fluid, 1 L', 42, 'DIY', 'Pedal firm, fluid was dark'),
            svc(330, 43400, 'brake_pads', 'Track compound pads, front', 289),
            svc(700, 38900, 'trans_fluid', '75W-90 GL-4', 55),
            svc(700, 38900, 'diff_fluid', '75W-90 GL-5 LSD', 48),
            svc(220, 44500, 'alignment', 'Track-leaning alignment, -2.0° front camber', 160, 'Local alignment shop'),
            svc(900, 36100, 'spark_plugs', 'OEM iridium', 64),
            svc(420, 42100, 'air_filter', 'OEM paper element', 28),
            svc(1400, 30200, 'coolant', 'OEM long-life coolant', 85, 'Dealer'),
        ];
        const street = { id: uid(), carId: id, name: 'Touring all-season', category: 'Street', size: '205/45R17', installDate: shiftDays(-900), installOdo: 33000, startDepth: 10, minDepth: 3, cost: 520, active: false, measurements: [{ id: uid(), date: shiftDays(-420), odo: 41900, fl: 5, fr: 5, rl: 6, rr: 6 }] };
        const track = { id: uid(), carId: id, name: '200TW track tire', category: '200TW', size: '225/45R17', installDate: shiftDays(-410), installOdo: 42000, startDepth: 9, minDepth: 3, cost: 780, active: true, measurements: [
            { id: uid(), date: shiftDays(-260), odo: 43900, fl: 7.5, fr: 7, rl: 8, rr: 8 },
            { id: uid(), date: shiftDays(-90), odo: 46200, fl: 6, fr: 5.5, rl: 7, rr: 7 },
            { id: uid(), date: shiftDays(-10), odo: 47900, fl: 5, fr: 4.5, rl: 6.5, rr: 6.5 },
        ] };
        const td = (days, trackName, sessions, miles, lap, cost, conditions = 'Dry', notes = '') => ({ id: uid(), carId: id, date: shiftDays(-days), track: trackName, organizer: 'HPDE Group 3', sessions, trackMiles: miles, bestLap: lap, tireSetId: track.id, cost, conditions, notes });
        const trackDays = [
            td(300, 'Lakeside Raceway', 5, 62, '1:46.902', 295, 'Dry', 'First day on new pads. Bedded in session 1.'),
            td(240, 'Ridge Motorsport Park', 4, 58, '2:08.414', 340),
            td(150, 'Lakeside Raceway', 5, 64, '1:44.118', 295, 'Dry', '30/32 psi hot. Rotated focus to turn 4 trail braking.'),
            td(75, 'Canyon Circuit', 4, 50, '1:58.770', 310, 'Damp'),
            td(30, 'Lakeside Raceway', 5, 63, '1:43.507', 295, 'Dry', 'New PB. Brake pedal a little long by session 5.'),
        ];
        state.cars.push(car);
        state.services.push(...services);
        state.tireSets.push(street, track);
        state.trackDays.push(...trackDays);
        state.settings.activeCarId = id;
        save();
        go('dashboard');
        toast('Sample garage loaded');
    }

    /* ------------------------------------------------------------------ */
    /* Units                                                               */
    /* ------------------------------------------------------------------ */

    function convertUnits(to) {
        const from = state.settings.unit;
        if (from === to) return;
        const k = to === 'km' ? KM_PER_MI : 1 / KM_PER_MI;
        const dk = to === 'km' ? MM_PER_32ND : 1 / MM_PER_32ND;
        const d = v => (v == null ? v : Math.round(v * k));
        const d1 = v => (v == null ? v : Math.round(v * k * 10) / 10);
        const dp = v => (v == null ? v : Math.round(v * dk * 10) / 10);
        for (const c of state.cars) {
            c.odometer = d(c.odometer);
            (c.odoLog || []).forEach(e => { e.odo = d(e.odo); });
        }
        state.services.forEach(s => { s.odometer = d(s.odometer); });
        state.trackDays.forEach(t => { t.trackMiles = d1(t.trackMiles); });
        state.tireSets.forEach(t => {
            t.installOdo = d(t.installOdo);
            t.startDepth = dp(t.startDepth);
            t.minDepth = dp(t.minDepth);
            (t.measurements || []).forEach(m => {
                m.odo = d(m.odo);
                ['fl', 'fr', 'rl', 'rr'].forEach(c => { m[c] = dp(m[c]); });
            });
        });
        for (const carId of Object.keys(state.intervals)) {
            for (const iv of Object.values(state.intervals[carId])) iv.miles = iv.miles ? roundTo(iv.miles * k, 100) : iv.miles;
        }
        state.customTypes.forEach(t => { t.miles = t.miles ? roundTo(t.miles * k, 100) : t.miles; });
        state.settings.unit = to;
    }

    /* ------------------------------------------------------------------ */
    /* Export / import / notifications                                     */
    /* ------------------------------------------------------------------ */

    function csvCell(v) {
        const s = String(v == null ? '' : v);
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }

    function exportCsv() {
        if (!requireFeature('export')) return;
        const car = activeCar();
        const rows = [['Date', `Odometer (${distU()})`, 'Service', 'Product', 'Done by', 'Cost', 'Notes']]
            .concat(state.services.filter(s => s.carId === car.id).sort((a, b) => (a.date < b.date ? -1 : 1))
                .map(s => [s.date, s.odometer, typeById(s.type).name, s.product, s.shop, s.cost, s.notes]));
        download(`${carLabel(car).replace(/\W+/g, '-').toLowerCase()}-service-log.csv`, rows.map(r => r.map(csvCell).join(',')).join('\n'), 'text/csv');
    }

    function exportJson() {
        if (!requireFeature('export')) return;
        const { subscription, ...data } = state;
        download(`redline-log-backup-${todayStr()}.json`, JSON.stringify(data, null, 2), 'application/json');
    }

    function importJson() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json,.json';
        input.onchange = () => {
            const file = input.files[0];
            if (!file) return;
            file.text().then(text => {
                const data = JSON.parse(text);
                if (!Array.isArray(data.cars) || !Array.isArray(data.services)) throw new Error('Not a Redline Log backup');
                confirmModal('Restore backup?', `This replaces your current garage with <b>${data.cars.length}</b> car(s) and <b>${data.services.length}</b> service records from the file. Your subscription is kept.`, 'Replace my data', () => {
                    const sub = state.subscription;
                    state = normalize(data);
                    state.subscription = sub;
                    save();
                    go('dashboard');
                    toast('Backup restored');
                });
            }).catch(err => toast('Could not read backup: ' + err.message));
        };
        input.click();
    }

    function checkAlerts() {
        if (!state.settings.notifications || !has('notifications') || !('Notification' in window) || Notification.permission !== 'granted') return;
        if (sessionStorage.getItem('redline-alerted')) return;
        const lines = [];
        for (const car of state.cars) {
            const over = computeReminders(car).filter(r => r.status === 'overdue');
            const tires = state.tireSets.filter(t => t.carId === car.id && t.active && tireInfo(t).status === 'overdue');
            if (over.length || tires.length) lines.push(`${carLabel(car)}: ${over.map(r => r.type.name).concat(tires.map(t => t.name + ' tires')).join(', ')}`);
        }
        if (lines.length) {
            try {
                new Notification('Redline Log — service overdue', { body: lines.join('\n') });
            } catch (e) { /* some browsers need a service worker for notifications */ }
            sessionStorage.setItem('redline-alerted', '1');
        }
    }

    /* ------------------------------------------------------------------ */
    /* Events                                                              */
    /* ------------------------------------------------------------------ */

    const actions = {
        goto: ds => go(ds.view),
        quickLog,
        addCar: () => (canAddCar() ? carForm() : openUpgrade('unlimitedCars')),
        editCar: ds => carForm(carById(ds.id)),
        selectCar: ds => { state.settings.activeCarId = ds.id; save(); render(); },
        deleteCar: ds => {
            const car = carById(ds.id);
            confirmModal('Delete car?', `Delete <b>${esc(carLabel(car))}</b> and all of its services, track days and tires? This can't be undone.`, 'Delete', () => {
                state.cars = state.cars.filter(c => c.id !== ds.id);
                state.services = state.services.filter(s => s.carId !== ds.id);
                state.trackDays = state.trackDays.filter(s => s.carId !== ds.id);
                state.tireSets = state.tireSets.filter(s => s.carId !== ds.id);
                delete state.intervals[ds.id];
                if (state.settings.activeCarId === ds.id) state.settings.activeCarId = null;
                save();
                render();
                toast('Car deleted');
            });
        },
        addService: ds => serviceForm(null, ds.type),
        editService: ds => serviceForm(state.services.find(s => s.id === ds.id)),
        deleteService: ds => confirmModal('Delete service record?', 'This removes it from your log and recalculates reminders.', 'Delete', () => {
            state.services = state.services.filter(s => s.id !== ds.id);
            save(); render(); toast('Service deleted');
        }),
        addTrack: () => trackForm(),
        editTrack: ds => trackForm(state.trackDays.find(t => t.id === ds.id)),
        deleteTrack: ds => confirmModal('Delete track day?', 'This also removes its heat cycles from the tire set.', 'Delete', () => {
            state.trackDays = state.trackDays.filter(t => t.id !== ds.id);
            save(); render(); toast('Track day deleted');
        }),
        addTireSet: () => tireSetForm(),
        editTireSet: ds => tireSetForm(state.tireSets.find(t => t.id === ds.id)),
        deleteTireSet: ds => confirmModal('Delete tire set?', 'Measurements for this set will be removed. Track days keep their other data.', 'Delete', () => {
            state.tireSets = state.tireSets.filter(t => t.id !== ds.id);
            state.trackDays.forEach(t => { if (t.tireSetId === ds.id) t.tireSetId = null; });
            save(); render(); toast('Tire set deleted');
        }),
        toggleTireActive: ds => {
            const set = state.tireSets.find(t => t.id === ds.id);
            if (!set.active) state.tireSets.forEach(t => { if (t.carId === set.carId) t.active = false; });
            set.active = !set.active;
            save(); render();
        },
        measureTire: ds => measureForm(state.tireSets.find(t => t.id === ds.id)),
        measureActiveTire: () => {
            const set = state.tireSets.find(t => t.carId === activeCar().id && t.active);
            set ? measureForm(set) : tireSetForm();
        },
        updateOdo: () => odoForm(),
        resetIntervals: () => {
            const car = activeCar();
            delete state.intervals[car.id];
            save(); render(); toast('Intervals reset to defaults');
        },
        addCustomType: () => requireFeature('customTypes') && customTypeForm(),
        deleteCustomType: ds => {
            const used = state.services.some(s => s.type === ds.id);
            confirmModal('Remove custom item?', used ? 'Existing log entries keep their records but will show as “Removed item”.' : 'It has no log entries.', 'Remove', () => {
                state.customTypes = state.customTypes.filter(t => t.id !== ds.id);
                save(); render();
            });
        },
        loadSample,
        resetAll: () => confirmModal('Erase all data?', 'Every car, service, track day and tire set on this device will be deleted. Export a backup first if you want to keep it.', 'Erase everything', () => {
            const sub = state.subscription;
            state = defaultState();
            state.subscription = sub;
            save(); go('dashboard'); toast('All data erased');
        }),
        exportCsv,
        exportJson,
        importJson,
        toggleNotifications: () => {
            if (!requireFeature('notifications')) return;
            if (state.settings.notifications) {
                state.settings.notifications = false;
                save(); render(); return;
            }
            if (!('Notification' in window)) return toast('This browser does not support notifications');
            Notification.requestPermission().then(p => {
                state.settings.notifications = p === 'granted';
                save(); render();
                toast(p === 'granted' ? 'Alerts on — you will be notified when something is overdue' : 'Notifications were blocked in the browser');
                sessionStorage.removeItem('redline-alerted');
                checkAlerts();
            });
        },
        openReport: () => (requireFeature('report') ? go('report') : null),
        print: () => window.print(),
        upgrade: ds => openUpgrade(ds.feature),
        setCycle: ds => { ui.billingCycle = ds.cycle; render(); },
        checkout: ds => checkoutForm(ds.plan),
        cancelSub: () => {
            const s = state.subscription;
            if (s.plan === 'free') return;
            const end = s.status === 'trialing' ? s.trialEnds : s.periodEnd;
            confirmModal('Cancel subscription?', `You keep ${esc(plan().name)} features until <b>${fmtTs(end)}</b>, then move to the free Street plan. Your data is never deleted.`, 'Cancel subscription', () => {
                s.status = 'canceled';
                s.periodEnd = end;
                save(); render(); toast('Subscription canceled');
            });
        },
        resumeSub: () => {
            const s = state.subscription;
            s.status = s.trialEnds && Date.now() < s.trialEnds ? 'trialing' : 'active';
            save(); render(); toast('Subscription resumed');
        },
        switchCycle: () => {
            const s = state.subscription;
            s.cycle = s.cycle === 'yearly' ? 'monthly' : 'yearly';
            save(); render(); toast(`Billing switches to ${s.cycle} at the next renewal`);
        },
    };

    document.addEventListener('click', e => {
        if (e.target.closest('[data-close]') || e.target.classList.contains('modal-backdrop')) {
            closeModal();
            return;
        }
        const navBtn = e.target.closest('#nav button');
        if (navBtn) return go(navBtn.dataset.view);
        const el = e.target.closest('[data-action]');
        if (!el || el.disabled) return;
        const fn = actions[el.dataset.action];
        if (!fn) return;
        e.preventDefault();
        // Actions launched from inside a modal replace it.
        if (el.closest('#modalRoot')) closeModal();
        fn(el.dataset, el);
    });

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && $('#modalRoot').innerHTML) closeModal();
    });

    document.addEventListener('change', e => {
        const el = e.target;
        if (el.id === 'carSelect') {
            if (el.value === '__add') {
                render();
                return actions.addCar();
            }
            state.settings.activeCarId = el.value;
            save();
            render();
            return;
        }
        const key = el.dataset.change;
        if (key === 'serviceFilter') { ui.serviceFilter = el.value; render(); }
        else if (key === 'trackYear') { ui.trackYear = el.value; render(); }
        else if (key === 'unit') { convertUnits(el.value); save(); render(); toast(`Switched to ${el.value === 'km' ? 'kilometres & mm' : 'miles & 32nds'} — values converted`); }
        else if (key === 'currency') { state.settings.currency = el.value.trim() || '$'; save(); render(); }
        else if (el.dataset.interval) {
            const car = activeCar();
            const typeId = el.closest('tr').dataset.type;
            const iv = Object.assign({}, getInterval(car.id, typeId));
            iv[el.dataset.interval] = num(el.value) || 0;
            state.intervals[car.id] = state.intervals[car.id] || {};
            state.intervals[car.id][typeId] = iv;
            save();
            el.classList.add('changed');
            toast(`${typeById(typeId).name} interval updated`);
        }
    });

    /* ------------------------------------------------------------------ */
    /* Boot                                                                */
    /* ------------------------------------------------------------------ */

    const hash = location.hash.slice(1);
    if (VIEWS[hash]) ui.view = hash;
    window.addEventListener('hashchange', () => {
        const h = location.hash.slice(1);
        if (VIEWS[h] && h !== ui.view) go(h);
    });

    render();
    checkAlerts();
})();
