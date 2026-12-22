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

**Single Purpose** (Privacy tab)
ClassicYT restores the classic look of the YouTube website: it restyles and rearranges YouTube pages (smaller player, the older video page layout, classic logos and icons) and lets the user hide individual YouTube page elements they don't want. It only changes how YouTube pages look and works only on YouTube.

**Primary Language**
English (the extension also ships Bahasa Indonesia)

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon | 128×128 PNG | ✅ Ready | `store/1-store-icon-128x128/store-icon.png` (copy of `images/128.png`) |
| Screenshot 1 | 1280×800 PNG | ✅ Ready | `store/2-screenshots-1280x800-localized-and-global/1-video-page.png` |
| Screenshot 2 | 1280×800 PNG | ✅ Ready | `store/2-screenshots-1280x800-localized-and-global/2-channel-page.png` |
| Screenshot 3 | 1280×800 PNG | ✅ Ready | `store/2-screenshots-1280x800-localized-and-global/3-settings.png` |
| Screenshot 4 | 1280×800 PNG | ✅ Ready | `store/2-screenshots-1280x800-localized-and-global/4-dark-theme.png` |
| Small Promo Tile | 440×280 PNG | ✅ Ready | `store/3-small-promo-tile-440x280/small-promo-tile.png` |
| Marquee Promo Tile | 1400×560 PNG | ✅ Ready | `store/4-marquee-promo-tile-1400x560/marquee-promo-tile.png` |

The folders under `store/` are numbered in the order of the dashboard fields; the files inside are numbered in upload order. The four screenshots go into both "Localized screenshots" (required for the listing language, English) and "Global screenshots". All images except the icon are 24-bit PNG without alpha, as the store requires. The promo images use the extension's icon and name only, no YouTube logo.

### Screenshot Notes
Taken on YouTube (signed out) with the extension's defaults plus the 2013 logo, hidden promotions and hidden country code. The videos shown are Blender open movies and the official Blender channel (CC BY content); the related videos column is whatever YouTube recommended at the time.
1. Video page (Big Buck Bunny): small player, classic logo, rearranged video info with views and likes bar, old like/dislike icons, autoplay toggle back in the related column.
2. Channel page (Blender, Videos tab): classic channel header and grid.
3. The settings popup (General tab) over a video page, with a caption.
4. Dark theme on the channel home page.

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `storage` | permissions | ClassicYT uses storage to save the user's own settings from the extension's popup (which classic changes are on, the chosen logo, player size, thumbnails per row and language), so they apply on every YouTube page and, when Chrome sync is on, on the user's other computers. It also stores one flag so the changelog is shown once after an update. No browsing data or personal data is stored. |
| `https://*.youtube.com/*` | host permission (content scripts) | ClassicYT only works on YouTube. The content scripts match https://*.youtube.com/* (embedded players are excluded) so the extension can inject its stylesheet and scripts into YouTube pages: they restyle the page to the classic layout, rearrange the video information and hide the elements the user turned off. Page content is read only inside the browser to make these changes; nothing is stored or sent anywhere. The extension does not run on any other website. |

Remote code: none. All scripts are part of the package; nothing is downloaded or evaluated at runtime.

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No. In the dashboard none of the nine data types is checked.

ClassicYT reads the YouTube page only to change how it looks, inside the user's browser. Nothing is sent to the developer or to third parties, and there is no analytics or telemetry. The only thing it stores is its own settings, with `chrome.storage.sync`, i.e. by Chrome itself in the user's profile and Google account sync. The privacy policy below says the same, which covers the store's requirement that even local handling is disclosed.

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL**
https://github.com/andrizan/ClassicYT-chrome/blob/master/PRIVACY.md (source: [`PRIVACY.md`](PRIVACY.md); live once it is pushed to `master`)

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
| 3.16.2 | 2026-12-01 | First Chrome (Manifest V3) build | Published |
| 3.16.3 | 2026-12-22 | Adapted to YouTube's new video details and sidebar | Draft |

## Review Notes

### Known Issues / Limitations
- Built for the desktop YouTube site; YouTube changes its pages often, so individual tweaks may stop working until an update.
- Most settings apply after the YouTube tab is reloaded.

### Rejection History
None yet.
