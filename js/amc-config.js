/* ==========================================================================
   Vivnix Website AMC - public pricing & scope configuration
   --------------------------------------------------------------------------
   SINGLE SOURCE for the /website-amc/ page. Edit prices, tax and inclusions
   here only - the page renders everything from this object.

   Contains customer-facing data only. Internal cost estimates and vendor
   scores live in /AMC/ (never uploaded). Prices here must match the approved
   prices in AMC/amc-approved-config.json (a test checks this).

   Rules:
   - A price of null means "not approved" -> the page shows "Request a Quote".
   - Do not add a discount unless it is approved; leave discounts empty.
   - Savings are only shown when both compared prices are set.
   ========================================================================== */

window.VIVNIX_AMC_CONFIG = {
    // Country code + digits only (no +, spaces or dashes)
    WHATSAPP_NUMBER: '919890423661',

    currency: 'INR',
    effectiveDate: '2026-10-24',
    approval: 'All prices approved by Vivnix owner on 24 Oct 2026 (quarterly = yearly/4 + 1,000; half-yearly = yearly/2 + 500).',

    tax: {
        name: 'GST',
        treatment: 'exclusive',      // 'exclusive' | 'inclusive' | 'none'
        ratePercent: null            // set once GST registration is confirmed, e.g. 18
    },

    periods: {
        quarterly:  { label: 'Quarterly',   months: 3,  billing: 'every 3 months' },
        halfYearly: { label: 'Half-Yearly', months: 6,  billing: 'every 6 months' },
        yearly:     { label: 'Yearly',      months: 12, billing: 'every 12 months' }
    },
    defaultPeriod: 'yearly',

    // Customer-facing service list (from the AMC costing workbook, Inclusion rows).
    services: {
        'cms-updates':     { label: 'WordPress / CMS core, theme & plugin updates', frequency: 'Monthly' },
        'backups':         { label: 'Automated daily backups',                       frequency: 'Daily' },
        'recovery-tests':  { label: 'Backup recovery testing',                       frequency: 'Periodic' },
        'security':        { label: 'Security monitoring & malware scanning',        frequency: 'Continuous' },
        'uptime':          { label: 'Uptime & performance monitoring with downtime alerts', frequency: 'Continuous' },
        'content-updates': { label: 'Minor text & image updates',                    frequency: 'Monthly (limit set in your agreement)' },
        'db-links':        { label: 'Database optimisation & broken-link fixes',     frequency: 'Quarterly' },
        'support':         { label: 'Bug fixes & technical support',                 frequency: 'On request' }
    },

    tiers: {
        standard: {
            label: 'Standard AMC',
            tagline: 'Essential care to keep your website updated, backed up and secure.',
            prices: { quarterly: 4750, halfYearly: 8000, yearly: 15000 },
            discounts: {},
            services: ['cms-updates', 'backups', 'security', 'uptime', 'support']
        },
        premium: {
            label: 'Premium AMC',
            tagline: 'Complete care including content updates, recovery testing and optimisation.',
            highlight: true,
            prices: { quarterly: 7250, halfYearly: 13000, yearly: 25000 },
            discounts: {},
            services: ['cms-updates', 'backups', 'recovery-tests', 'security', 'uptime', 'content-updates', 'db-links', 'support']
        }
    },

    // Never included in the AMC fee; quoted separately when needed.
    exclusions: [
        { label: 'Domain name renewal', note: 'Billed at actual cost' },
        { label: 'Website hosting charges', note: 'Billed at actual cost unless agreed otherwise' },
        { label: 'Paid third-party plugin / theme licences', note: 'Paid directly to the vendor' },
        { label: 'Major redesigns or new theme development', note: 'Quoted as a separate project' },
        { label: 'Payment gateway / custom API or portal development', note: 'Quoted as a separate project' },
        { label: 'SEO audits & content marketing', note: 'Available as a separate service' }
    ]
};
