/* ==========================================================================
   Vivnix Analytics (GA4) + Lead Conversion Tracking
   --------------------------------------------------------------------------
   SETUP: replace the placeholder below with your GA4 Measurement ID
   (Google Analytics → Admin → Data streams → Web → "G-XXXXXXXXXX").
   Until it is set, nothing is loaded and no data is sent.
   ========================================================================== */

(function () {
    const GA_MEASUREMENT_ID = 'G-BTHL6BV23E';

    const enabled = /^G-[A-Z0-9]{6,}$/.test(GA_MEASUREMENT_ID) && GA_MEASUREMENT_ID !== 'G-XXXXXXXXXX';
    const isLocal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }

    /* Google Consent Mode v2 — everything denied until the visitor accepts */
    const CONSENT_KEY = 'vivnix-cookie-consent';
    let consent = null;
    try { consent = localStorage.getItem(CONSENT_KEY); } catch {}
    gtag('consent', 'default', {
        analytics_storage: consent === 'accepted' ? 'granted' : 'denied',
        ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
    });

    let gaLoaded = false;
    function loadGA() {
        if (!enabled || gaLoaded) return;
        gaLoaded = true;
        const s = document.createElement('script');
        s.async = true;
        s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
        document.head.appendChild(s);
        gtag('js', new Date());
        // Local testing shows up in GA4 → Admin → DebugView instead of real reports
        gtag('config', GA_MEASUREMENT_ID, isLocal ? { debug_mode: true } : {});
    }
    if (consent === 'accepted') loadGA();

    function saveConsent(value) {
        consent = value;
        try { localStorage.setItem(CONSENT_KEY, value); } catch {}
        gtag('consent', 'update', { analytics_storage: value === 'accepted' ? 'granted' : 'denied' });
        if (value === 'accepted') loadGA();
        if (value === 'rejected') {
            // remove any GA cookies set earlier
            document.cookie.split(';').map(c => c.trim().split('=')[0]).filter(n => /^_ga/.test(n)).forEach(n => {
                document.cookie = `${n}=; Max-Age=0; path=/; domain=.${location.hostname.replace(/^www\./, '')}`;
                document.cookie = `${n}=; Max-Age=0; path=/`;
            });
        }
    }

    /* Cookie banner — built here so no page needs extra HTML */
    function buildBanner() {
        const bar = document.createElement('div');
        bar.className = 'cookie-banner';
        bar.setAttribute('role', 'dialog');
        bar.setAttribute('aria-live', 'polite');
        bar.setAttribute('aria-label', 'Cookie consent');
        bar.innerHTML = `
            <p>🍪 We use cookies to understand how visitors use our site and improve it. No advertising cookies.
            <a href="/privacy-policy/">Privacy Policy</a></p>
            <div class="cookie-actions">
                <button type="button" class="cookie-btn cookie-reject" data-consent="rejected">Reject</button>
                <button type="button" class="cookie-btn cookie-accept" data-consent="accepted">Accept</button>
            </div>`;
        bar.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-consent]');
            if (!btn) return;
            saveConsent(btn.dataset.consent);
            bar.remove();
        });
        document.body.appendChild(bar);
        bar.querySelector('.cookie-accept').focus({ preventScroll: true });
    }

    document.addEventListener('DOMContentLoaded', () => {
        if (consent !== 'accepted' && consent !== 'rejected') buildBanner();
        // "Cookie settings" link in every footer lets visitors change their choice
        document.querySelectorAll('.footer-bottom p').forEach(p => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'cookie-settings-link';
            btn.textContent = 'Cookie settings';
            btn.addEventListener('click', () => { if (!document.querySelector('.cookie-banner')) buildBanner(); });
            p.append(' · ', btn);
        });
    });

    /* Send an event (also logged to the console while testing locally) */
    function track(name, params) {
        if (enabled) gtag('event', name, params || {});
        if (isLocal) console.info('[analytics]', name, params || {});
    }
    window.vivnixTrack = track;

    /* Describe where on the page a click happened, e.g. "header", "pricing" */
    function locationOf(el) {
        const area = el.closest('header, footer, section[id], section[class], .ai-widget-container, .audit-modal');
        if (!area) return el.classList.contains('whatsapp-float') ? 'floating_button' : 'page';
        if (area.id) return area.id;
        return area.tagName.toLowerCase() === 'section' ? area.className.split(' ')[0] : area.tagName.toLowerCase();
    }

    document.addEventListener('click', (e) => {
        const link = e.target.closest('a[href]');
        if (link) {
            const href = link.getAttribute('href');
            const label = (link.textContent || link.getAttribute('aria-label') || '').trim().slice(0, 60);

            if (href.includes('wa.me/')) {
                track('whatsapp_click', { link_location: locationOf(link), link_text: label, page_path: location.pathname });
            } else if (href.startsWith('tel:')) {
                track('phone_click', { link_location: locationOf(link), page_path: location.pathname });
            } else if (href.startsWith('mailto:')) {
                track('email_click', { link_location: locationOf(link), page_path: location.pathname });
            } else if (href.includes('/demos/')) {
                track('demo_view', { demo_name: href.split('/demos/')[1].replace(/\/$/, ''), link_location: locationOf(link) });
            }
            return;
        }

        if (e.target.closest('#bookScopeBtn')) {
            const total = parseInt((document.getElementById('calculatedTotal') || {}).textContent.replace(/[^\d]/g, ''), 10) || 0;
            const pages = parseInt((document.getElementById('pageRange') || {}).value, 10) || 0;
            track('calculator_book', { value: total, currency: 'INR', pages: pages });
            // calculator opens WhatsApp itself, so also count it as a WhatsApp lead
            track('whatsapp_click', { link_location: 'calculator', link_text: 'Book This Exact Scope', page_path: location.pathname });
        }

        if (e.target.closest('#aiWidgetToggle')) track('chat_open', {});
    });

    document.addEventListener('submit', (e) => {
        const form = e.target;
        if (form.id === 'siteAuditForm') {
            track('audit_submit', { page_path: location.pathname });
        } else if (form.matches('form[data-wa]')) {
            // demo-site enquiry forms open WhatsApp
            track('whatsapp_click', { link_location: 'demo_form', link_text: form.dataset.waTitle || '', page_path: location.pathname });
        }
    }, true);
})();
