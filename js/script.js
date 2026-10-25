/* ==========================================================================
   Vivnix Unified Main Application Script (With All Interactive Sections)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

    const WHATSAPP_NUMBER = '919890423661';
    // Free Google PageSpeed Insights API key (see instructions from Vivnix setup).
    // Restrict it in Google Cloud to the PageSpeed API and to https://vivnix.in/* referrers.
    const PAGESPEED_API_KEY = 'AIzaSyCj8536Pn4pDeR5OU9wohyQXcoIvlpNnlw';
    const waLink = (text) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

    /* 1. Page View Counter */
    (function initHitCounter() {
        const namespace = 'vivnix-9890423661';
        const resource = 'homepage';
        const el = document.getElementById('viewCount');
        if (!el) return;

        fetch(`https://tally.yuki.sh/hits/${namespace}/${resource}.json`)
            .then(res => res.ok ? res.json() : Promise.reject())
            .then(data => {
                const raw = data.visit || 0;
                const count = raw.toLocaleString();
                const label = raw === 1 ? 'person has' : 'people have';
                el.textContent = `${count} ${label} viewed this page`;
            })
            .catch(() => {
                el.textContent = 'Trusted by many visitors';
            });
    })();

    /* 2. Mobile Navigation Toggle */
    const navToggle = document.getElementById('navToggle');
    const mainNav = document.getElementById('mainNav');
    if (navToggle && mainNav) {
        navToggle.addEventListener('click', () => {
            const open = mainNav.classList.toggle('open');
            navToggle.setAttribute('aria-expanded', String(open));
        });
        mainNav.addEventListener('click', (e) => {
            if (e.target.closest('a')) {
                mainNav.classList.remove('open');
                navToggle.setAttribute('aria-expanded', 'false');
            }
        });
    }

    /* 3. Hero Image Slider Rotation (pauses while tab is hidden) */
    const heroSlides = document.querySelectorAll('.hero-slider .slide');
    let currentHero = 0;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (heroSlides.length > 1 && !reduceMotion) {
        setInterval(() => {
            if (document.hidden) return;
            heroSlides[currentHero].classList.remove('active');
            currentHero = (currentHero + 1) % heroSlides.length;
            heroSlides[currentHero].classList.add('active');
        }, 3500);
    }

    /* 4. Draggable Speed Comparison Slider (mouse, touch & keyboard) */
    const compareContainer = document.getElementById('speedCompareContainer');
    const newSide = document.getElementById('newSide');
    const sliderHandle = document.getElementById('sliderHandle');

    if (compareContainer && newSide && sliderHandle) {
        let isDragging = false;
        let currentPercent = 50;
        function applyPercent(percent) {
            currentPercent = Math.min(90, Math.max(10, percent));
            newSide.style.clipPath = `polygon(${currentPercent}% 0, 100% 0, 100% 100%, ${currentPercent}% 100%)`;
            sliderHandle.style.left = `${currentPercent}%`;
            sliderHandle.setAttribute('aria-valuenow', String(Math.round(currentPercent)));
        }
        function setSliderPosition(x) {
            const rect = compareContainer.getBoundingClientRect();
            applyPercent(((x - rect.left) / rect.width) * 100);
        }
        compareContainer.addEventListener('pointerdown', (e) => {
            isDragging = true;
            setSliderPosition(e.clientX);
        });
        window.addEventListener('pointerup', () => isDragging = false);
        window.addEventListener('pointercancel', () => isDragging = false);
        window.addEventListener('pointermove', (e) => { if (isDragging) setSliderPosition(e.clientX); });
        sliderHandle.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') { applyPercent(currentPercent - 5); e.preventDefault(); }
            if (e.key === 'ArrowRight') { applyPercent(currentPercent + 5); e.preventDefault(); }
        });
    }

    /* 5. Interactive Scope & Cost Calculator */
    const pageRange = document.getElementById('pageRange');
    const pageCountDisplay = document.getElementById('pageCountDisplay');
    const totalDisplay = document.getElementById('calculatedTotal');
    const bookScopeBtn = document.getElementById('bookScopeBtn');
    const addonToggles = [
        { el: document.getElementById('toggleEcommerce'), name: 'E-Commerce Storefront' },
        { el: document.getElementById('toggleAiBot'), name: 'WhatsApp AI Sales Bot' },
        { el: document.getElementById('toggleMultiLang'), name: 'Multilingual System' },
        { el: document.getElementById('toggleSpeedSeo'), name: 'Advanced Speed & SEO' }
    ].filter(a => a.el);

    if (pageRange && totalDisplay) {
        // Matches the pricing cards: Starter ₹12,999 (up to 3 pages),
        // Business ₹19,999 (up to 7), Professional ₹25,999 (8–10), then ₹1,000 per extra page.
        function basePriceFor(pages) {
            if (pages <= 3) return 12999;
            if (pages <= 7) return 19999;
            if (pages <= 10) return 25999;
            return 25999 + (pages - 10) * 1000;
        }

        function calculateScope() {
            const pages = parseInt(pageRange.value, 10);
            pageCountDisplay.textContent = pages === 1 ? '1 Page (Landing)' : `${pages} Pages`;

            const selected = addonToggles.filter(a => a.el.checked);
            const addonsCost = selected.reduce((sum, a) => sum + parseInt(a.el.dataset.cost, 10), 0);
            const finalTotal = basePriceFor(pages) + addonsCost;
            totalDisplay.textContent = finalTotal.toLocaleString('en-IN');
            return { pages, finalTotal, addons: selected.map(a => a.name) };
        }

        pageRange.addEventListener('input', calculateScope);
        addonToggles.forEach(a => a.el.addEventListener('change', calculateScope));

        if (bookScopeBtn) {
            bookScopeBtn.addEventListener('click', () => {
                const { pages, finalTotal, addons } = calculateScope();
                const msg = `Hi Vivnix, I'd like to book this scope:\n` +
                    `• Pages: ${pages}\n` +
                    `• Add-ons: ${addons.length ? addons.join(', ') : 'None'}\n` +
                    `• Estimated total: ₹${finalTotal.toLocaleString('en-IN')}`;
                window.open(waLink(msg), '_blank', 'noopener');
            });
        }
        calculateScope();
    }

    /* 6. Free SEO & Speed Audit (Google PageSpeed Insights) */
    const auditForm = document.getElementById('siteAuditForm');
    const auditInput = document.getElementById('auditUrlInput');
    const auditBtn = document.getElementById('auditSubmitBtn');
    const auditStatus = document.getElementById('auditStatus');
    const auditBackdrop = document.getElementById('auditModalBackdrop');
    const auditCloseBtn = document.getElementById('auditModalCloseBtn');

    function closeAudit() {
        auditBackdrop.classList.remove('open');
        auditBackdrop.setAttribute('aria-hidden', 'true');
    }

    function scoreClass(score) {
        return score >= 90 ? 'good' : (score >= 50 ? 'ok' : 'bad');
    }

    function renderAudit(url, lh) {
        const cats = [
            ['performance', 'Speed'],
            ['seo', 'SEO'],
            ['accessibility', 'Accessibility'],
            ['best-practices', 'Security & Best Practices']
        ];
        const scores = cats.map(([key]) => Math.round(((lh.categories[key] || {}).score || 0) * 100));
        const overall = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

        document.getElementById('auditOverallScore').textContent = overall;
        const ring = document.getElementById('auditRing');
        ring.style.strokeDashoffset = String(477.5 * (1 - overall / 100));
        ring.style.stroke = overall >= 90 ? '#10b981' : (overall >= 50 ? '#f59e0b' : '#ef4444');

        document.getElementById('auditVerdict').textContent =
            overall >= 90 ? 'Excellent — your site is in great shape' :
            overall >= 50 ? 'Needs improvement' : 'Poor — you are likely losing customers';
        document.getElementById('auditSubVerdict').textContent = 'Mobile test powered by Google Lighthouse.';
        document.getElementById('auditTestedUrl').textContent = url;

        const grid = document.getElementById('auditCategoriesGrid');
        grid.replaceChildren();
        cats.forEach(([key, label], i) => {
            const cat = lh.categories[key];
            const sec = document.createElement('div');
            sec.className = 'audit-sec';
            const h = document.createElement('h4');
            const name = document.createElement('span');
            name.textContent = label;
            const val = document.createElement('span');
            val.className = scoreClass(scores[i]);
            val.textContent = `${scores[i]} / 100`;
            h.append(name, val);
            const ul = document.createElement('ul');
            const failing = (cat ? cat.auditRefs : [])
                .map(ref => lh.audits[ref.id])
                .filter(a => a && a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== 'informative' && a.scoreDisplayMode !== 'notApplicable')
                .slice(0, 3);
            if (!failing.length) {
                const li = document.createElement('li');
                li.textContent = 'No major issues found.';
                ul.append(li);
            }
            failing.forEach(a => {
                const li = document.createElement('li');
                li.textContent = a.title;
                ul.append(li);
            });
            sec.append(h, ul);
            grid.append(sec);
        });

        document.getElementById('auditWhatsappCta').href =
            waLink(`Hi Vivnix, my website ${url} scored ${overall}/100 in your free audit. Can you give me a quote to fix it?`);

        auditBackdrop.classList.add('open');
        auditBackdrop.setAttribute('aria-hidden', 'false');
        auditCloseBtn.focus();
    }

    if (auditForm && auditInput && auditBackdrop) {
        auditForm.addEventListener('submit', (e) => {
            e.preventDefault();
            let url = auditInput.value.trim();
            if (!url) return;
            if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
            try { new URL(url); } catch {
                auditStatus.textContent = 'Please enter a valid website address.';
                auditStatus.classList.add('error');
                return;
            }

            auditStatus.classList.remove('error');
            auditStatus.textContent = '⏳ Testing your website… this takes 20–35 seconds.';
            auditBtn.disabled = true;

            const api = new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
            api.searchParams.set('url', url);
            api.searchParams.set('strategy', 'mobile');
            ['performance', 'seo', 'accessibility', 'best-practices'].forEach(c => api.searchParams.append('category', c));
            // Without a key, requests share Google's tiny anonymous quota and fail with 429
            if (PAGESPEED_API_KEY) api.searchParams.set('key', PAGESPEED_API_KEY);

            fetch(api)
                .then(res => res.ok ? res.json() : Promise.reject(res.status))
                .then(data => {
                    auditStatus.textContent = '';
                    renderAudit(url, data.lighthouseResult);
                })
                .catch((status) => {
                    const busy = status === 429;
                    auditStatus.replaceChildren(
                        busy ? 'Our free checker is busy right now. ' : 'Could not test that site. Please check the address, or ',
                    );
                    const link = document.createElement('a');
                    link.href = waLink(`Hi Vivnix, please do a free SEO & speed audit of my website: ${url}`);
                    link.target = '_blank';
                    link.rel = 'noopener';
                    link.textContent = busy ? 'Get a free manual audit on WhatsApp →' : 'ask us on WhatsApp for a free manual audit →';
                    auditStatus.append(link);
                    auditStatus.classList.add('error');
                    if (typeof window.vivnixTrack === 'function') window.vivnixTrack('audit_error', { status: String(status) });
                })
                .finally(() => { auditBtn.disabled = false; });
        });

        if (auditCloseBtn) auditCloseBtn.addEventListener('click', closeAudit);
        auditBackdrop.addEventListener('click', (e) => { if (e.target === auditBackdrop) closeAudit(); });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && auditBackdrop.classList.contains('open')) closeAudit();
        });
    }

    /* 7. FAQ Accordion Toggle */
    const accordion = document.getElementById('faqAccordion');
    if (accordion) {
        accordion.addEventListener('click', (e) => {
            const btn = e.target.closest('.faq-question');
            if (!btn) return;
            const currentItem = btn.closest('.faq-item');
            const wasActive = currentItem.classList.contains('active');
            accordion.querySelectorAll('.faq-item').forEach(item => {
                item.classList.remove('active');
                item.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
            });
            if (!wasActive) {
                currentItem.classList.add('active');
                btn.setAttribute('aria-expanded', 'true');
            }
        });
    }

    /* 8. AI Assistant Widget Toggle & Q&A */
    const aiWidgetToggle = document.getElementById('aiWidgetToggle');
    const aiChatWindow = document.getElementById('aiChatWindow');
    const aiCloseBtn = document.getElementById('aiCloseBtn');
    const aiChatBody = document.getElementById('aiChatBody');
    const aiChatForm = document.getElementById('aiChatForm');
    const aiChatInput = document.getElementById('aiChatInput');

    const AI_ANSWERS = [
        { match: /deliver|how long|time|days/i, reply: 'Most websites are delivered in 5–7 business days once we receive your business details.' },
        { match: /domain|hosting|email/i, reply: 'Yes! A domain, SSD cloud hosting, SSL and business email are free for the first year, then renew at server cost.' },
        { match: /starter|5,?999|include|plan|price|cost/i, reply: 'The ₹12,999 Starter plan includes 3 pages, a free domain & hosting for 1 year, business email, a WhatsApp button, responsive design and 30 days of support.' }
    ];
    const AI_FALLBACK = 'Thanks for your question! Tap the WhatsApp button or message +91 98904 23661 for an instant quotation.';

    if (aiWidgetToggle && aiChatWindow && aiChatBody) {
        aiWidgetToggle.addEventListener('click', () => aiChatWindow.classList.toggle('open'));
        if (aiCloseBtn) aiCloseBtn.addEventListener('click', () => aiChatWindow.classList.remove('open'));

        function appendMessage(text, sender) {
            const msg = document.createElement('div');
            msg.className = `ai-message ${sender}`;
            msg.textContent = text;
            aiChatBody.appendChild(msg);
            aiChatBody.scrollTop = aiChatBody.scrollHeight;
        }

        function answer(question) {
            const hit = AI_ANSWERS.find(a => a.match.test(question));
            setTimeout(() => appendMessage(hit ? hit.reply : AI_FALLBACK, 'bot'), 300);
        }

        aiChatBody.querySelectorAll('.ai-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                const q = chip.getAttribute('data-query');
                appendMessage(q, 'user');
                answer(q);
            });
        });

        if (aiChatForm) {
            aiChatForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const text = (aiChatInput.value || '').trim();
                if (!text) return;
                appendMessage(text, 'user');
                aiChatInput.value = '';
                answer(text);
            });
        }
    }

    /* 9. Language Selector (English / Gujarati / Hindi) */
    const LANG = {
        en: {
            heroTag: '✨ Your Vision, Our Creation', heroTitle: 'Website Design and Development in Jamnagar, Gujarat', heroSub: 'Modern • Responsive • Affordable', heroHighlight: 'Design & Development Excellence', priceLabel: 'Start Only', ctaPrimary: '🚀 Get Started Now', ctaSecondary: 'View Pricing Plans',
            navFeatures: 'Features', navPortfolio: 'Portfolio', navPricing: 'Pricing', navAudit: 'Free SEO Check', navCalc: 'Calculator', navBlog: 'Blog', navFaq: 'FAQ', navContact: 'Get a Quote',
            tFeatures: "What's Included in Your Package", tSpeed: 'Speed & Performance Guarantee', tCalc: 'Interactive Scope & Cost Calculator', tAudit: 'Check Your Website for Free SEO & Speed', tPortfolio: 'Demo Websites — See What We Build', tPricing: 'Choose Your Perfect Plan', tFaq: 'Frequently Asked Questions',
            tQuote: 'Get a Free Quote in 2 Hours', qSub: 'Prefer not to chat right now? Leave your details and we will call or WhatsApp you within 2 working hours.', qName: 'Your name', qPhone: 'Mobile number', qBiz: 'Business type', qMsg: 'What do you need? (optional)', qSubmit: 'Request My Free Quote'
        },
        gu: {
            heroTag: '✨ તમારું વિઝન, અમારું સર્જન', heroTitle: 'જામનગર, ગુજરાતમાં વેબસાઇટ ડિઝાઇન અને ડેવલપમેન્ટ', heroSub: 'આધુનિક • રિસ્પોન્સિવ • સસ્તું', heroHighlight: 'ડિઝાઇન અને ડેવલપમેન્ટમાં શ્રેષ્ઠતા', priceLabel: 'માત્ર', ctaPrimary: '🚀 હમણાં શરૂ કરો', ctaSecondary: 'પ્રાઇસિંગ પ્લાન જુઓ',
            navFeatures: 'સુવિધાઓ', navPortfolio: 'પોર્ટફોલિયો', navPricing: 'કિંમત', navAudit: 'ફ્રી SEO ચેક', navCalc: 'કેલ્ક્યુલેટર', navBlog: 'બ્લોગ', navFaq: 'પ્રશ્નો', navContact: 'ક્વોટ મેળવો',
            tFeatures: 'તમારા પેકેજમાં શું શામેલ છે', tSpeed: 'સ્પીડ અને પરફોર્મન્સની ગેરંટી', tCalc: 'ઇન્ટરેક્ટિવ ખર્ચ કેલ્ક્યુલેટર', tAudit: 'તમારી વેબસાઇટનું ફ્રી SEO અને સ્પીડ ચેક કરો', tPortfolio: 'ડેમો વેબસાઇટ્સ — અમે શું બનાવીએ છીએ તે જુઓ', tPricing: 'તમારો યોગ્ય પ્લાન પસંદ કરો', tFaq: 'વારંવાર પૂછાતા પ્રશ્નો',
            tQuote: '2 કલાકમાં ફ્રી ક્વોટ મેળવો', qSub: 'અત્યારે ચેટ નથી કરવી? તમારી વિગતો આપો, અમે 2 કામકાજના કલાકમાં કૉલ અથવા WhatsApp કરીશું.', qName: 'તમારું નામ', qPhone: 'મોબાઇલ નંબર', qBiz: 'બિઝનેસનો પ્રકાર', qMsg: 'તમને શું જોઈએ છે? (વૈકલ્પિક)', qSubmit: 'મારો ફ્રી ક્વોટ મોકલો'
        },
        hi: {
            heroTag: '✨ आपका विज़न, हमारी रचना', heroTitle: 'जामनगर, गुजरात में वेबसाइट डिज़ाइन और डेवलपमेंट', heroSub: 'आधुनिक • रिस्पॉन्सिव • किफ़ायती', heroHighlight: 'डिज़ाइन और डेवलपमेंट में उत्कृष्टता', priceLabel: 'सिर्फ़', ctaPrimary: '🚀 अभी शुरू करें', ctaSecondary: 'प्राइसिंग प्लान देखें',
            navFeatures: 'सुविधाएँ', navPortfolio: 'पोर्टफोलियो', navPricing: 'कीमत', navAudit: 'फ्री SEO चेक', navCalc: 'कैलकुलेटर', navBlog: 'ब्लॉग', navFaq: 'सवाल-जवाब', navContact: 'कोटेशन पाएँ',
            tFeatures: 'आपके पैकेज में क्या शामिल है', tSpeed: 'स्पीड और परफ़ॉर्मेंस की गारंटी', tCalc: 'इंटरैक्टिव लागत कैलकुलेटर', tAudit: 'अपनी वेबसाइट का फ्री SEO और स्पीड चेक करें', tPortfolio: 'डेमो वेबसाइट — देखें हम क्या बनाते हैं', tPricing: 'अपना सही प्लान चुनें', tFaq: 'अक्सर पूछे जाने वाले सवाल',
            tQuote: '2 घंटे में फ्री कोटेशन पाएँ', qSub: 'अभी चैट नहीं करना? अपनी जानकारी दें, हम 2 कार्य-घंटों में कॉल या WhatsApp करेंगे।', qName: 'आपका नाम', qPhone: 'मोबाइल नंबर', qBiz: 'बिज़नेस का प्रकार', qMsg: 'आपको क्या चाहिए? (वैकल्पिक)', qSubmit: 'मेरा फ्री कोटेशन भेजें'
        }
    };
    const langSelect = document.getElementById('langSelect');

    function applyLanguage(code) {
        const dict = LANG[code] || LANG.en;
        document.querySelectorAll('[data-lang-key]').forEach(el => {
            const text = dict[el.dataset.langKey];
            if (!text) return;
            el.textContent = text;
        });
        document.querySelectorAll('[data-lang-placeholder]').forEach(el => {
            const text = dict[el.dataset.langPlaceholder];
            if (text) el.placeholder = text;
        });
        document.documentElement.lang = code;
        try { localStorage.setItem('vivnix-lang', code); } catch {}
    }

    if (langSelect) {
        let saved = 'en';
        try { saved = localStorage.getItem('vivnix-lang') || 'en'; } catch {}
        if (LANG[saved] && saved !== 'en') {
            langSelect.value = saved;
            applyLanguage(saved);
        }
        langSelect.addEventListener('change', () => applyLanguage(langSelect.value));
    }

    /* 10. Dynamic Copyright Year & Smooth Scrolling */
    const yearElement = document.getElementById('current-year');
    if (yearElement) yearElement.textContent = new Date().getFullYear();

    document.querySelectorAll('a[href^="#"]').forEach(link => {
        link.addEventListener('click', e => {
            const targetId = link.getAttribute('href');
            if (targetId === '#') {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                e.preventDefault();
                targetElement.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });

});

/* Festival offer overlay: loads separately. Remove this block to switch it off. See festival-wrapper/README.md */
(function () {
    try {
        var s = document.createElement('script');
        s.src = '/festival-wrapper/festival-wrapper.js?v=2';
        s.defer = true;
        document.head.appendChild(s);
    } catch (e) { /* the offer is optional; never break the site */ }
})();
