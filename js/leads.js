/* ==========================================================================
   Vivnix Lead Capture — quote form, SEO report request & exit-intent offer
   --------------------------------------------------------------------------
   Form submissions are emailed via FormSubmit (https://formsubmit.co).
   The FIRST submission sends an activation email to LEAD_EMAIL — click the
   link in it once, and every lead after that arrives in the inbox.
   ========================================================================== */

(function () {
    const LEAD_EMAIL = 'vivnix.in@gmail.com';
    const ENDPOINT = `https://formsubmit.co/ajax/${LEAD_EMAIL}`;
    const WHATSAPP = '919890423661';

    function track(name, params) {
        if (typeof window.vivnixTrack === 'function') window.vivnixTrack(name, params);
    }

    function setStatus(form, text, type) {
        const el = form.querySelector('.lead-status');
        if (!el) return;
        el.textContent = text;
        el.className = `lead-status ${type || ''}`;
    }

    /* Fill hidden fields that depend on the page state (e.g. SEO audit score) */
    function enrich(form) {
        const score = document.getElementById('auditOverallScore');
        const url = document.getElementById('auditTestedUrl');
        const scoreField = form.querySelector('[name="Audit score"]');
        const urlField = form.querySelector('[name="Website tested"]');
        if (scoreField && score) scoreField.value = score.textContent;
        if (urlField && url) urlField.value = url.textContent;
    }

    async function submitLead(form) {
        const phone = form.querySelector('[name="Phone"]');
        if (phone && !/^[+\d][\d\s-]{8,14}$/.test(phone.value.trim())) {
            setStatus(form, 'Please enter a valid mobile number.', 'error');
            phone.focus();
            return;
        }
        enrich(form);
        const btn = form.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        setStatus(form, 'Sending…');

        const data = Object.fromEntries(new FormData(form).entries());
        data._subject = `New Vivnix lead: ${form.dataset.lead}`;
        data._template = 'table';
        data['Page'] = location.href;

        try {
            const res = await fetch(ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify(data)
            });
            if (!res.ok) throw new Error(res.status);
            track('generate_lead', { form_name: form.dataset.lead, page_path: location.pathname });
            form.reset();
            setStatus(form, form.dataset.success || '✅ Thank you! We will contact you within 2 working hours.', 'success');
        } catch {
            // Fall back to WhatsApp so the lead is never lost
            const lines = [`Hi Vivnix — ${form.dataset.lead}`];
            Object.entries(data).forEach(([k, v]) => { if (!k.startsWith('_') && v) lines.push(`${k}: ${v}`); });
            setStatus(form, 'Could not send — opening WhatsApp instead…', 'error');
            window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
        } finally {
            if (btn) btn.disabled = false;
        }
    }

    document.addEventListener('submit', (e) => {
        const form = e.target.closest('form[data-lead]');
        if (!form) return;
        e.preventDefault();
        if (form.querySelector('[name="_honey"]')?.value) return; // spam bot
        submitLead(form);
    });

    /* ---------- Exit-intent offer (desktop: mouse leaves top; mobile: after 45s) ---------- */
    const exitModal = document.getElementById('exitModal');
    if (!exitModal) return;

    let shown = false;
    try { shown = sessionStorage.getItem('vivnix-exit-shown') === '1'; } catch {}
    const startedAt = Date.now();

    function openExit() {
        if (shown) return;
        const auditOpen = document.querySelector('.audit-modal-backdrop.open');
        if (auditOpen) return;
        /* the festival offer is also a pop-up: never stack two, and don't retry later */
        if (document.querySelector('.vivnix-festival-backdrop')) return;
        shown = true;
        try { sessionStorage.setItem('vivnix-exit-shown', '1'); } catch {}
        exitModal.classList.add('open');
        exitModal.setAttribute('aria-hidden', 'false');
        const first = exitModal.querySelector('input');
        if (first) first.focus();
        track('exit_offer_shown', {});
    }
    function closeExit() {
        exitModal.classList.remove('open');
        exitModal.setAttribute('aria-hidden', 'true');
    }

    document.addEventListener('mouseout', (e) => {
        if (!e.relatedTarget && e.clientY <= 0 && Date.now() - startedAt > 10000) openExit();
    });
    if (window.matchMedia('(pointer: coarse)').matches) {
        setTimeout(openExit, 45000);
    }
    exitModal.addEventListener('click', (e) => {
        if (e.target === exitModal || e.target.closest('[data-close-exit]')) closeExit();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && exitModal.classList.contains('open')) closeExit();
    });
})();
