# Desktop UI Web-Feel Review Checklist

Use this checklist for a full review of one question: **why does this macOS or Windows desktop UI feel like a web page?**

This is not a general UI, accessibility, QA, architecture, performance, security, or release checklist.

## Finding gate

Before recording any ✗, confirm that evidence connects the issue to at least one of:

1. a browser affordance leaking into application UI;
2. a page/SaaS visual or interaction model applied to a desktop task surface;
3. a visible renderer/WebView artifact;
4. a mismatch with the equivalent desktop control on the target OS.

If none applies, omit the issue from this review even if it may matter in another kind of audit.

Mark relevant checks:

- ✓ observed correct
- ✗ admitted finding
- ◯ not applicable
- ? not observable

## A. Evidence contract

- [ ] Target OS/version is recorded as tested, user-reported, or unknown.
- [ ] Window role and primary task are identified.
- [ ] Every finding identifies a `file:line`, screenshot region, recording timestamp, or reproduction step.
- [ ] Every finding is labeled observed or code-inferred.
- [ ] Shared desktop behavior is not presented as a platform-specific convention.
- [ ] Screenshot/code limitations are stated for motion, focus, timing, IME, and final rendering.

## B. Window illusion

- [ ] Window controls, title bar, drag regions, and resize behavior match the target OS and window role.
- [ ] Close, minimize, full-screen/maximize, activation, and dismissal do not behave like controls inside a webpage.
- [ ] Opening the surface puts focus where the desktop task expects it.
- [ ] Menus, dialogs, and popovers dismiss and return focus like their desktop equivalents.
- [ ] Resize/reveal does not expose blank, stale, frozen, or late renderer content.

## C. Task-surface hierarchy

- [ ] The screen reads as a working desktop surface rather than a landing page or SaaS dashboard.
- [ ] Working content receives more space than giant titles, introductory copy, and decoration.
- [ ] Cards represent real groups and are not nested or repeated as the default container.
- [ ] Radius, pills, gradients, shadows, and glass do not overwhelm state and hierarchy.
- [ ] Toolbars, navigation, rows, and forms use desktop-appropriate density and alignment.
- [ ] Branding remains legible without erasing selected, focused, disabled, or destructive states.

## D. Interaction semantics

- [ ] Cursor matches the interaction role rather than applying link treatment to every control.
- [ ] Hover, pressed, selected, focused, and disabled states are distinct.
- [ ] Navigation/control labels do not select like document text.
- [ ] User content that reasonably needs copying remains selectable.
- [ ] Drag feedback does not expose a browser-default ghost or link action.
- [ ] Controls use familiar desktop semantics for their data and action.
- [ ] Icon tools are discoverable rather than appearing as unexplained web glyphs.

## E. Menus, overlays, and feedback

- [ ] Application chrome does not expose Reload, Save Page, Inspect Element, browser zoom/download/status UI, or unwanted link previews.
- [ ] Editable content retains the editing commands appropriate to its role.
- [ ] Menus support the expected keyboard, shortcut, disabled, separator, and dismissal behavior.
- [ ] Popovers/tooltips are not clipped at a renderer or window boundary.
- [ ] Dialog layout, default/cancel actions, Enter/Escape, and focus behavior match the equivalent desktop dialog.
- [ ] In-app status and OS notifications are not confused merely because both can display messages.

## F. Keyboard and focus model

- [ ] Core controls do not require a mouse because they were implemented as generic clickable elements.
- [ ] Tab order does not expose accidental DOM order.
- [ ] Lists/menus use arrow navigation and type-ahead where their desktop equivalents do.
- [ ] Focus remains visible under the relevant macOS or Windows appearance/contrast settings.
- [ ] Shortcut modifiers and displayed labels match the target OS.
- [ ] Escape and Enter have predictable desktop semantics in transient surfaces.
- [ ] Focus does not disappear after page-style navigation or asynchronous replacement.

## G. Scrolling, navigation, loading, and motion

- [ ] User-driven scrolling does not use synthetic web inertia or awkward nested page scrollers.
- [ ] Scroll, selection, draft, and focus continuity are preserved where adjacent desktop navigation expects it.
- [ ] Stable window chrome does not remount or flash during content changes.
- [ ] Navigation does not look like full-page loading, FOUC, or browser history replacement.
- [ ] Loading UI is proportional and does not turn every fast action into a page skeleton.
- [ ] Motion communicates hierarchy/continuity instead of decorating every route/state change.
- [ ] Reduced Motion does not leave a visibly inconsistent animation-heavy web surface.

## H. Text input and editable surfaces

- [ ] Composition does not duplicate text or expose a broken browser/editor boundary.
- [ ] Candidate UI tracks the caret with the platform-installed IMEs relevant to supported users.
- [ ] Custom chrome and popovers do not steal focus during composition.
- [ ] Undo/redo, selection, copy/paste, spelling, and context menus match the editor role.
- [ ] Shortcut handling does not consume composition input.

## I. Files, links, and browser boundaries

- [ ] Filesystem interactions do not expose fake web pickers or browser download behavior.
- [ ] External links open deliberately rather than navigating the application surface away.
- [ ] File drag-and-drop uses platform-native references and operation feedback, not browser link/ghost semantics.
- [ ] OS-owned permission, credential, open, and save interactions are not imitated by a webpage when platform integration is required.

## J. Desktop semantics and preferences

Include a finding here only if it passes the finding gate.

- [ ] Visible controls expose their desktop roles rather than generic link/page-region semantics.
- [ ] Reading/focus order follows the visible task rather than accidental DOM structure.
- [ ] Text scaling does not reveal brittle page fragments, clipping, or overlapping controls.
- [ ] State remains visible with macOS Increase Contrast or Windows Contrast Themes where relevant.
- [ ] Relevant motion/transparency preferences do not produce an obviously inconsistent surface.

## K. Visible renderer artifacts

- [ ] No white, black, stale, or empty frame appears before useful content.
- [ ] Revealing a hidden window does not hitch or show outdated state.
- [ ] Native material is not unintentionally covered by an opaque renderer.
- [ ] Window resize does not reveal blank strips or frozen content.
- [ ] Renderer overlays are not clipped where users expect a desktop menu/popover.
- [ ] Initial and internal navigation do not flash unstyled or full-page content.

## Reporting

Use one non-repeating output:

1. **Findings:** P1 → P2 → P3; mark the first as **Strongest web-feel cause**.
2. **What already feels native:** evidence-backed behavior to preserve.
3. **Verification performed:** OS/version and checks actually run.
4. **Verification required / not run:** interactions and environments still needing confirmation.
5. **Evidence limits:** what cannot be concluded from the supplied screenshot, recording, code, or live session.

Every finding includes platform/surface, evidence source, evidence status, why it feels web-like, smallest correction, verification performed, and verification required.
