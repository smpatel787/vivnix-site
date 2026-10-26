/* ==========================================================================
   Vivnix Festival Offer Wrapper — behaviour
   --------------------------------------------------------------------------
   Loaded by one line at the end of js/script.js. Reads festival-config.json
   (no-store), validates it, and shows the offer only if it is enabled, inside
   its dates, and valid. Otherwise it renders nothing.

   Exposes window.VivnixFestival (validate, isActive, render, init) so the
   admin page previews exactly what the live site shows.
   Every class is prefixed `vivnix-festival-`; the only element added to the
   page is the wrapper's own container.
   ========================================================================== */

(function () {
    'use strict';

    if (window.VivnixFestival && window.VivnixFestival.__loaded) return;

    var ASSET_VERSION = '2';
    var CSS_PREFIX = 'vivnix-festival-';
    var COOKIE_KEY = 'vivnix-cookie-consent';
    var DISMISS_PREFIX = 'vivnix-festival-dismissed:';
    var DISPLAY_TYPES = ['popup', 'banner', 'corner'];
    var FREQUENCIES = ['session', 'day', 'always'];
    var HEX = /^#[0-9a-f]{6}$/i;
    var SAFE_URL = /^(https:\/\/|\/)[^"'()\s\\<>]+$/;

    var DEFAULTS = {
        enabled: false,
        campaignId: '',
        festivalName: '',
        campaignTitle: '',
        headline: '',
        subtitle: '',
        description: '',
        discount: { type: 'none', value: 0, label: '' },
        schedule: { start: '', end: '' },
        displayType: 'popup',
        popup: { delaySeconds: 3, showOnlyWhenCookieChoiceMade: true },
        colors: {
            background: '#0f172a', text: '#ffffff', accent: '#fbbf24',
            accentText: '#0f172a', ctaBackground: '#10b981', ctaText: '#ffffff'
        },
        backgroundImage: '',
        cta: { text: 'Claim Offer', url: '', openInNewTab: true },
        countdown: { enabled: false, label: 'Offer ends in' },
        devices: { mobile: true, desktop: true, mobileDisplayType: 'popup' },
        dismissal: { enabled: true, frequency: 'session' },
        terms: '',
        footerText: 'Powered by vivnix.in'
    };

    /* ---------- Validation ---------- */

    function isObject(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }

    function pickString(value, fallback, max, field, errors) {
        if (value === undefined || value === null || value === '') return fallback;
        if (typeof value !== 'string') { errors.push(field + ' must be text'); return fallback; }
        if (value.length > max) { errors.push(field + ' is longer than ' + max + ' characters'); return value.slice(0, max); }
        return value.trim();
    }

    function pickBool(value, fallback) { return typeof value === 'boolean' ? value : fallback; }

    function pickColor(value, fallback, field, warnings) {
        if (value === undefined || value === '') return fallback;
        if (typeof value === 'string' && HEX.test(value)) return value;
        warnings.push(field + ' is not a #rrggbb colour, default used');
        return fallback;
    }

    function parseDate(value, field, errors) {
        if (!value) return null;
        var d = new Date(value);
        if (isNaN(d.getTime())) { errors.push(field + ' is not a valid date'); return null; }
        return d;
    }

    /* Returns { config, errors, warnings }. The campaign only shows when errors is empty. */
    function validate(raw) {
        var errors = [];
        var warnings = [];
        if (!isObject(raw)) return { config: null, errors: ['configuration must be a JSON object'], warnings: warnings };

        var c = {};
        c.enabled = pickBool(raw.enabled, DEFAULTS.enabled);
        c.campaignId = pickString(raw.campaignId, '', 60, 'campaignId', errors);
        if (!/^[a-z0-9-]{1,60}$/.test(c.campaignId)) errors.push('campaignId must be lowercase letters, numbers or hyphens');
        c.festivalName = pickString(raw.festivalName, '', 60, 'festivalName', errors);
        c.campaignTitle = pickString(raw.campaignTitle, '', 80, 'campaignTitle', errors);
        c.headline = pickString(raw.headline, '', 120, 'headline', errors);
        if (!c.headline) errors.push('headline is required');
        c.subtitle = pickString(raw.subtitle, '', 160, 'subtitle', errors);
        c.description = pickString(raw.description, '', 400, 'description', errors);
        c.terms = pickString(raw.terms, '', 400, 'terms', errors);
        c.footerText = pickString(raw.footerText, DEFAULTS.footerText, 80, 'footerText', errors);

        /* Discount */
        var d = isObject(raw.discount) ? raw.discount : {};
        var dType = d.type === undefined ? 'none' : d.type;
        if (['percent', 'fixed', 'none'].indexOf(dType) === -1) { errors.push('discount.type must be percent, fixed or none'); dType = 'none'; }
        var dValue = d.value === undefined ? 0 : Number(d.value);
        if (dType !== 'none') {
            if (!isFinite(dValue) || dValue <= 0) errors.push('discount.value must be a number above 0');
            if (dType === 'percent' && dValue > 90) errors.push('discount.value cannot exceed 90 for a percentage');
            if (dType === 'fixed' && dValue > 1000000) errors.push('discount.value is too large for a fixed amount');
        }
        var dLabel = pickString(d.label, '', 30, 'discount.label', errors);
        if (!dLabel && dType !== 'none' && isFinite(dValue) && dValue > 0) {
            dLabel = dType === 'percent' ? dValue + '% OFF' : '₹' + dValue.toLocaleString('en-IN') + ' OFF';
        }
        c.discount = { type: dType, value: dValue, label: dLabel };

        /* Schedule */
        var s = isObject(raw.schedule) ? raw.schedule : {};
        var start = parseDate(s.start, 'schedule.start', errors);
        var end = parseDate(s.end, 'schedule.end', errors);
        if (!end) errors.push('schedule.end is required');
        if (start && end && end <= start) errors.push('schedule.end must be after schedule.start');
        c.schedule = { start: s.start || '', end: s.end || '' };

        /* Display */
        c.displayType = DISPLAY_TYPES.indexOf(raw.displayType) !== -1 ? raw.displayType : DEFAULTS.displayType;
        if (raw.displayType !== undefined && DISPLAY_TYPES.indexOf(raw.displayType) === -1) errors.push('displayType must be popup, banner or corner');
        var p = isObject(raw.popup) ? raw.popup : {};
        var delay = p.delaySeconds === undefined ? DEFAULTS.popup.delaySeconds : Number(p.delaySeconds);
        if (!isFinite(delay) || delay < 0 || delay > 60) { errors.push('popup.delaySeconds must be between 0 and 60'); delay = DEFAULTS.popup.delaySeconds; }
        c.popup = { delaySeconds: delay, showOnlyWhenCookieChoiceMade: pickBool(p.showOnlyWhenCookieChoiceMade, true) };

        /* Colours and background image */
        var col = isObject(raw.colors) ? raw.colors : {};
        c.colors = {};
        Object.keys(DEFAULTS.colors).forEach(function (k) {
            c.colors[k] = pickColor(col[k], DEFAULTS.colors[k], 'colors.' + k, warnings);
        });
        c.backgroundImage = '';
        if (raw.backgroundImage) {
            if (typeof raw.backgroundImage === 'string' && SAFE_URL.test(raw.backgroundImage)) c.backgroundImage = raw.backgroundImage;
            else warnings.push('backgroundImage must be an https:// or site-relative URL, ignored');
        }

        /* CTA */
        var cta = isObject(raw.cta) ? raw.cta : {};
        c.cta = {
            text: pickString(cta.text, DEFAULTS.cta.text, 40, 'cta.text', errors) || DEFAULTS.cta.text,
            url: typeof cta.url === 'string' ? cta.url : '',
            openInNewTab: pickBool(cta.openInNewTab, true)
        };
        if (!SAFE_URL.test(c.cta.url)) errors.push('cta.url must start with https:// or /');

        /* Countdown, devices, dismissal */
        var cd = isObject(raw.countdown) ? raw.countdown : {};
        c.countdown = { enabled: pickBool(cd.enabled, false), label: pickString(cd.label, DEFAULTS.countdown.label, 40, 'countdown.label', errors) || DEFAULTS.countdown.label };
        var dev = isObject(raw.devices) ? raw.devices : {};
        var mobileType = dev.mobileDisplayType === undefined ? DEFAULTS.devices.mobileDisplayType : dev.mobileDisplayType;
        if (DISPLAY_TYPES.indexOf(mobileType) === -1) { errors.push('devices.mobileDisplayType must be popup, banner or corner'); mobileType = DEFAULTS.devices.mobileDisplayType; }
        c.devices = { mobile: pickBool(dev.mobile, true), desktop: pickBool(dev.desktop, true), mobileDisplayType: mobileType };
        var dis = isObject(raw.dismissal) ? raw.dismissal : {};
        var freq = dis.frequency === undefined ? DEFAULTS.dismissal.frequency : dis.frequency;
        if (FREQUENCIES.indexOf(freq) === -1) { errors.push('dismissal.frequency must be session, day or always'); freq = DEFAULTS.dismissal.frequency; }
        c.dismissal = { enabled: pickBool(dis.enabled, true), frequency: freq };

        return { config: c, errors: errors, warnings: warnings };
    }

    /* A campaign is live only when enabled and inside its dates */
    function isActive(config, now) {
        if (!config || !config.enabled) return false;
        var t = now || new Date();
        var start = config.schedule.start ? new Date(config.schedule.start) : null;
        var end = new Date(config.schedule.end);
        if (start && t < start) return false;
        return t < end;
    }

    /* ---------- Storage (every access guarded; blocked storage just means no memory) ---------- */

    function storageFor(frequency) {
        try {
            if (frequency === 'session') return window.sessionStorage;
            if (frequency === 'day') return window.localStorage;
        } catch (e) { /* blocked */ }
        return null;
    }

    function isDismissed(config) {
        if (!config.dismissal.enabled || config.dismissal.frequency === 'always') return false;
        var store = storageFor(config.dismissal.frequency);
        if (!store) return false;
        try {
            var v = store.getItem(DISMISS_PREFIX + config.campaignId);
            if (!v) return false;
            if (config.dismissal.frequency === 'day') return Date.now() - Number(v) < 24 * 60 * 60 * 1000;
            return true;
        } catch (e) { return false; }
    }

    function rememberDismiss(config) {
        if (!config.dismissal.enabled || config.dismissal.frequency === 'always') return;
        var store = storageFor(config.dismissal.frequency);
        if (!store) return;
        try { store.setItem(DISMISS_PREFIX + config.campaignId, String(Date.now())); } catch (e) { /* ignore */ }
    }

    /* ---------- Rendering (DOM built with createElement; config text is never parsed as HTML) ---------- */

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = CSS_PREFIX + className;
        if (text !== undefined && text !== '') node.textContent = text;
        return node;
    }

    function track(name, config) {
        if (typeof window.vivnixTrack === 'function') {
            window.vivnixTrack(name, { campaign_id: config.campaignId, display_type: config.displayType });
        }
    }

    function buildCountdown(config, onEnd) {
        var wrap = el('div', 'countdown');
        var label = el('span', 'countdown-label', config.countdown.label);
        var units = el('div', 'countdown-units');
        wrap.appendChild(label);
        wrap.appendChild(units);
        var parts = {};
        ['days', 'hours', 'minutes', 'seconds'].forEach(function (k) {
            var u = el('div', 'countdown-unit');
            var n = el('strong', '', '00');
            var l = el('span', '', k);
            u.appendChild(n); u.appendChild(l); units.appendChild(u);
            parts[k] = n;
        });
        var end = new Date(config.schedule.end).getTime();
        function tick() {
            var left = Math.max(0, end - Date.now());
            if (left === 0) { onEnd(); return; }
            var pad = function (n) { return String(n).padStart(2, '0'); };
            parts.days.textContent = pad(Math.floor(left / 86400000));
            parts.hours.textContent = pad(Math.floor(left / 3600000) % 24);
            parts.minutes.textContent = pad(Math.floor(left / 60000) % 60);
            parts.seconds.textContent = pad(Math.floor(left / 1000) % 60);
        }
        tick();
        return { node: wrap, timer: setInterval(tick, 1000) };
    }

    /* Builds the offer. opts: { preview: bool, onClose: fn } */
    function buildOffer(config, opts) {
        var root = el('div', 'root');
        root.style.setProperty('--' + CSS_PREFIX + 'bg', config.colors.background);
        root.style.setProperty('--' + CSS_PREFIX + 'text', config.colors.text);
        root.style.setProperty('--' + CSS_PREFIX + 'accent', config.colors.accent);
        root.style.setProperty('--' + CSS_PREFIX + 'accent-text', config.colors.accentText);
        root.style.setProperty('--' + CSS_PREFIX + 'cta-bg', config.colors.ctaBackground);
        root.style.setProperty('--' + CSS_PREFIX + 'cta-text', config.colors.ctaText);
        if (opts.preview) root.classList.add(CSS_PREFIX + 'is-preview');

        var intervals = [];
        var closed = false;
        function close() {
            if (closed) return;
            closed = true;
            intervals.forEach(clearInterval);
            if (root.parentNode) root.parentNode.removeChild(root);
            if (opts.onClose) opts.onClose();
        }

        var card = el('div', 'card');
        if (config.backgroundImage) card.style.backgroundImage = 'url("' + config.backgroundImage + '")';

        var closeBtn = el('button', 'close', '×');
        closeBtn.type = 'button';
        closeBtn.setAttribute('aria-label', 'Close offer');
        closeBtn.addEventListener('click', close);
        card.appendChild(closeBtn);

        if (config.discount.label) card.appendChild(el('span', 'badge', config.discount.label));
        var campaignLine = [config.festivalName, config.campaignTitle].filter(Boolean).join(' • ');
        if (campaignLine) card.appendChild(el('p', 'campaign', campaignLine));

        var headline = el('p', 'headline', config.headline);
        headline.id = CSS_PREFIX + 'headline-' + config.campaignId;
        card.appendChild(headline);
        if (config.subtitle) card.appendChild(el('p', 'subtitle', config.subtitle));
        if (config.description) card.appendChild(el('p', 'description', config.description));

        if (config.countdown.enabled) {
            var cd = buildCountdown(config, close);
            intervals.push(cd.timer);
            card.appendChild(cd.node);
        }

        var cta = el('a', 'cta', config.cta.text);
        cta.href = config.cta.url;
        if (config.cta.openInNewTab) { cta.target = '_blank'; cta.rel = 'noopener noreferrer'; }
        cta.addEventListener('click', function () { track('festival_offer_click', config); });
        card.appendChild(cta);

        if (config.displayType === 'popup') {
            var later = el('button', 'later', 'Maybe later');
            later.type = 'button';
            later.addEventListener('click', close);
            card.appendChild(later);
        }

        if (config.terms) card.appendChild(el('p', 'terms', config.terms));
        if (config.footerText) card.appendChild(el('p', 'footer', config.footerText));

        if (config.displayType === 'popup') {
            var backdrop = el('div', 'backdrop');
            var dialog = el('div', 'popup');
            dialog.setAttribute('role', 'dialog');
            dialog.setAttribute('aria-modal', 'true');
            dialog.setAttribute('aria-labelledby', headline.id);
            dialog.appendChild(card);
            backdrop.appendChild(dialog);
            backdrop.addEventListener('click', function (e) { if (e.target === backdrop) close(); });
            /* Escape closes from anywhere on the page while the pop-up is open */
            document.addEventListener('keydown', function onEscape(e) {
                if (closed) { document.removeEventListener('keydown', onEscape); return; }
                if (e.key === 'Escape') close();
            });
            backdrop.addEventListener('keydown', function (e) {
                if (e.key !== 'Tab') return;
                /* keep keyboard focus inside the dialog */
                var focusable = Array.prototype.slice.call(dialog.querySelectorAll('a[href], button'));
                if (!focusable.length) return;
                var first = focusable[0];
                var last = focusable[focusable.length - 1];
                if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
                else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
            });
            root.appendChild(backdrop);
            opts.focusTarget = closeBtn;
        } else {
            root.setAttribute('role', 'region');
            root.setAttribute('aria-label', 'Festival offer');
            root.appendChild(card);
            /* banner and corner are non-modal: no focus stealing */
        }
        root.classList.add(CSS_PREFIX + (config.displayType === 'popup' ? 'popup' : config.displayType));

        return { root: root, close: close, focusTarget: opts.focusTarget };
    }

    /* Used by the admin preview: draws into a given container, ignores dates and schedule */
    function render(config, container) {
        var offer = buildOffer(config, { preview: true });
        var wrapper = offer.root;
        wrapper.classList.add(CSS_PREFIX + 'is-preview');
        if (container) container.appendChild(wrapper);
        return offer;
    }

    /* ---------- Live display ---------- */

    function deviceAllowed(config) {
        var mobile = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
        return mobile ? config.devices.mobile : config.devices.desktop;
    }

    function cookieChoiceBanner() { return document.querySelector('.cookie-banner'); }

    function showWhenReady(campaign) {
        /* on phones the display type can differ (set in devices.mobileDisplayType) */
        var mobile = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
        var config = Object.assign({}, campaign, { displayType: mobile ? campaign.devices.mobileDisplayType : campaign.displayType });
        var offer = null;
        var shown = false;
        function show() {
            if (shown || isDismissed(config) || !isActive(config) || !deviceAllowed(config)) return;
            /* the hero carousel already shows this campaign: don't repeat it as a pop-up */
            if (document.querySelector('.vivnix-carousel-slide[data-campaign="' + config.campaignId + '"]')) return;
            shown = true;
            loadStyles();
            offer = buildOffer(config, { preview: false, onClose: function () { rememberDismiss(config); } });
            document.body.appendChild(offer.root);
            track('festival_offer_view', config);
            if (offer.focusTarget && config.displayType === 'popup') offer.focusTarget.focus({ preventScroll: true });
        }
        function otherPopupOpen() {
            /* the cookie banner, exit-intent form and audit form must be answered first */
            return !!(cookieChoiceBanner() || document.querySelector('#exitModal.open') || document.querySelector('.audit-modal-backdrop.open'));
        }
        function waitForCookieChoice(cb, tries) {
            if (!otherPopupOpen() || tries > 600) return cb();
            setTimeout(function () { waitForCookieChoice(cb, tries + 1); }, 500);
        }
        var gate = config.displayType === 'popup' && config.popup.showOnlyWhenCookieChoiceMade;
        setTimeout(function () {
            if (gate) waitForCookieChoice(show, 0);
            else show();
        }, config.displayType === 'popup' ? config.popup.delaySeconds * 1000 : 0);
    }

    function baseUrl() {
        var s = document.currentScript || document.querySelector('script[src*="festival-wrapper"]');
        var src = s && s.src;
        if (src) return src.slice(0, src.lastIndexOf('/') + 1);
        return '/festival-wrapper/';
    }

    /* Adds the stylesheet only when an offer is about to show. Bump ASSET_VERSION with every release. */
    function loadStyles() {
        if (document.querySelector('link[href*="festival-wrapper.css"]')) return;
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = baseUrl() + 'festival-wrapper.css?v=' + ASSET_VERSION;
        document.head.appendChild(link);
    }

    /* Sends a failure to analytics (only when the visitor has accepted cookies) so a broken offer is noticed */
    function reportProblem(reason) {
        if (typeof window.vivnixTrack === 'function') {
            window.vivnixTrack('festival_offer_error', { reason: reason, page_path: location.pathname });
        }
    }

    function init() {
        var url = baseUrl() + 'festival-config.json';
        fetch(url, { cache: 'no-store' })
            .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
            .then(function (raw) {
                var result = validate(raw);
                if (result.warnings.length && window.console) console.warn('[festival] warnings:', result.warnings);
                if (result.errors.length) {
                    if (window.console) console.warn('[festival] offer not shown, invalid config:', result.errors);
                    reportProblem('invalid_config');
                    return;
                }
                if (!isActive(result.config)) return;
                showWhenReady(result.config);
            })
            .catch(function (err) {
                if (window.console) console.warn('[festival] offer not shown:', err && err.message);
                reportProblem('config_unavailable');
            });
    }

    window.VivnixFestival = {
        __loaded: true,
        DEFAULTS: DEFAULTS,
        validate: validate,
        isActive: isActive,
        render: render,
        init: init
    };

    /* The admin page loads this file for its preview and must not show a live offer */
    if (document.body && document.body.hasAttribute('data-festival-admin')) return;

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
