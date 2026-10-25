/* ==========================================================================
   Vivnix Website AMC page - pricing selector, plan rendering & WhatsApp enquiry
   Reads everything from window.VIVNIX_AMC_CONFIG (js/amc-config.js).
   Pure helpers are exposed on window.VivnixAMC for testing.
   ========================================================================== */

(function () {
    const CFG = window.VIVNIX_AMC_CONFIG;

    /* ---------------- Pure helpers ---------------- */

    const formatINR = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

    function priceFor(tierKey, periodKey, cfg = CFG) {
        const tier = cfg.tiers[tierKey];
        const period = cfg.periods[periodKey];
        if (!tier || !period) throw new Error(`Unknown plan "${tierKey}" or period "${periodKey}"`);
        const amount = tier.prices[periodKey];
        const result = {
            tier: tierKey, tierLabel: tier.label,
            period: periodKey, periodLabel: period.label, billing: period.billing,
            available: typeof amount === 'number' && amount > 0,
            amount: null, monthlyEquivalent: null, savings: null, discountPercent: null
        };
        if (!result.available) return result;

        const discount = tier.discounts && tier.discounts[periodKey];
        result.discountPercent = typeof discount === 'number' && discount > 0 ? discount : null;
        result.amount = result.discountPercent ? amount * (1 - result.discountPercent / 100) : amount;
        if (period.months > 1) result.monthlyEquivalent = result.amount / period.months;

        // Savings vs paying quarterly for the same months - only if both prices are approved
        const base = tier.prices.quarterly;
        if (periodKey !== 'quarterly' && typeof base === 'number' && base > 0) {
            const comparable = base * (period.months / cfg.periods.quarterly.months);
            if (comparable > result.amount) result.savings = comparable - result.amount;
        }
        return result;
    }

    function taxLabel(cfg = CFG) {
        const t = cfg.tax || {};
        if (t.treatment === 'none') return 'No tax applicable';
        if (t.treatment === 'inclusive') return `Inclusive of ${t.name}${t.ratePercent ? ` (${t.ratePercent}%)` : ''}`;
        return t.ratePercent ? `+ ${t.ratePercent}% ${t.name}` : `+ ${t.name} as applicable`;
    }

    function normaliseUrl(raw) {
        let v = String(raw || '').trim();
        if (!v) return '';
        if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
        try {
            const u = new URL(v);
            if (!u.hostname.includes('.')) return null;
            return u.href;
        } catch (e) {
            return null;
        }
    }

    function validate(data) {
        const errors = {};
        if (!String(data.name || '').trim()) errors.name = 'Please enter your name.';
        if (!String(data.website || '').trim()) errors.website = 'Please enter your website address.';
        else if (normaliseUrl(data.website) === null) errors.website = 'Please enter a valid website address, e.g. yourbusiness.com';
        const contact = String(data.contact || '').trim();
        if (contact && !/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(contact) && !/^[+\d][\d\s-]{8,14}$/.test(contact)) {
            errors.contact = 'Enter a valid email or phone number, or leave this blank.';
        }
        if (!CFG.tiers[data.plan]) errors.plan = 'Please choose a plan.';
        if (!CFG.periods[data.period]) errors.period = 'Please choose a billing period.';
        return errors;
    }

    function buildMessage(data, cfg = CFG) {
        const p = priceFor(data.plan, data.period, cfg);
        const lines = ['Hello Vivnix, I am interested in your Website AMC.', ''];
        lines.push(`Name: ${String(data.name).trim()}`);
        if (String(data.business || '').trim()) lines.push(`Business name: ${String(data.business).trim()}`);
        lines.push(`Website URL: ${normaliseUrl(data.website) || String(data.website).trim()}`);
        if (String(data.contact || '').trim()) lines.push(`Email / phone: ${String(data.contact).trim()}`);
        lines.push(`Selected plan: ${p.tierLabel}`);
        lines.push(`Billing period: ${p.periodLabel} (billed ${p.billing})`);
        lines.push(p.available
            ? `Listed price: ${formatINR(p.amount)} per ${p.period === 'yearly' ? 'year' : p.periodLabel.toLowerCase() + ' period'} (${taxLabel(cfg)})`
            : 'Price: please share a quote for this billing period');
        if (String(data.notes || '').trim()) {
            lines.push('', `Additional requirements: ${String(data.notes).trim()}`);
        }
        lines.push('', 'Please share the detailed scope, exclusions, payment terms and AMC agreement.', '', 'Thank you.');
        return lines.join('\n');
    }

    function buildWaUrl(message, cfg = CFG) {
        const number = String(cfg.WHATSAPP_NUMBER || '');
        if (!/^\d{10,15}$/.test(number)) {
            throw new Error('WhatsApp number is not configured. Set WHATSAPP_NUMBER in js/amc-config.js (country code + digits only).');
        }
        return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
    }

    function openWhatsApp(url) {
        const win = window.open(url, '_blank', 'noopener');
        if (!win) window.location.href = url; // pop-up blocked / in-app browsers
    }

    window.VivnixAMC = { priceFor, taxLabel, normaliseUrl, validate, buildMessage, buildWaUrl, formatINR };

    /* ---------------- DOM wiring ---------------- */
    if (typeof document === 'undefined' || !document.getElementById('amcPlans')) return;

    const state = { period: CFG.defaultPeriod };
    const track = (name, params) => { if (typeof window.vivnixTrack === 'function') window.vivnixTrack(name, params); };
    const $ = (sel, root = document) => root.querySelector(sel);

    function renderCards() {
        document.querySelectorAll('[data-tier-card]').forEach(card => {
            const key = card.dataset.tierCard;
            const p = priceFor(key, state.period);
            $('[data-price]', card).textContent = p.available ? formatINR(p.amount) : 'Request a Quote';
            $('[data-price]', card).classList.toggle('is-quote', !p.available);
            $('[data-period-label]', card).textContent = p.available
                ? `per ${state.period === 'yearly' ? 'year' : p.periodLabel.toLowerCase() + ' period'} · billed ${p.billing}`
                : `${p.periodLabel} billing · price on request`;
            $('[data-monthly]', card).textContent = p.available && p.monthlyEquivalent
                ? `Works out to ${formatINR(p.monthlyEquivalent)}/month equivalent` : '';
            $('[data-tax]', card).textContent = p.available ? taxLabel() : '';
            const sv = $('[data-savings]', card);
            sv.textContent = p.savings ? `Save ${formatINR(p.savings)} vs quarterly billing` : '';
            sv.hidden = !p.savings;
            $('[data-choose-plan]', card).textContent = p.available
                ? `Choose ${p.tierLabel}` : `Request ${p.periodLabel} Quote`;
        });
        const periodSelect = $('#amcPeriodField');
        if (periodSelect) periodSelect.value = state.period;
        document.querySelectorAll('[data-current-period]').forEach(el => { el.textContent = CFG.periods[state.period].label; });
    }

    function renderServices() {
        document.querySelectorAll('[data-tier-card]').forEach(card => {
            const tier = CFG.tiers[card.dataset.tierCard];
            const ul = $('[data-services]', card);
            ul.replaceChildren();
            tier.services.forEach(id => {
                const li = document.createElement('li');
                li.textContent = CFG.services[id].label;
                ul.append(li);
            });
        });
        const tbody = $('#amcCompare');
        if (tbody) {
            tbody.replaceChildren();
            Object.entries(CFG.services).forEach(([id, s]) => {
                const tr = document.createElement('tr');
                const th = document.createElement('th');
                th.scope = 'row';
                th.textContent = s.label;
                const freq = document.createElement('td');
                freq.textContent = s.frequency;
                tr.append(th, freq);
                ['standard', 'premium'].forEach(k => {
                    const td = document.createElement('td');
                    const yes = CFG.tiers[k].services.includes(id);
                    td.className = yes ? 'is-yes' : 'is-no';
                    td.textContent = yes ? '✓' : '—';
                    td.setAttribute('aria-label', yes ? `Included in ${CFG.tiers[k].label}` : `Not included in ${CFG.tiers[k].label}`);
                    tr.append(td);
                });
                tbody.append(tr);
            });
        }
        const ex = $('#amcExclusions');
        if (ex) {
            ex.replaceChildren();
            CFG.exclusions.forEach(e => {
                const li = document.createElement('li');
                const strong = document.createElement('strong');
                strong.textContent = e.label;
                li.append(strong, ` — ${e.note}`);
                ex.append(li);
            });
        }
        const taxNote = $('#amcTaxNote');
        if (taxNote) taxNote.textContent = `Prices shown are ${CFG.tax.treatment === 'inclusive' ? 'inclusive' : 'exclusive'} of ${CFG.tax.name}. Effective ${new Date(CFG.effectiveDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}.`;
    }

    // Billing-period selector (radio group)
    document.querySelectorAll('input[name="amc-period"]').forEach(r => {
        r.checked = r.value === state.period;
        r.addEventListener('change', () => {
            if (!r.checked) return;
            state.period = r.value;
            renderCards();
            track('amc_period_change', { period: state.period });
        });
    });

    // "Choose plan" buttons -> pre-fill form and scroll to it
    document.querySelectorAll('[data-choose-plan]').forEach(btn => {
        btn.addEventListener('click', () => {
            const plan = btn.closest('[data-tier-card]').dataset.tierCard;
            $('#amcPlanField').value = plan;
            $('#amcPeriodField').value = state.period;
            $('#amcEnquiry').scrollIntoView({ behavior: 'smooth', block: 'start' });
            setTimeout(() => $('#amcName').focus({ preventScroll: true }), 400);
            track('amc_plan_select', { plan, period: state.period });
        });
    });

    // Form period select keeps the cards in sync
    $('#amcPeriodField').addEventListener('change', (e) => {
        state.period = e.target.value;
        document.querySelectorAll('input[name="amc-period"]').forEach(r => { r.checked = r.value === state.period; });
        renderCards();
    });

    // Enquiry form -> WhatsApp
    const form = $('#amcForm');
    const status = $('#amcFormStatus');
    function showErrors(errors) {
        form.querySelectorAll('[data-error-for]').forEach(el => {
            const key = el.dataset.errorFor;
            el.textContent = errors[key] || '';
            const input = form.elements[key];
            if (input) {
                input.setAttribute('aria-invalid', errors[key] ? 'true' : 'false');
            }
        });
    }
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(form).entries());
        const errors = validate(data);
        showErrors(errors);
        status.className = 'amc-status';
        if (Object.keys(errors).length) {
            status.textContent = 'Please correct the highlighted fields.';
            status.classList.add('is-error');
            const first = form.querySelector('[aria-invalid="true"]');
            if (first) first.focus();
            return;
        }
        let url;
        try {
            url = buildWaUrl(buildMessage(data));
        } catch (err) {
            status.textContent = err.message.replace(' Set WHATSAPP_NUMBER in js/amc-config.js (country code + digits only).', ' Please call us on the number below instead.');
            status.classList.add('is-error');
            console.error(err);
            return;
        }
        track('whatsapp_click', { link_location: 'amc_form', link_text: `${data.plan} ${data.period}` });
        track('generate_lead', { form_name: 'AMC WhatsApp enquiry', plan: data.plan, period: data.period });
        status.textContent = 'Opening WhatsApp… Your message is ready — just tap Send in WhatsApp.';
        status.classList.add('is-ok');
        openWhatsApp(url);
    });

    // Quick CTA buttons (hero / final CTA) -> short message with current period
    document.querySelectorAll('[data-wa-cta]').forEach(a => {
        a.addEventListener('click', (e) => {
            e.preventDefault();
            const period = CFG.periods[state.period].label;
            const msg = `Hello Vivnix, I'd like a quote for your Website AMC (${period} billing). Please share the plans, scope and pricing.`;
            try {
                openWhatsApp(buildWaUrl(msg));
            } catch (err) {
                alert('WhatsApp is not available right now. Please call us on +91 98904 23661.');
            }
        });
    });

    renderServices();
    renderCards();
})();
