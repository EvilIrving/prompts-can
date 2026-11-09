---
name: browser-extension-release
description: Prepare browser extensions and small open-source tools for multi-store release. Use when the user wants Chrome Web Store, Edge Add-ons, Firefox AMO, Safari extension, GitHub Releases, packaging matrices, store listing copy, privacy policy, release checklist, CI/CD release workflows, manifest variants, launch-ready docs, or a global copy audit before publishing an extension.
---

# Browser extension release

Turn an extension repo from "local dev install" into a release-ready project: platform packages, store-safe copy, privacy docs, release checks, and CI. Keep product behavior changes out of scope unless the user asks.

## Operating stance

- Separate **product copy** from **compliance copy**.
  - Product copy: user benefit, outcome, audience language.
  - Compliance copy: permissions, privacy, unofficial status, paid-content boundaries, data handling.
- Do not put legal/audit caveats in the one-line description unless the store requires it.
- Do not claim store policy facts from memory when monetization, payments, data collection, or review risk matters. Verify or phrase as risk.
- Preserve existing user work. Check git status before editing. Commit only if asked.
- Prefer boring engineering: manifest overlays, explicit copied files, local validation, release checklists.

## First pass

1. Inspect repository facts:
   - `manifest.json`, package scripts, build output, popup/options pages, icons/assets, docs site, README, CI config.
   - Search for browser APIs, network calls, storage, telemetry, cookies, payment/license/pro gates.
   - If `GROWTH.md` exists, read it as the marketing fact source. Update it when implementation facts changed.
2. Identify public surfaces:
   - manifest description
   - README
   - docs/landing page
   - docs/privacy page
   - popup/options copy
   - store listing draft
   - package metadata
3. Identify release targets:
   - Chrome Web Store
   - Microsoft Edge Add-ons
   - Firefox AMO
   - GitHub Releases
   - Safari only if explicitly in scope

## Product and monetization routing

Use the safest variant split when paid/pro features exist or are planned:

- **Store packages**: free/core build by default. Avoid stationing off-store license-key, sponsorship-for-unlock, or Pro purchase copy in store-visible UI unless policy is verified.
- **GitHub/manual package**: may include Pro-capable or self-install functionality if the project accepts that distribution model.
- Keep package names and public docs user-facing. Internal variant names such as `github-pro` are fine in scripts and release filenames, but avoid centering them in launch copy.

If product policy is uncertain, document the risk and choose the lower-risk release shape:

```text
Chrome / Edge / Firefox: free store package
GitHub Releases: manual package
Safari: free-only unless App Store policy is explicitly handled
```

## Packaging matrix pattern

Prefer a base manifest plus overlays:

```text
manifests/
  base.json
  platforms/
    chrome.json
    edge.json
    firefox.json
    github.json
  variants/
    free.json
    pro.json
scripts/package.*
```

The packaging script should:

1. Merge base + platform overlay + variant overlay.
2. Set version from the project package metadata when appropriate.
3. Remove or avoid platform-specific fields that do not belong in other platforms.
4. Copy every manifest-referenced file into a staging directory:
   - content scripts
   - background/service worker
   - popup/options/devtools/side panel pages
   - icons
   - web accessible resources
   - CSS files
   - license file when useful
5. Parse local popup/options HTML for relative `src` and `href` assets, or clearly document that referenced assets must be listed in the manifest/package script.
6. Fail fast when a referenced file is missing.
7. Zip from the staging directory, not the repo root.

Firefox-specific baseline:

```json
{
  "browser_specific_settings": {
    "gecko": {
      "id": "project-id@example.com",
      "strict_min_version": "109.0"
    }
  }
}
```

Adjust version support to the actual APIs used.

## CI/CD pattern

Add CI only after packaging works locally.

Minimum CI:

```text
npm ci / package-manager install
npm run typecheck
npm run build
npm run package
upload release ZIP artifacts
```

Tag release workflow:

- Trigger on `v*` tags.
- Build from a clean checkout.
- Run the same validation as CI.
- Create a GitHub Release and attach generated ZIPs.
- Do not auto-submit to extension stores unless the user explicitly asks and credentials are available.

## Repo layout and script names

Public surface lives in `docs/` (GitHub Pages source); private release material lives in `release-docs/`.

- `README.md`: user value, supported platforms, install, privacy and support links.
- `docs/index.html`: landing page with canonical, Open Graph, Twitter card and `SoftwareApplication` JSON-LD.
- `docs/privacy.html`: plain-language answers to every item under Privacy page checklist, with no permission ids, endpoint URLs, request fields, thresholds or code.
- `docs/install.html`: never hardcodes a version; it links to the Releases page.
- `release-docs/`: store backend fields, checklists, commands and manual smoke steps. Never published, never linked from public pages.

`package.json` defines `validate`, `package`, `release:check` and a `release` script that runs them in order. The package script builds each platform ZIP from an explicit staging directory after asserting that every file its manifest references exists. The check script unzips each ZIP and verifies the manifest version and MV3, and fails when source files, docs, build directories, keys or system junk leaked in.

CI has two workflows. `validate.yml` runs `npm ci` (when dependencies exist) and `npm run release` on `main` and on pull requests. `release.yml` runs the same commands on `v*` tags, uploads the ZIPs and creates a GitHub Release from existing or generated notes. The version is edited in exactly one authoritative place, and manifest and package metadata must agree.

## Copy audit rules

Apply these to all public copy:

### Lead with user value

Good manifest/store short description:

```text
Read <site/product> as a quieter publication: cleaner pages, focused long-form reading.
```

Bad short description:

```text
Reads DOM locally, does not upload data, does not bypass paywalls.
```

Move the second type into privacy, permissions, FAQ, and long description.

### Keep claims exact

- If the code makes network requests, do not say "no API calls" or "DOM-only".
- If the code reads cookies locally, do not say "does not read cookies". Say whether it saves, modifies, or transmits cookies.
- If the extension is not yet listed, say "planned" or "links will be added".
- If download packages are not released yet, prefer "View releases" over "Download now".
- Do not invent installs, stars, testimonials, benchmarks, or endorsements.

### Store-safe boundaries

For extensions touching third-party sites, include in long copy and privacy docs:

- unofficial / not affiliated / not endorsed
- does not bypass login, subscription, DRM, or paywall mechanisms
- content access remains controlled by the user's account/subscription
- what host permissions are used for
- what data is collected, stored, transmitted, or not transmitted
- whether any public network requests are made and whether credentials/cookies are included

### Avoid marketing slop

Remove or rewrite:

- revolutionary, seamless, powerful, robust, cutting-edge, next-gen
- 一键开启, 赋能, 打造, 极致, 革命, 强大
- fake social proof
- repeated em dashes in public copy
- internal implementation labels in user-facing prose

## Privacy page checklist

A privacy page should answer plainly:

- What pages/sites does the extension run on?
- What permissions does it request and why?
- What data is read locally?
- What data is stored locally?
- What data is transmitted externally?
- Are cookies/credentials included in requests?
- Does it use telemetry, analytics, ads, remote logging, or third-party SDKs?
- How does it handle login/subscription/paywall/paid content?
- Is it official or third-party?
- How can users report privacy/security issues?

Avoid absolute promises unless verified by code search.

## Store listing contents

Create `docs/store-listing.md` or equivalent with:

- tagline
- short description
- long description
- permissions explanation
- privacy summary and URL
- unofficial/non-affiliation statement
- category suggestions
- keywords/tags
- localized copy if the project publishes in multiple languages

For multilingual projects, write each language from the same facts. Do not machine-translate claims that were not verified.

## Release checklist contents

Create `docs/release-checklist.md` or equivalent with:

- local validation commands
- expected ZIP filenames
- package content checklist
- platform-specific manifest checks
- browser manual smoke test checklist
- store submission assets
- tag/release procedure

Smoke checks for content-script extensions:

- extension loads unpacked
- popup/options open
- content script runs on target pages
- UI appears and styles apply
- login/subscription flows remain usable
- paywalls/paid content are not bypassed
- console has no extension startup errors

## Validation

Run the narrowest real checks available:

```bash
npm run typecheck
npm run build
npm run package
```

Then inspect generated ZIP manifests:

- store packages use free/store-safe popup/options when applicable
- platform-only fields do not leak to other platforms
- Firefox package has `browser_specific_settings.gecko`
- all referenced files exist in the ZIP

For docs/copy-only changes, also run lightweight format checks:

```bash
python - <<'PY'
import json
from pathlib import Path
for p in [Path('manifest.json'), *Path('manifests').rglob('*.json'), Path('package.json')]:
    json.loads(p.read_text())
PY
```

## Reporting

Final report should include:

- what release surfaces were added/changed
- what packaging matrix exists
- what copy risks were fixed
- validation commands and results
- what was not verified, especially live store submission and browser manual testing
- any files intentionally left untracked or not committed
