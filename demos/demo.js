/* ==========================================================================
   Vivnix Demo Websites — shared script
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

    /* Mobile menu */
    const menuBtn = document.querySelector('.d-menu-btn');
    const nav = document.querySelector('.d-nav');
    if (menuBtn && nav) {
        menuBtn.addEventListener('click', () => {
            const open = nav.classList.toggle('open');
            menuBtn.setAttribute('aria-expanded', String(open));
        });
        nav.addEventListener('click', (e) => {
            if (e.target.closest('a')) nav.classList.remove('open');
        });
    }

    /* Category filter tabs */
    const tabs = document.querySelectorAll('.d-tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const filter = tab.dataset.filter;
            tabs.forEach(t => t.classList.toggle('active', t === tab));
            document.querySelectorAll('[data-category]').forEach(card => {
                card.classList.toggle('is-hidden', filter !== 'all' && card.dataset.category !== filter);
            });
        });
    });

    /* Demo enquiry forms: send the details to WhatsApp */
    document.querySelectorAll('form[data-wa]').forEach(form => {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const lines = [form.dataset.waTitle || 'New enquiry'];
            new FormData(form).forEach((value, key) => {
                if (String(value).trim()) lines.push(`${key}: ${value}`);
            });
            const url = `https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(lines.join('\n'))}`;
            window.open(url, '_blank', 'noopener');
        });
    });

    /* Scrolling price ticker (gold rates, membership plans, ...) */
    document.querySelectorAll('.d-ticker').forEach(ticker => {
        const list = ticker.querySelector('.d-ticker-list');
        if (!list) return;
        // Duplicate the items once so the CSS loop (translateX -50%) is seamless
        Array.from(list.children).forEach(li => {
            const clone = li.cloneNode(true);
            clone.setAttribute('aria-hidden', 'true');
            list.appendChild(clone);
        });
        const time = ticker.querySelector('[data-ticker-time]');
        if (time) {
            const now = new Date();
            time.textContent = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
            time.dateTime = now.toISOString();
        }
        const btn = ticker.querySelector('.d-ticker-btn');
        if (btn) {
            btn.addEventListener('click', () => {
                const paused = ticker.classList.toggle('is-paused');
                btn.setAttribute('aria-pressed', String(paused));
                btn.setAttribute('aria-label', paused ? 'Resume scrolling' : 'Pause scrolling');
                btn.textContent = paused ? '▶' : '❚❚';
            });
        }
    });
    document.addEventListener('visibilitychange', () => {
        document.querySelectorAll('.d-ticker').forEach(t => t.classList.toggle('is-hidden-tab', document.hidden));
    });

    /* Footer year */
    document.querySelectorAll('.d-year').forEach(el => { el.textContent = new Date().getFullYear(); });
});
