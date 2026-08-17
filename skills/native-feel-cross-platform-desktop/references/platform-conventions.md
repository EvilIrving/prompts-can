# Platform Conventions for Diagnosing “Web Feel”

Use this reference to explain an observed mismatch. It is not a universal style sheet or a general UI-quality checklist. Always ask: **what is the equivalent control on the target OS, in this window role?**

Report a platform-specific convention only when this reference establishes the difference. Otherwise describe it as shared desktop behavior. A problem enters the review only when it exposes a browser affordance, page/SaaS model, renderer artifact, or mismatch with that equivalent desktop control.

## 1. Window and application behavior

### Shared signals

A surface feels browser-like when it behaves as a page inside a rectangle rather than as an application window:

- custom chrome has dead drag areas or interactive controls inside drag regions;
- opening, activation, close, minimize, restore, and dismissal behave unpredictably;
- resize reveals blank content, causes obvious relayout flashes, or moves controls late;
- focus is lost when a launcher or editor appears;
- dialogs, menus, or popovers do not dismiss or restore focus correctly;
- window size and position reset without product reason.

### macOS

- Standard close/minimize/full-screen controls belong on the left unless the product intentionally uses a supported utility/panel window style.
- The green control normally enters full screen; holding Option exposes the traditional Zoom behavior where supported.
- Standard shortcuts include `⌘W` close window, `⌘M` minimize, `⌘,` settings, and `⌘Q` quit.
- Menu-bar commands and keyboard shortcuts should agree. A hidden menu bar is not an excuse to omit expected commands.
- Transient launchers and panels commonly dismiss on deactivation; document and settings windows normally do not.

### Windows

- Minimize, maximize/restore, and close belong on the right and must preserve native hit targets, snap behavior, and system-menu behavior.
- Standard close is `Alt+F4`; `Ctrl+W` is common for a tab/document but is not a universal window-close substitute.
- Custom title bars must continue to support drag, double-click maximize/restore, system menu, Snap Layouts where applicable, and keyboard accessibility.
- Focus visuals and Windows Contrast Themes/High Contrast behavior must remain usable when custom chrome is used.

## 2. Information density and visual hierarchy

Common web/SaaS tells:

- oversized page titles and introductory copy in a task-focused desktop window;
- every section placed in a floating card;
- cards nested inside cards;
- large empty gutters that reduce working space;
- excessive corner radii or pills applied to every control;
- decorative gradients, glows, and shadows competing with state;
- typography that resembles a landing page rather than a tool;
- all labels bold, producing a heavy and undifferentiated hierarchy;
- controls changing width or layout when state changes.

Desktop correction is usually **denser hierarchy**, not indiscriminate shrinking:

- reserve prominent type for true window- or document-level hierarchy;
- group related settings with spacing, dividers, tabs, or sections before adding another card;
- let selection, focus, and status carry more meaning than decoration;
- keep toolbars and navigation compact enough to preserve content space;
- use consistent row heights and alignment for repeated controls;
- keep labels concise and move explanation to secondary text only when needed.

Brand color and custom typography are allowed. They become a problem when they erase state, contrast, readability, or platform hierarchy.

## 3. Pointer, hover, pressed, selection, and drag

### Cursor semantics

- Native-style rows, menu items, tabs, toolbar buttons, and ordinary push buttons generally retain the arrow cursor.
- Real content hyperlinks conventionally use a pointing hand.
- Editable text uses an I-beam; resize boundaries use resize cursors; draggable objects may use open/closed-hand or platform-appropriate drag feedback.
- Do not globally set `cursor: default` or globally remove pointer cursors. Scope by interaction role.

### State semantics

- Hover, pressed, selected, focused, and disabled are distinct states.
- A web tell is one bright hover treatment applied to every clickable surface.
- A selected navigation row must remain identifiable without hover.
- Pressed feedback should be immediate and distinct from hover.
- Focus must remain visible for keyboard users; do not remove outlines without a credible replacement.

### Selection and dragging

- Window chrome, toolbar labels, menu rows, and navigation labels should not accidentally select during drag.
- Documents, messages, logs, code, URLs, and error details users may copy should remain selectable.
- Drag feedback must identify the object, allowed operation, and valid drop target. Browser-default ghost images often expose the implementation.

## 4. Controls and forms

A control feels web-like when its visual form or interaction does not match its data:

- boolean represented as a custom dropdown rather than checkbox/toggle;
- small fixed choice hidden in an oversized select;
- destructive and ordinary actions styled identically;
- icon-only action presented as an unexplained web glyph rather than a discoverable desktop tool action;
- labels used as placeholder text and disappearing after input;
- generic button rows that ignore default/cancel keyboard actions;
- controls with inconsistent heights, baselines, focus rings, or disabled states.

Prefer familiar control semantics:

| Data/action | Typical control |
|---|---|
| Boolean preference | Checkbox or switch, depending on platform/product convention |
| Small mutually exclusive mode set | Segmented control, radio group, or tabs |
| Larger choice set | Select/menu or searchable picker |
| Bounded number | Stepper, slider, or numeric input based on precision needs |
| Primary confirmation | Clearly labeled default action |
| Destructive action | Explicit label, differentiated treatment, confirmation only when consequence warrants it |
| Tool action | Icon button with a discoverable label/tooltip and correct accessible name |

Do not replace a working project design system merely to imitate stock controls. Correct semantics, sizing, keyboard behavior, state, and accessibility first.

## 5. Menus, popovers, dialogs, and feedback

### Menus and context menus

- Browser commands such as Reload, Save Page, Inspect Element, link preview, and browser spelling UI are strong WebView leaks when exposed in application chrome.
- Editable/user content may still need Copy, Paste, Select All, spelling, and lookup actions.
- Menus need predictable keyboard navigation, Escape dismissal, disabled states, separators, shortcut labels, and focus return.

### Popovers

- A clipped popover or tooltip immediately reveals the renderer boundary.
- Placement should adapt near screen/window edges and mixed-DPI displays.
- Opening a non-editable popover should not unexpectedly steal typing focus.
- If renderer-local positioning cannot meet the expected clipping, focus, or dismissal behavior, report the host capability required and how to verify it; do not prescribe a new rendering architecture.

### Dialogs

Judge behavior, not whether the dialog is DOM or native:

- clear title, consequence, default action, and cancel path;
- focus trapped while modal and returned to the invoker afterward;
- Enter/Escape behavior matches the action semantics;
- destructive confirmation is proportional to risk;
- sizing and copy are concise enough for a desktop task.

Use native file, folder, credential, permission, and OS-owned security prompts where platform integration is the point.

### Feedback and notifications

- Inline validation belongs near the affected control.
- Short in-app status can use an in-app banner/toast/status region.
- OS notifications are for events useful outside the active window and require attention to permission and interruption level.
- Do not replace every toast with an OS notification, or every confirmation with a web overlay.

## 6. Keyboard and focus

Strong web tells:

- actions are mouse-only;
- Tab order follows accidental DOM order;
- focus vanishes after navigation or closing a popup;
- Escape does nothing in a transient surface;
- Enter inserts a newline when the active control should confirm, or confirms when it should not;
- shortcuts use Windows modifiers on macOS or vice versa;
- a global shortcut overrides text editing unexpectedly;
- list navigation requires Tab through every row instead of arrow keys/type-ahead.

Review:

- initial focus when a window opens;
- visible focus ring in Light/Dark Appearance and Increase Contrast on macOS, or light/dark and Contrast Themes on Windows;
- Tab/Shift+Tab and arrow-key model;
- Enter/Space activation semantics;
- Escape dismissal/cancel semantics;
- focus return to the invoking control;
- platform shortcut labels and menu integration;
- type-ahead where the equivalent list/menu supports it.

## 7. Scrolling, navigation, loading, and motion

### Scrolling

- Do not intercept wheel/touch input to synthesize generic web inertia.
- Nested scrollers, lost scroll position, scroll chaining, and unexpected page bounce make an app feel document-like.
- Programmatic scrolling should be purposeful, interruptible, and preserve orientation.
- Preserve platform scrollbar and accessibility preferences unless the product has a specific tested requirement.

### Navigation continuity

- Replacing the whole document, flashing unstyled content, or resetting focus/scroll on every route exposes SPA/page behavior.
- Keep stable window chrome stable. Change only the content region that conceptually changed.
- Preserve selection, scroll, draft state, and focus when users move between adjacent views unless the task semantics require reset.

### Loading

- Avoid showing a loading surface for work that normally completes too quickly to perceive.
- For longer work, use the least disruptive feedback that communicates progress and whether the UI remains usable.
- Skeletons are appropriate only when they preserve a meaningful expected structure; they are not automatically native or web-like.

### Motion

- Motion should explain hierarchy, insertion/removal, or spatial continuity—not decorate every state change.
- Whole-page cross-fades and long router transitions commonly feel web-like in task-focused desktop tools.
- Honor Reduced Motion continuously. Keep essential state changes understandable without animation.
- Window movement/resize belongs to the host when shell geometry is changing; avoid fighting it with independent renderer animation.

## 8. Text input, IME, and editable content

Review with real input methods, not only Latin keyboard input:

- composition text remains stable and is committed once;
- candidate window appears at the caret;
- moving between mixed-DPI displays does not displace candidate UI;
- custom title bars and popovers do not steal focus while composing;
- undo/redo, selection, copy/paste, spelling, and context menu behavior match the editor role;
- shortcut handling does not consume IME composition keys;
- drafts survive non-destructive navigation and transient window dismissal when product semantics require it.

Test the platform-installed IMEs relevant to the product's supported languages and users. Microsoft Pinyin is a Windows-specific example; on macOS, name the Chinese/Japanese/Korean input sources actually tested.

## 9. Files, links, drag-and-drop, and clipboard

Browser leaks include download bars, page navigation to external URLs, fake file pickers, and browser drag ghosts.

Desktop expectations:

- open/save/folder selection uses the platform dialog when interacting with the filesystem;
- external links open deliberately and safely in the user's browser;
- drag-and-drop uses platform-native file references and clear allowed-operation feedback;
- pasted files/images/text follow the active editor's semantics.

## 10. Desktop semantics and system preferences

Include these only when they expose page/browser semantics or contradict the equivalent desktop control:

- a control is announced or navigated as a generic link/page region instead of its visible desktop role;
- reading or focus order exposes accidental DOM structure rather than the visible task order;
- text scaling turns the tool surface into clipped or overlapping page fragments;
- focus/state disappears under macOS Increase Contrast or Windows Contrast Themes;
- motion or transparency ignores the corresponding system preference in a visibly inconsistent way;
- an important state exists only as hover, color, or animation and therefore behaves like transient webpage decoration.

This skill diagnoses the resulting web feel; it is not an accessibility conformance audit.

## 11. Visible browser/WebView artifacts

These are strong signals because users can see the rendering substrate:

- white/black/empty frame before useful content;
- first reveal hitch after a hidden window resumes;
- browser context menu, status bar, zoom UI, download UI, or link preview;
- opaque WebView hiding window material;
- popover clipped at the WebView/window boundary;
- blank strip during animated window growth;
- route-level FOUC or full-page loading;
- IME/focus failure at a custom title bar boundary.

Diagnose the observed artifact first. If a renderer-local correction cannot solve it, name the required host capability and its acceptance test. Do not recommend private APIs, Chromium flags, process-model changes, or a rendering-stack rewrite in this skill.

## 12. Common false positives

Do not report these without context:

- **Custom brand color:** acceptable when contrast and state remain clear.
- **Rounded corners:** wrong only when overused, inconsistent, or mismatched to control role.
- **Cards:** useful for real grouping; problematic when every surface becomes an isolated card.
- **DOM implementation:** not inherently web-like if behavior matches the desktop control.
- **Animation:** useful when it communicates hierarchy; not every transition is a web tell.
- **Pointer cursor:** correct for content links, wrong as a blanket treatment for all controls.
- **Toast:** valid for in-app feedback; OS notifications serve a different lifecycle.
- **Cross-platform consistency:** valuable for product identity, but should not erase OS-specific keyboard, window, menu, input, or accessibility conventions.
