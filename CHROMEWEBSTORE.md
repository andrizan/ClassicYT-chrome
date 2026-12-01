# Chrome Web Store Listing — ClassicYT

> Last Updated: 2026-12-01

Everything the Chrome Web Store Developer Dashboard asks for, ready to copy. This file is not part of the package.

## Store Listing

**Extension Name**
ClassicYT

**Short Description** (from `_locales/en/messages.json`, max 132 characters)
Replicate old YouTube look and features within the modern layout!

**Detailed Description**
```
ClassicYT brings the look and feel of the classic YouTube layout back to the modern YouTube site.

What it can do:
• smaller video player and the old video page layout, with views, likes bar and channel info arranged like before
• classic logos (2005 to 2017), favicons and the old filled icons
• old likes/dislikes icons, green/red likes bar and precise like counts (works together with Return YouTube Dislike)
• limit comments and related videos to 20 with a "Show more" button instead of infinite scrolling
• the autoplay toggle back in the related videos column
• hide Shorts, end screens, the AI summary, surveys, hashtags, chapters and many other elements
• choose how many video thumbnails are shown per row
• export and import your settings
• settings in English and Bahasa Indonesia

How to use it:
1. Open YouTube; the classic layout is applied right away.
2. Click the ClassicYT icon next to the address bar to turn individual changes on or off.
3. Most settings take effect after reloading the page.

Privacy: ClassicYT only runs on youtube.com. It does not collect, send or sell any data. Your settings are kept by Chrome and, if Chrome sync is on, synced to your other computers.

ClassicYT is a fork of YouTube Redux by omnidevZero (MIT license).
Source code and issues: https://github.com/andrizan/ClassicYT-chrome
```

**Category**
Fun

**Single Purpose**
Restores the classic YouTube layout and lets the user hide or change individual elements of YouTube pages.

**Primary Language**
English (the extension also ships Bahasa Indonesia)

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon | 128×128 PNG | ✅ Ready | `images/128.png` |
| Screenshot 1 | 1280×800 or 640×400 | ⬜ Not created | |
| Screenshot 2 | 1280×800 or 640×400 | ⬜ Not created | |
| Screenshot 3 | 1280×800 or 640×400 | ⬜ Not created | |
| Small Promo Tile | 440×280 | ⬜ Not created | |

### Screenshot Notes
1. A video page with the small player, the rearranged video info and the old like/dislike icons.
2. The home page with a classic logo and the chosen number of thumbnails per row.
3. The settings popup (General tab).

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `storage` | permissions | Saves the user's choices from the settings popup (which classic changes are on, logo, player size, language) so they apply on every YouTube page and on the user's other computers through Chrome sync. It also remembers that the changelog should be shown after an update. |
| `https://*.youtube.com/*` | host_permissions (content scripts) | The extension restyles YouTube pages: it injects the stylesheet and scripts that restore the classic layout and hide the elements the user switched off. It runs on no other site. |

Remote code: none. All scripts are part of the package; nothing is downloaded or evaluated at runtime.

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No

ClassicYT reads the YouTube page only to change how it looks, inside the user's browser. Nothing is sent to the developer or to third parties, and there is no analytics or telemetry. Settings are stored with `chrome.storage.sync`, i.e. by Chrome itself in the user's profile and Google account sync.

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL**
Not required for an extension that collects no data, but recommended. A short public page (for example a `PRIVACY.md` in the repository) stating that ClassicYT collects, stores and transmits no personal data is enough.

## Distribution

**Visibility**: Public
**Regions**: All regions

## Developer Info

**Publisher Name**: _to fill in_
**Contact Email**: _to fill in_ (shown publicly)
**Support URL**: https://github.com/andrizan/ClassicYT-chrome/issues
**Homepage URL**: https://github.com/andrizan/ClassicYT-chrome

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 3.16.2 | 2026-12-01 | First Chrome (Manifest V3) build | Draft |

## Review Notes

### Known Issues / Limitations
- Built for the desktop YouTube site; YouTube changes its pages often, so individual tweaks may stop working until an update.
- Most settings apply after the YouTube tab is reloaded.

### Rejection History
None yet.
