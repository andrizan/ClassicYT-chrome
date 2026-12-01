# ClassicYT

Chrome extension that brings the old YouTube layout and features back within the modern (Polymer) design.

ClassicYT is a fork of [YouTube Redux](https://github.com/omnidevZero/YouTubeRedux) by omnidevZero (MIT licensed, see [LICENSE](LICENSE)). It is a Manifest V3 extension and needs Chrome 123 or newer. The Firefox version lives at [andrizan/ClassicYT](https://github.com/andrizan/ClassicYT).

## Install

Each [GitHub release](https://github.com/andrizan/ClassicYT-chrome/releases) carries `classicyt-<version>.zip`, the same package that is uploaded to the Chrome Web Store. To install it by hand, unzip it, open `chrome://extensions`, turn on *Developer mode* and pick *Load unpacked* → the unzipped folder.

Remove YouTube Redux first so the two don't restyle the same page; settings can be carried over with the export/import button in the settings popup.

## Language

The extension's own pages and the few strings it adds to YouTube are available in English and Bahasa Indonesia. Pick the language in the top-left corner of the settings popup; *Auto* follows the browser (and, on YouTube, the language of the page). Translations live in `helpers/i18n.js` and `helpers/i18n-ui.js`.

## Development

Open `chrome://extensions`, turn on *Developer mode*, pick *Load unpacked* and select the repository root. After a change, press the reload button on the extension's card and reload the YouTube tab.

To build the package that goes to the Chrome Web Store (Node 22 or newer):

```
node .github/scripts/package.mjs
```

It writes `dist/classicyt-<version>.zip`. Only the files listed in the script are packaged. The script also checks that every file `manifest.json` refers to is included and that the scripts parse.

| File | Purpose |
| --- | --- |
| `styles.css` | styles that are always applied |
| `initial-setup.js` | loads the settings and injects the styles of the enabled settings (`document_start`) |
| `page-bridge.js` | runs in the page's own JavaScript world; does the few things that need YouTube's objects, on request from the other content scripts |
| `main.js` | page changes that need scripting (`document_idle`) |
| `background.js` | service worker that opens the changelog after an install or update |
| `helpers/settings.js` | default settings, shared by the content scripts and the extension pages |
| `popup.*`, `config.*`, `changelog.*` | settings popup, export/import page, changelog page |

## Releasing

1. Bump `version` in `manifest.json` and describe the changes in `changelog.html`. The items of that entry become the release notes.
2. Commit, then tag the commit `v<version>` and push the tag.

The [release workflow](.github/workflows/release.yml) checks that the tag matches the manifest version, builds the ZIP and attaches it to a GitHub release. Upload that ZIP in the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) (the item → *Package* → *Upload new package*), then submit it for review. The listing texts, permission justifications and privacy answers are in [`CHROMEWEBSTORE.md`](CHROMEWEBSTORE.md).

## Credits

Based on [YouTube Redux](https://github.com/omnidevZero/YouTubeRedux) by omnidevZero. The donation button in the settings popup still goes to the original author.
