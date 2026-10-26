/* Diwali offer on the homepage package prices.
 * The HTML keeps the normal prices. While the offer is running, this strikes out each
 * package's price and shows the discounted price under it. After the offer ends, nothing changes on the page.
 */
(function () {
    'use strict';

    var OFFER_START = Date.parse('2026-10-25T00:00:00+05:30');
    var OFFER_END = Date.parse('2026-11-08T23:59:59+05:30');
    var PERCENT = 20;

    if (Date.now() < OFFER_START || Date.now() > OFFER_END) return;

    function formatINR(n) {
        return '₹' + n.toLocaleString('en-IN');
    }

    var prices = document.querySelectorAll('.pricing-card .price');
    Array.prototype.forEach.call(prices, function (price) {
        var amount = parseInt(price.textContent.replace(/\D/g, ''), 10);
        if (!amount) return;

        var discounted = Math.round(amount * (100 - PERCENT) / 100);

        price.classList.add('diwali-struck');

        var offer = document.createElement('div');
        offer.className = 'diwali-offer';

        var badge = document.createElement('span');
        badge.className = 'diwali-offer-badge';
        badge.textContent = 'Diwali ' + PERCENT + '% OFF';

        var now = document.createElement('div');
        now.className = 'diwali-offer-price';
        now.textContent = formatINR(discounted);

        offer.appendChild(badge);
        offer.appendChild(now);
        price.insertAdjacentElement('afterend', offer);
    });
})();
