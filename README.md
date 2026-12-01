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

## CI and security scans

The [CI workflow](.github/workflows/ci.yml) runs on every push to `master`, on pull requests, once a week and as the first stage of each release:

- **build**: packages the extension and keeps the ZIP as the `classicyt` artifact of the run;
- **trivy**: [Trivy](https://trivy.dev) filesystem scan for secrets, vulnerable dependencies and misconfigurations;
- **codeql**: [CodeQL](https://codeql.github.com) analysis of the JavaScript and of the GitHub Actions workflows, with the extended security queries ([`.github/codeql/codeql-config.yml`](.github/codeql/codeql-config.yml)).

Both scans fail the run on high or critical findings, which also stops a release. All findings are listed under *Security* → *Code scanning*. A CodeQL false positive can be excluded with a query filter in the CodeQL config. Third-party actions are pinned to full commit SHAs.

## Releasing

1. Bump `version` in `manifest.json` (the Chrome Web Store only accepts a higher version) and describe the changes in `changelog.html`. The items of that entry become the release notes.
2. Commit, then tag the commit `v<version>` and push the tag.

The [release workflow](.github/workflows/release.yml) then:

1. checks that the tag matches the manifest version;
2. runs CI (build and both scans);
3. attaches the ZIP built by CI to a GitHub release;
4. uploads the same ZIP to the Chrome Web Store and submits it for review ([`.github/scripts/cws.mjs`](.github/scripts/cws.mjs), Chrome Web Store API v2). Once approved it goes live, or waits for *Publish* in the dashboard if `CWS_PUBLISH_TYPE` is `STAGED_PUBLISH`.

A failed step can be retried with *Re-run failed jobs*. The listing texts, permission justifications and privacy answers are in [`CHROMEWEBSTORE.md`](CHROMEWEBSTORE.md).

### Setting up the Chrome Web Store upload

The API can't create an item, so the **first version is uploaded by hand** in the [Developer Dashboard](https://chrome.google.com/webstore/devconsole) (*New item*, using the ZIP from the GitHub release), with the store listing and privacy tabs filled in. Until the settings below exist, the release workflow skips the upload with a notice.

The upload signs in **without a stored key**: the job's GitHub OIDC token is exchanged through Workload Identity Federation for a short-lived token of a service account. Google only accepts tokens from this repository (by its immutable ID), from jobs in the `chrome-web-store` environment, on `v*` tags. The Google Cloud project `chrome-webstore-516404` is set up like this:

```
gcloud services enable chromewebstore.googleapis.com iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com --project chrome-webstore-516404
gcloud iam service-accounts create classicyt-cws --project chrome-webstore-516404 --display-name "ClassicYT Chrome Web Store upload"
gcloud iam workload-identity-pools create github --project chrome-webstore-516404 --location global --display-name "GitHub Actions"
gcloud iam workload-identity-pools providers create-oidc classicyt-chrome --project chrome-webstore-516404 --location global \
  --workload-identity-pool github --issuer-uri https://token.actions.githubusercontent.com \
  --attribute-mapping "google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.repository_id=assertion.repository_id,attribute.environment=assertion.environment,attribute.ref=assertion.ref" \
  --attribute-condition "assertion.repository_id == '1478775259' && assertion.environment == 'chrome-web-store' && assertion.ref.startsWith('refs/tags/v')"
gcloud iam service-accounts add-iam-policy-binding classicyt-cws@chrome-webstore-516404.iam.gserviceaccount.com --project chrome-webstore-516404 \
  --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/projects/612041290862/locations/global/workloadIdentityPools/github/attribute.repository_id/1478775259"
```

The repository has the environment `chrome-web-store`, which only `v*` tags may deploy to (add required reviewers there to approve each upload by hand), with these variables:

| Variable | Value |
| --- | --- |
| `CWS_WORKLOAD_IDENTITY_PROVIDER` | `projects/612041290862/locations/global/workloadIdentityPools/github/providers/classicyt-chrome` |
| `CWS_SERVICE_ACCOUNT` | `classicyt-cws@chrome-webstore-516404.iam.gserviceaccount.com` |
| `CWS_PUBLISHER_ID` | *Publisher* → *Settings* in the dashboard |
| `CWS_EXTENSION_ID` | the item's 32-letter ID, once the first version is uploaded |
| `CWS_PUBLISH_TYPE` | optional: `DEFAULT_PUBLISH` (default) or `STAGED_PUBLISH` |

In the Developer Dashboard, the service account's email is added under *Account* (one service account per publisher).

`cws.mjs` also accepts a service account JSON key (secret `CWS_SERVICE_ACCOUNT_KEY`) or an OAuth client of the account that owns the item (secrets `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET`, `CWS_REFRESH_TOKEN`), but neither is needed with the setup above.

## Credits

Based on [YouTube Redux](https://github.com/omnidevZero/YouTubeRedux) by omnidevZero. The donation button in the settings popup still goes to the original author.
