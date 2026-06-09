---
name: boss-zhipin-assistant
description: Use this skill whenever the user wants to automate or semi-automate Boss 直聘/BOSS Zhipin job search, browser-based job scraping, resume delivery, recruiter greeting messages, or human-in-the-loop job applications. It connects to a local Chrome via Chrome DevTools Protocol, extracts job listings, screenshots pages, helps rank roles, prepares personalized messages, and requires user confirmation for application actions.
compatibility: macOS with Google Chrome/Chromium, Node.js 18+, npm. Uses Chrome DevTools Protocol on localhost:9222.
---

# Boss 直聘半自动投递助手

This skill helps the user run a local, human-in-the-loop Boss 直聘 assistant. It uses a real Chrome profile through Chrome DevTools Protocol, so the user can manually log in, handle verification, and keep control of final application actions.

Read `references/requirements.md` if you need the full product requirements and safety boundaries.

## Safety boundary

Do not bypass login, captcha, SMS verification, human verification, platform rate limits, or anti-abuse systems. If the page asks for verification or login, stop and ask the user to complete it manually in the visible browser.

Do not run unattended mass applications. Prepare and assist; ask the user before clicking anything related to applying, communicating, or sending messages. The `boss-apply-assisted.js` script is dry-run by default and only sends a final message when `--send` is explicitly provided.

## One-time setup

From this skill directory:

```bash
npm install
```

Start Chrome with a dedicated reusable profile:

```bash
./scripts/browser-start.js
```

Or copy the user's existing Chrome profile into the dedicated agent profile without modifying the original:

```bash
./scripts/browser-start.js --copy-profile Default
# or, if chrome://version shows Profile Path ending in "Profile 1":
./scripts/browser-start.js --copy-profile "Profile 1"
```

This opens Boss 直聘 in visible Chrome with remote debugging on `localhost:9222`. The copied/agent profile is stored at `~/.boss-zhipin-agent/chrome-profile`. If cookies are not preserved because of macOS Keychain or site security, ask the user to log in manually once in the copied browser.

## Standard workflow

1. **Start/check browser**

   ```bash
   ./scripts/browser-start.js --copy-profile Default
   ./scripts/boss-login-check.js
   ```

   If `needsManualAction` is true, ask the user to complete login or verification manually, then run `boss-login-check.js` again.

2. **Navigate to a search page**

   ```bash
   ./scripts/browser-nav.js 'https://www.zhipin.com/'
   ```

   Prefer letting the user set filters manually in the browser for city, salary, experience, and keywords. This avoids brittle URL assumptions.

3. **Extract visible job cards**

   ```bash
   ./scripts/boss-extract-jobs.js --output /tmp/boss-jobs.json
   ```

   Use the JSON output for ranking. If extraction returns too few jobs, inspect the page with:

   ```bash
   ./scripts/browser-eval.js 'document.body.innerText.slice(0, 3000)'
   ./scripts/browser-screenshot.js
   ```

4. **Rank jobs with the user's resume/preferences**

   Ask the user for resume summary and preferences if not already available. Prefer this scoring rubric:

   - 0-40: title and work content match
   - 0-25: required skills match
   - 0-15: salary/location/remote match
   - 0-10: company/domain attractiveness
   - 0-10: risk penalties avoided, e.g. outsourcing, sales-heavy, vague JD

   Output a short table: score, title, company, salary, reason, risk, suggested message.

5. **Prepare personalized greeting messages**

   Keep messages short, natural, and specific. Avoid spammy bulk language.

   Good pattern:

   ```text
   你好，我看到这个岗位需要 [具体技能/方向]。我最近主要做 [你的相关经历]，和岗位里的 [JD关键词] 比较匹配。方便的话想进一步了解一下团队和岗位要求。
   ```

6. **User approval before action**

   Before any application/communication action, show:

   - job title/company/url
   - why it is a fit
   - generated greeting
   - exact command you intend to run

7. **Assisted application / communication**

   Dry-run first:

   ```bash
   ./scripts/boss-apply-assisted.js '打招呼语文本'
   ```

   If the user approves clicking the communication button and filling text:

   ```bash
   ./scripts/boss-apply-assisted.js --confirm '打招呼语文本'
   ```

   Only if the user explicitly asks to send automatically:

   ```bash
   ./scripts/boss-apply-assisted.js --confirm --send '打招呼语文本'
   ```

8. **Record result**

   ```bash
   ./scripts/boss-record.js add --href '<job-url>' --title '<job-title>' --company '<company>' --status prepared
   ```

   Use `status sent`, `skipped`, or `prepared`.

## Script reference

- `scripts/browser-start.js [url] [--copy-profile Default|"Profile 1"] [--port 9222] [--headless] [--user-data-dir path]`  
  Start Chrome with CDP enabled. Use visible mode by default. With `--copy-profile`, rsync the user's Chrome user-data directory into `~/.boss-zhipin-agent/chrome-profile` without modifying the original, excluding lock/session/cache files.

- `scripts/browser-nav.js <url> [--new]`  
  Navigate the active tab or open a new tab.

- `scripts/browser-eval.js <javascript>`  
  Evaluate JavaScript in the active tab. Use for DOM inspection and custom extraction.

- `scripts/browser-screenshot.js [--output path]`  
  Capture current viewport to `~/.boss-zhipin-agent/screenshots/`.

- `scripts/boss-login-check.js`  
  Detect obvious login/verification states.

- `scripts/boss-extract-jobs.js [--output file]`  
  Extract visible job cards from the current page as JSON.

- `scripts/boss-apply-assisted.js [--confirm] [--send] '<message>'`  
  Dry-run by default. With `--confirm`, clicks the first communication-like button and fills the message if an input is found. With `--send`, also tries to click a final send button.

- `scripts/boss-record.js list|check|add`  
  Maintain local JSONL records in `~/.boss-zhipin-agent/applications.jsonl`.

## Troubleshooting

- If scripts cannot connect, Chrome may not be running with `--remote-debugging-port=9222`. Start it with `./scripts/browser-start.js`.
- If the copied profile is logged out, macOS Keychain or site security may have invalidated cookies; ask the user to log in manually once in the copied visible browser.
- If Boss changes DOM structure, use `browser-eval.js` to inspect buttons and job cards, then adapt selectors for the current page.
- If a verification page appears, stop and ask the user to complete it manually.
