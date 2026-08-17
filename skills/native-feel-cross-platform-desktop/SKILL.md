---
name: native-feel-cross-platform-desktop
description: Diagnose and correct web-like behavior in macOS or Windows desktop UI. Use when an app feels webby, browser-like, SaaS-like, or inconsistent with the equivalent desktop control, including reviews of screenshots, recordings, live UI, TSX/CSS, Electron, Tauri, WKWebView, or WebView2 surfaces. Report only issues directly tied to web feel and prefer the smallest verifiable fix in the existing stack. Do not use for general UI/QA review, architecture selection, IPC, memory, packaging, or release engineering.
---

# Native-Feel Desktop UI Review

This skill has one purpose:

> Explain why a desktop UI still feels like a web page, then recommend the smallest verifiable change that makes it behave like the corresponding macOS or Windows application surface.

Do not turn this task into a general UI audit or architecture proposal. Electron, Tauri, WKWebView, WebView2, React, and native UI can all produce convincing or unconvincing desktop interfaces. Judge observable behavior, not the prestige of the stack.

**Finding admission rule:** report an issue only when the evidence connects it to at least one of these:

- a browser affordance leaking into application UI;
- a page/SaaS interaction or visual model applied to a desktop task surface;
- a visible renderer/WebView artifact;
- a mismatch with the equivalent desktop control on the target OS.

Ordinary product bugs, generic usability suggestions, accessibility checks, file handling, form validation, and reliability issues are out of scope unless they directly produce one of those web-feel signals.

## Inputs this skill reviews

- screenshots or screen recordings;
- a running desktop application;
- design mockups and interaction specifications;
- React/TSX, HTML, CSS, and desktop-shell UI code;
- a focused component, window, workflow, or whole-app native-feel audit.

If the target OS is clear from the request or repository, use it. If the app targets both macOS and Windows, report shared findings once and platform-specific findings separately. Ask about the target OS only when it would materially change the next judgment.

## Review workflow

1. **Establish the surface.** Identify the target OS, window role, user task, and available evidence. A launcher, settings window, document editor, chat surface, and transient popover follow different conventions.
2. **Observe before prescribing.** Inspect the screenshot, recording, live UI, or owning code. Record the evidence location: `file:line`, screenshot region, recording timestamp, or live reproduction step. Mark it as observed, code-inferred, or not observable. Do not infer a visual defect from the framework alone.
3. **Find the first broken illusion.** Locate the earliest or strongest behavior that says “web page”: browser affordance, wrong window behavior, generic hover treatment, document scrolling, weak keyboard/focus behavior, SaaS-style visual hierarchy, or a visible WebView artifact. Apply the finding admission rule before reporting it.
4. **Compare the equivalent desktop control.** Use `references/platform-conventions.md`. Match the target OS and control role; do not apply one global “native” style. If the reference does not establish a platform-specific difference, call it shared desktop behavior rather than a macOS or Windows convention.
5. **Prioritize by user impact.** Interaction, focus, window, input, and browser-leak defects outrank decorative differences.
6. **Recommend the smallest owning change.** Prefer local behavior or styling corrections. Escalate to shell/native work only when the observed defect crosses the host/renderer boundary.
7. **Define verification.** Separate checks actually performed from checks still required. State the tested/reported/unknown OS version and exactly what to replay or inspect. A build passing does not prove native feel.
8. **Implement only when requested.** A review request produces findings, not edits. If the user explicitly asks to fix the web-feel issues, make only the scoped corrections supported by the findings and verify the affected interaction.

For a full review, run `checklists/ui-review.md`. For a narrow question, load only the relevant section of `references/platform-conventions.md`.

## Review dimensions

Inspect only dimensions relevant to the surface:

- window chrome, activation, focus, resize, and dismissal;
- information density, typography, spacing, color, shape, and hierarchy;
- cursor, hover, pressed, selection, drag, and resize feedback;
- controls, forms, menus, context menus, dialogs, popovers, and notifications;
- keyboard navigation, shortcuts, focus rings, Escape, Enter, and type-ahead;
- scrolling, navigation continuity, loading, and motion;
- text input, IME composition, editable content, and copy/paste;
- files, drag-and-drop, save/open flows, and external links;
- accessibility and system preferences;
- visible browser/WebView artifacts such as white flashes, browser menus, clipped overlays, page loading, and zoom/download UI.

## Judgment rules

- **Observed behavior beats implementation assumptions.** A DOM dialog can be appropriate if it has the correct semantics, focus, keyboard behavior, sizing, and visual treatment. A native API can still be used badly.
- **Product semantics beat blanket rules.** In-app status feedback is not the same thing as an OS notification. A content hyperlink is not the same thing as a sidebar row.
- **Platform differences are intentional.** Do not make macOS and Windows identical where users expect different shortcuts, window controls, menus, typography, or focus behavior.
- **Branding is allowed.** Preserve product identity unless it breaks usability or a strong platform convention. “Native” does not mean colorless or visually generic.
- **Accessibility enters only through the stated purpose.** Report keyboard, focus, contrast, motion, screen-reader, or text-scaling behavior only when it directly creates a browser/page-model signal or contradicts the equivalent desktop control.
- **Stop at the capability boundary.** If a renderer-local correction cannot solve the observed artifact, name the required host capability and its acceptance test. Do not recommend private APIs, Chromium flags, process-model changes, or a stack rewrite in this skill.
- **Do not use unsupported absolutes.** Phrase findings around the equivalent control and target OS, not “native apps never do X.”

## Severity

- **P1 — Broken desktop illusion:** a browser leak or desktop-control mismatch blocks the relevant input/focus/window interaction or makes the core surface behave like a browser page.
- **P2 — Strong web tell:** immediately makes the surface feel like a web page or generic SaaS app, but the task remains usable.
- **P3 — Polish mismatch:** noticeable density, typography, shape, motion, or feedback inconsistency with limited task impact.

Do not inflate ordinary visual preference into P1/P2.

## Output format

Lead with findings, ordered by severity. Each finding must contain:

```markdown
### P2 — Sidebar rows use hyperlink interaction semantics

- **Platform/surface:** Windows 11 (reported; version not live-tested), primary navigation
- **Evidence source:** Recording 00:12–00:18, left sidebar
- **Evidence status:** Observed
- **Why it feels web-like:** Every row switches to a hand cursor and underlines its label; the equivalent desktop navigation item uses row hover/selection feedback rather than content-link treatment.
- **Smallest correction:** Keep the row hover/selected background, remove link underline and pointer cursor from navigation rows, and preserve pointer treatment only for real content links.
- **Verification performed:** Recording reviewed; no live interaction performed.
- **Verification required:** Check mouse, keyboard focus, selected state, Windows Contrast Themes, and 125%/150% scaling.
```

Use one non-repeating structure:

1. **Findings:** P1 → P2 → P3. Mark the first finding as **Strongest web-feel cause**.
2. **What already feels native:** only evidence-backed strengths that should not be accidentally removed.
3. **Verification performed:** target OS/version and checks actually run.
4. **Verification required / not run:** input methods, window states, scaling, themes, and flows still needing confirmation.
5. **Evidence limits:** screenshots cannot prove motion, focus, IME, or keyboard behavior; static code cannot prove final rendering.

If no material issue is found, say so and identify what was not observable. Do not invent findings to fill categories.
