# Hero Campaign Carousel

The homepage hero's right-hand image slider can show festival campaigns instead. Each campaign has a desktop image and a mobile image, a headline, a discount badge and a button. If no campaign is live, the original slider stays exactly as it was.

## Files

| File | Goes to the server? | Purpose |
|---|---|---|
| `carousel.js` | Yes | Reads `campaigns.json`, validates it, and builds the carousel. |
| `carousel.css` | Yes | Styles. Every class starts with `vivnix-carousel-`. |
| `campaigns.json` | Yes | The campaigns and the settings. |
| `images/` | Yes | Campaign images, written by the admin. Empty for now. |
| `admin/index.html` | **No** (excluded in `.gitignore`) | Local admin for editing campaigns and saving them to this folder. |
| `README.md` | No | This file. |

The homepage loads `carousel.css` and `carousel.js` (see the two lines marked "carousel" in `index.html`). The festival pop-up checks for the carousel and stays hidden when the carousel is already showing the same campaign.

## How a campaign is shown

A campaign appears on the website only when **all** of these are true:
1. `status` is `published`.
2. `enabled` is `true`.
3. The current time is inside its dates: from `startAt` (if set) until `endAt`.

Times are India time (`+05:30`). `startAt` is included and `endAt` is excluded, so a campaign ending `2026-11-08T23:59:59+05:30` is live until that moment.

Visitors can close the banner with the × button in its top-right corner. The original hero comes back and stays hidden for the rest of that browser session (closed in one tab, it stays closed in that tab). A new campaign ID shows the banner again.

Campaigns are shown in `sortOrder` order. Images: the desktop image is used on screens wider than 767px and the mobile image below that. If only one image is set, it is used for both. If neither is set, the slide shows the text on a plain background.

## Campaign fields

| Field | Rule |
|---|---|
| `id` | Lowercase letters, numbers and hyphens, up to 60 characters. Must be unique. |
| `festivalName` | Required, up to 60 characters. |
| `headline` | Required, up to 90 characters. |
| `description` | Optional, up to 200 characters. |
| `ctaText` | Required, up to 30 characters. |
| `ctaUrl` | Must start with `https://` and be on `vivnix.in`, `www.vivnix.in` or `wa.me`, or be a site path such as `/#pricing`. |
| `discountType` | `percentage`, `fixed` or `none`. |
| `discountValue` | Above 0. Percentages up to 90. |
| `startAt` / `endAt` | ISO dates with `+05:30`. `endAt` is required and must be after `startAt`. |
| `desktopImage` / `mobileImage` | Paths under `/campaign-carousel/images/` or `/img/`, ending in `.webp`, `.jpg`, `.jpeg` or `.png`. |
| `status` | `draft` (never shown) or `published`. |
| `enabled` | `true` or `false`. Switch off to hide a published campaign immediately. |
| `sortOrder` | Order in the carousel. Lower numbers come first. |
| `textMode` | `live` (default): the headline, description and button are real text over the image. `image-only`: the image already has its text, so the whole banner is the link. |
| `textAlign` | `left` (default) or `center`. Used with `live` text. |
| `textColor` | `#rrggbb`. Text colour for `live` text. |
| `overlayStrength` | 0 to 0.9. How dark the shading behind `live` text is. |

## Layout

`settings.layout` decides where the carousel goes:
- `full` (default): a full-width banner above the homepage hero. The hero is hidden from view while a campaign is live, but stays in the page for search engines and screen readers. When no campaign is live, the original hero shows.
- `side`: the original right-hand position, replacing the hero's image slider.

The admin page's **Homepage layout** box sets this for all campaigns.

Images for `full` are cropped to a wide banner on desktop (about 1842×1366 for the Diwali artwork, shown at 66% of the screen height) and a 4:5 frame on phones.

Invalid campaigns are skipped on the website and logged to the browser console. The admin shows every error before you can publish.

## Using the admin

1. Open a terminal in `C:\sumit\ProjectWebsite\Live` and run `python -m http.server 5500 --bind 127.0.0.1`. Leave it running.
2. In Chrome or Edge, open `http://127.0.0.1:5500/campaign-carousel/admin/index.html`.
3. Click **Choose campaign folder** and select the `campaign-carousel` folder. Chrome and Edge ask for permission the first time. Other browsers can't write to folders, so use **Download files** instead and move the files into place yourself.
4. Choose a campaign from the list, or click **New campaign** or **Duplicate**.
5. Fill in the fields. The preview on the page shows the desktop and mobile layouts as you type.
6. Pick the desktop and mobile images. The preview uses them straight away.
7. Click **Save as draft** or **Publish**. Publishing needs at least one image and no errors.
8. Click **Save to disk**. This writes `campaigns.json` and copies any new images into `images/`. The status line says "not on the website yet" until you commit and deploy.

The list shows each campaign's status:
- **Live**: published, switched on and inside its dates.
- **Draft**: not shown anywhere.
- **Scheduled**: published, but the start date is in the future.
- **Expired**: the end date has passed.
- **Switched off**: published, but disabled.

## Publishing to the live site

1. Commit the changes in Git (`campaign-carousel/campaigns.json` and any new files in `campaign-carousel/images/`).
2. Push the commit to the repository.
3. In cPanel, open **Git Version Control**, select the repository, and click **Deploy HEAD Commit**.
4. Run `node festival-wrapper/check-deploy.mjs https://vivnix.in` to check the festival files. Then open the homepage in a private window.

The deploy file copies `carousel.js`, `carousel.css`, `campaigns.json` and the `images/` folder. It never copies the admin page.

## Creating the next festival campaign

1. Open the admin and click **Duplicate** on the last campaign. The copy starts as a draft, switched off.
2. Change the ID (for example `dussehra-2026`), festival name, headline, description, discount, button and dates.
3. Choose the new desktop and mobile images.
4. Click **Publish**, then **Save to disk**, then commit and deploy.

## Replacing an image

Pick the new file in the admin, then **Publish** (or **Save as draft**) and **Save to disk**. The admin gives each new image a new file name, so visitors' browsers won't keep the old one. Old image files stay in `images/` until you delete them by hand.

## Disabling a campaign immediately

Open the campaign in the admin, untick **Switched on**, and click **Publish**. Then **Save to disk**, commit and deploy. Visitors see the change after the deploy. If you need it gone straight away, also set its `status` to `draft`.

## Rolling back

| Goal | Action |
|---|---|
| Hide one campaign | Switch it off or set it to `draft` (see above), then deploy. |
| Hide the whole carousel | Set every campaign to `draft` and deploy. The original hero slider comes back. |
| Remove the feature | Remove the two "carousel" lines from `index.html`, then `git revert` the commit and deploy. |

## Preview on your own computer

Add `?campaignPreview=1` to the homepage address on `127.0.0.1` or `localhost` to see every **switched-on** campaign, including drafts and ones outside their dates. This never works on the live site. Example: `http://127.0.0.1:5500/?campaignPreview=1`.

## Limits and notes

- Saving to disk needs Chrome or Edge on your own computer. Nothing is saved over the internet, so the admin can't be used from a phone.
- Deploying copies files but doesn't delete files you've removed. Delete old images by hand if you want them gone.
- The campaign images in `images/` are not converted to WebP automatically. Convert them to WebP before adding them (about 2400×900 for desktop and 1080×1350 for mobile).
- The campaign currently in `campaigns.json` is the Diwali 2026 campaign as a **draft**, so the live homepage still shows the original slider. It uses placeholder photos until the real images are added.
- The homepage text overflows sideways on very narrow phones (about 320px). This was already the case before the carousel, and it's in the hero text rather than the carousel.
