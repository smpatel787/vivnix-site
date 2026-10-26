/* ==========================================================================
   Vivnix hero campaign carousel
   --------------------------------------------------------------------------
   Replaces the hero's right-hand image slider with campaign slides, read from
   campaigns.json. If no campaign is live, or anything fails, the original
   slider stays exactly as it was.

   Exposes window.VivnixCarousel (validateCampaign, isLive, mount) for the
   admin page, so the admin preview uses the same code as the live site.
   Campaign times: ISO strings with the India offset (+05:30). A campaign is
   live from startAt (inclusive, if set) until endAt (exclusive).
   ========================================================================== */

(function () {
    'use strict';

    if (window.VivnixCarousel && window.VivnixCarousel.__loaded) return;

    var PREFIX = 'vivnix-carousel-';
    var DATA_URL = '/campaign-carousel/campaigns.json';
    var SLUG = /^[a-z0-9-]{1,60}$/;
    var IMAGE = /^\/(campaign-carousel\/images|img)\/[A-Za-z0-9._-]+\.(webp|jpe?g|png)$/i;
    var ALLOWED_HOSTS = ['vivnix.in', 'www.vivnix.in', 'wa.me'];
    var DISCOUNT_TYPES = ['percentage', 'fixed', 'none'];
    var STATUSES = ['draft', 'published'];
    var TEXT_MODES = ['live', 'image-only'];
    var ALIGNS = ['left', 'center'];
    var HEX = /^#[0-9a-f]{6}$/i;
    var LAYOUTS = ['full', 'side'];
    var SETTINGS_DEFAULT = { autoplay: true, intervalSeconds: 6, layout: 'full' };

    /* ---------- Validation (shared with the admin page) ---------- */

    function isObject(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }

    function checkText(value, max, label, required, errors) {
        var t = typeof value === 'string' ? value.trim() : '';
        if (required && !t) errors.push(label + ' is required');
        if (t.length > max) errors.push(label + ' must be ' + max + ' characters or fewer');
        return t;
    }

    function checkUrl(u) {
        if (typeof u !== 'string' || !u) return 'Button destination is required';
        if (/^\/(?!\/)/.test(u)) return /[\s"'<>\\]/.test(u) ? 'Button destination contains characters that are not allowed' : null;
        var m = /^https:\/\/([^\/?#]+)/i.exec(u);
        if (!m) return 'Button destination must start with https:// or /';
        if (ALLOWED_HOSTS.indexOf(m[1].toLowerCase()) === -1) return 'Button destination host is not allowed: ' + m[1];
        if (/[\s"'<>\\]/.test(u)) return 'Button destination contains characters that are not allowed';
        return null;
    }

    function parseDate(value) {
        if (!value) return null;
        var d = new Date(value);
        return isNaN(d.getTime()) ? undefined : d;
    }

    /* Returns { errors: [], campaign: normalised object }. "others" are the other campaigns, for ID uniqueness. */
    function validateCampaign(raw, others) {
        var errors = [];
        if (!isObject(raw)) return { errors: ['Campaign must be an object'], campaign: null };

        var c = {};
        c.id = typeof raw.id === 'string' ? raw.id.trim() : '';
        if (!SLUG.test(c.id)) errors.push('ID: lowercase letters, numbers and hyphens only (max 60)');
        else if ((others || []).some(function (o) { return o && o.id === c.id; })) errors.push('ID "' + c.id + '" is already used by another campaign');

        c.festivalName = checkText(raw.festivalName, 60, 'Festival name', true, errors);
        c.headline = checkText(raw.headline, 90, 'Headline', true, errors);
        c.description = checkText(raw.description, 200, 'Description', false, errors);
        c.ctaText = checkText(raw.ctaText, 30, 'Button text', true, errors);
        c.ctaUrl = typeof raw.ctaUrl === 'string' ? raw.ctaUrl.trim() : '';
        var urlError = checkUrl(c.ctaUrl);
        if (urlError) errors.push(urlError);

        c.discountType = DISCOUNT_TYPES.indexOf(raw.discountType) === -1 ? 'none' : raw.discountType;
        if (DISCOUNT_TYPES.indexOf(raw.discountType) === -1) errors.push('Discount type must be percentage, fixed or none');
        c.discountValue = Number(raw.discountValue === undefined || raw.discountValue === null ? 0 : raw.discountValue);
        if (c.discountType !== 'none') {
            if (!isFinite(c.discountValue) || c.discountValue <= 0) errors.push('Discount value must be above 0');
            if (c.discountType === 'percentage' && c.discountValue > 90) errors.push('Percentage discount cannot exceed 90');
            if (c.discountType === 'fixed' && c.discountValue > 1000000) errors.push('Fixed discount is too large');
        }

        var start = parseDate(raw.startAt);
        var end = parseDate(raw.endAt);
        if (start === undefined) errors.push('Start date is not a valid date');
        if (end === undefined || end === null) errors.push('End date is required and must be a valid date');
        if (start && end && end <= start) errors.push('End date must be after start date');
        c.startAt = raw.startAt || null;
        c.endAt = raw.endAt || null;

        c.desktopImage = typeof raw.desktopImage === 'string' ? raw.desktopImage : '';
        c.mobileImage = typeof raw.mobileImage === 'string' ? raw.mobileImage : '';
        if (c.desktopImage && !IMAGE.test(c.desktopImage)) errors.push('Desktop image path is not allowed (use .webp, .jpg or .png in the campaign images folder)');
        if (c.mobileImage && !IMAGE.test(c.mobileImage)) errors.push('Mobile image path is not allowed (use .webp, .jpg or .png in the campaign images folder)');

        c.status = STATUSES.indexOf(raw.status) === -1 ? 'draft' : raw.status;
        if (STATUSES.indexOf(raw.status) === -1) errors.push('Status must be draft or published');
        c.enabled = raw.enabled === true;
        c.sortOrder = Number.isFinite(Number(raw.sortOrder)) ? Number(raw.sortOrder) : 0;

        /* Text: "live" = HTML text over the image; "image-only" = the artwork already has its text */
        c.textMode = TEXT_MODES.indexOf(raw.textMode) === -1 ? 'live' : raw.textMode;
        if (raw.textMode !== undefined && TEXT_MODES.indexOf(raw.textMode) === -1) errors.push('Text mode must be live or image-only');
        c.textAlign = ALIGNS.indexOf(raw.textAlign) === -1 ? 'left' : raw.textAlign;
        if (raw.textAlign !== undefined && ALIGNS.indexOf(raw.textAlign) === -1) errors.push('Text alignment must be left or center');
        c.textColor = raw.textColor === undefined || raw.textColor === '' ? '#ffffff' : raw.textColor;
        if (!HEX.test(c.textColor)) errors.push('Text colour must be a #rrggbb value');
        c.overlayStrength = raw.overlayStrength === undefined || raw.overlayStrength === '' ? 0.55 : Number(raw.overlayStrength);
        if (!isFinite(c.overlayStrength) || c.overlayStrength < 0 || c.overlayStrength > 0.9) errors.push('Overlay strength must be between 0 and 0.9');

        return { errors: errors, campaign: c };
    }

    /* Live = published, switched on, and inside its dates */
    function isLive(c, now) {
        if (!c || c.status !== 'published' || !c.enabled) return false;
        var t = now || new Date();
        var start = parseDate(c.startAt);
        var end = parseDate(c.endAt);
        if (!end) return false;
        if (start && t < start) return false;
        return t < end;
    }

    function discountLabel(c) {
        if (c.discountType === 'percentage') return c.discountValue + '% OFF';
        if (c.discountType === 'fixed') return '₹' + c.discountValue.toLocaleString('en-IN') + ' OFF';
        return '';
    }

    /* ---------- Rendering (DOM built with createElement; campaign text never parsed as HTML) ---------- */

    function el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = PREFIX + className;
        if (text) node.textContent = text;
        return node;
    }

    function slideEl(c, i, n, variant) {
        var li = el('li', 'slide');
        li.setAttribute('role', 'group');
        li.setAttribute('aria-roledescription', 'slide');
        li.setAttribute('aria-label', (i + 1) + ' of ' + n + ': ' + c.headline);
        li.dataset.campaign = c.id;
        /* the full-width banner uses this image as a blurred backdrop behind the poster */
        if (c.desktopImage || c.mobileImage) li.style.setProperty('--vivnix-slide-bg', 'url("' + (c.desktopImage || c.mobileImage) + '")');

        var desktop = c.desktopImage || c.mobileImage;
        var mobile = c.mobileImage || c.desktopImage;
        if (desktop) {
            var pic = document.createElement('picture');
            var img = document.createElement('img');
            var forced = variant === 'desktop' ? desktop : variant === 'mobile' ? mobile : null;
            if (!forced) {
                var src = document.createElement('source');
                src.media = '(max-width: 767px)';
                src.srcset = mobile;
                pic.appendChild(src);
            }
            img.src = forced || desktop;
            img.alt = '';
            img.decoding = 'async';
            img.loading = i === 0 ? 'eager' : 'lazy';
            if (i === 0) img.setAttribute('fetchpriority', 'high');
            pic.appendChild(img);
            li.appendChild(pic);
        } else {
            li.classList.add(PREFIX + 'no-image');
        }

        var external = /^https:\/\/(?!vivnix\.in|www\.vivnix\.in)/i.test(c.ctaUrl);
        var onClick = function () {
            if (typeof window.vivnixTrack === 'function') window.vivnixTrack('carousel_click', { campaign_id: c.id });
        };

        if (c.textMode === 'image-only') {
            /* The artwork carries its own text: the whole slide is the link, with the text kept for screen readers */
            var link = el('a', 'link');
            link.href = c.ctaUrl;
            link.setAttribute('aria-label', c.headline + '. ' + c.ctaText);
            if (external) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
            link.addEventListener('click', onClick);
            link.appendChild(el('span', 'sr', c.festivalName + ' ' + c.headline + '. ' + c.description + ' ' + c.ctaText));
            li.appendChild(link);
            return li;
        }

        var box = el('div', 'overlay');
        box.style.background = 'linear-gradient(to top, rgba(15, 23, 42, ' + c.overlayStrength + ') 0%, rgba(15, 23, 42, ' + (c.overlayStrength * 0.6).toFixed(2) + ') 60%, rgba(15, 23, 42, 0) 100%)';
        box.style.color = c.textColor;
        if (c.textAlign === 'center') box.classList.add(PREFIX + 'align-center');
        var label = discountLabel(c);
        if (label) box.appendChild(el('span', 'badge', label));
        if (c.festivalName) box.appendChild(el('p', 'festival', c.festivalName));
        box.appendChild(el('p', 'headline', c.headline));
        if (c.description) box.appendChild(el('p', 'description', c.description));

        var cta = el('a', 'cta', c.ctaText);
        cta.href = c.ctaUrl;
        if (external) { cta.target = '_blank'; cta.rel = 'noopener noreferrer'; }
        cta.addEventListener('click', onClick);
        box.appendChild(cta);
        li.appendChild(box);
        return li;
    }

    function button(className, label, text, onClick) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = PREFIX + className;
        b.setAttribute('aria-label', label);
        b.textContent = text;
        b.addEventListener('click', onClick);
        return b;
    }

    /* Mounts a carousel into container. opts: { settings, variant ('desktop'|'mobile'), preview }. Returns { root, go, destroy }. */
    function mount(container, campaigns, opts) {
        opts = opts || {};
        var settings = Object.assign({}, SETTINGS_DEFAULT, opts.settings || {});
        var n = campaigns.length;

        var root = el('section', 'root');
        root.setAttribute('role', 'region');
        root.setAttribute('aria-roledescription', 'carousel');
        root.setAttribute('aria-label', 'Current offers');
        if (opts.layout === 'full') root.classList.add(PREFIX + 'full');

        var viewport = el('div', 'viewport');
        var track = el('ul', 'track');
        campaigns.forEach(function (c, i) { track.appendChild(slideEl(c, i, n, opts.variant)); });
        viewport.appendChild(track);
        root.appendChild(viewport);

        var prev = button('prev', 'Previous offer', '‹', function () { go(index - 1); userAction(); });
        var next = button('next', 'Next offer', '›', function () { go(index + 1); userAction(); });
        var dots = el('div', 'dots');
        var dotButtons = campaigns.map(function (c, i) {
            var d = button('dot', 'Show offer ' + (i + 1) + ': ' + c.headline, '', function () { go(i); userAction(); });
            dots.appendChild(d);
            return d;
        });
        /* Autoplay runs even with reduced-motion on (slides change without the fade); the pause button stays for anyone who wants it still */
        var canAutoplay = settings.autoplay && n > 1 && !opts.preview;
        var pause = button('pause', 'Pause automatic rotation', '❚❚', function () {
            userPaused = !userPaused;
            pause.setAttribute('aria-label', userPaused ? 'Play automatic rotation' : 'Pause automatic rotation');
            pause.textContent = userPaused ? '▶' : '❚❚';
            sync();
        });
        if (n > 1) { root.appendChild(prev); root.appendChild(next); root.appendChild(dots); }
        if (canAutoplay) root.appendChild(pause);
        if (n > 1 && !canAutoplay) root.classList.add(PREFIX + 'manual');
        if (opts.onClose) {
            root.appendChild(button('close', 'Close offer banner', '×', function () { dismiss(); }));
        }
        container.appendChild(root);

        var index = 0;
        var timer = null;
        var userPaused = false;
        var hovered = false;
        var focused = false;

        function go(i) {
            index = (i + n) % n;
            track.style.transform = 'translateX(' + (-index * 100) + '%)';
            Array.prototype.forEach.call(track.children, function (li, k) { li.setAttribute('aria-hidden', k === index ? 'false' : 'true'); });
            dotButtons.forEach(function (d, k) { if (k === index) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
        }

        function shouldRun() {
            return canAutoplay && !userPaused && !hovered && !focused && !document.hidden;
        }

        function sync() {
            clearInterval(timer);
            timer = null;
            if (shouldRun()) timer = setInterval(function () { go(index + 1); }, settings.intervalSeconds * 1000);
        }

        function userAction() { sync(); }

        root.addEventListener('mouseenter', function () { hovered = true; sync(); });
        root.addEventListener('mouseleave', function () { hovered = false; sync(); });
        root.addEventListener('focusin', function () { focused = true; sync(); });
        root.addEventListener('focusout', function (e) {
            if (!root.contains(e.relatedTarget)) { focused = false; sync(); }
        });
        root.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowLeft') { go(index - 1); userAction(); }
            if (e.key === 'ArrowRight') { go(index + 1); userAction(); }
        });
        document.addEventListener('visibilitychange', sync);

        /* Touch and mouse swipe */
        var startX = null;
        var startY = null;
        viewport.addEventListener('pointerdown', function (e) { startX = e.clientX; startY = e.clientY; });
        viewport.addEventListener('pointerup', function (e) {
            if (startX === null) return;
            var dx = e.clientX - startX;
            var dy = e.clientY - startY;
            startX = null;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { go(dx < 0 ? index + 1 : index - 1); userAction(); }
        });
        viewport.addEventListener('pointercancel', function () { startX = null; });

        go(0);
        sync();

        function dismiss() {
            clearInterval(timer);
            root.parentNode && root.parentNode.removeChild(root);
            opts.onClose && opts.onClose();
        }

        return {
            root: root,
            go: go,
            destroy: function () { clearInterval(timer); root.parentNode && root.parentNode.removeChild(root); }
        };
    }

    /* ---------- Live site ---------- */

    function isLocalPreview() {
        return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]campaignPreview=1/.test(location.search);
    }

    /* A closed banner stays closed for this browser session. A new set of campaigns shows again. */
    var DISMISS_KEY = PREFIX + 'dismissed';
    function dismissedKey(list) { return list.map(function (c) { return c.id; }).join(','); }
    function wasDismissed(list) {
        try { return sessionStorage.getItem(DISMISS_KEY) === dismissedKey(list); } catch (e) { return false; }
    }
    function rememberDismissed(list) {
        try { sessionStorage.setItem(DISMISS_KEY, dismissedKey(list)); } catch (e) { /* storage blocked: banner shows again on reload */ }
    }

    function init() {
        var heroVisual = document.querySelector('.hero-visual');
        var heroSection = document.querySelector('section.hero');
        if (!heroVisual && !heroSection) return;
        fetch(DATA_URL, { cache: 'no-store' })
            .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
            .then(function (data) {
                var preview = isLocalPreview();
                var valid = [];
                (data.campaigns || []).forEach(function (raw, i) {
                    var result = validateCampaign(raw, valid.map(function (v) { return v.campaign; }));
                    if (result.errors.length) {
                        if (window.console) console.warn('[carousel] campaign ' + (i + 1) + ' skipped:', result.errors);
                        return;
                    }
                    var c = result.campaign;
                    if (preview ? c.enabled : isLive(c)) valid.push({ campaign: c });
                });
                if (!valid.length) return;
                var list = valid.map(function (v) { return v.campaign; }).sort(function (a, b) { return a.sortOrder - b.sortOrder; });
                if (wasDismissed(list)) return;

                var settings = Object.assign({}, SETTINGS_DEFAULT, data.settings || {});
                var layout = LAYOUTS.indexOf(settings.layout) === -1 ? 'full' : settings.layout;
                var holder = el('div', 'holder');
                if (layout === 'full') {
                    /* full-width band above the hero; the hero stays in the page for search engines and screen readers, but is visually hidden */
                    if (!heroSection) return;
                    heroSection.parentNode.insertBefore(holder, heroSection);
                    heroSection.classList.add(PREFIX + 'hide-hero');
                } else {
                    /* original right-hand position */
                    if (!heroVisual) return;
                    heroVisual.appendChild(holder);
                    heroVisual.classList.add(PREFIX + 'active');
                }
                mount(holder, list, {
                    settings: settings,
                    preview: preview,
                    layout: layout,
                    onClose: function () {
                        /* hand the page back to the original hero for the rest of this browser session */
                        if (heroSection) heroSection.classList.remove(PREFIX + 'hide-hero');
                        if (heroVisual) heroVisual.classList.remove(PREFIX + 'active');
                        rememberDismissed(list);
                    }
                });
            })
            .catch(function (err) {
                /* keep the original slider */
                if (window.console) console.warn('[carousel] original hero slider kept:', err && err.message);
            });
    }

    window.VivnixCarousel = {
        __loaded: true,
        validateCampaign: validateCampaign,
        isLive: isLive,
        discountLabel: discountLabel,
        mount: mount
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
