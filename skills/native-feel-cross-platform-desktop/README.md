# Native-Feel Desktop UI Review

An Agent Skill with one purpose:

> Review a macOS or Windows desktop UI, explain why it still feels like a web page, and recommend the smallest platform-aware fixes.

## Use it for

- “这个 Electron 界面为什么像网页？”
- “Review this desktop UI for native feel.”
- “这个 sidebar / settings window / dialog 哪里不像 Mac 或 Windows 应用？”
- Reviewing screenshots, recordings, design mockups, TSX/CSS, or a running app.
- Auditing visible WebView artifacts such as white flashes, browser menus, clipped popovers, and page-style navigation.

## It does not do

- architecture or framework selection;
- Electron vs Tauri vs native comparisons;
- IPC, plugin, backend, or Rust design;
- memory and performance budgeting;
- packaging, signing, notarization, updates, or release certification;
- general web-page design.

The existing stack is the default constraint. The review escalates to host/native integration only when an observed UI defect crosses that boundary.

## Workflow

1. Identify the target OS, window role, user task, and available evidence.
2. Find the strongest observable “web tell.”
3. Compare it with the equivalent macOS or Windows control behavior.
4. Report prioritized findings with the smallest correction.
5. Define a verification pass on the target OS.

## Files

```text
native-feel-cross-platform-desktop/
├── SKILL.md
├── references/
│   └── platform-conventions.md
└── checklists/
    └── ui-review.md
```

- `SKILL.md` — review workflow, judgment rules, severity, and output format.
- `references/platform-conventions.md` — platform-aware diagnostic reference and common false positives.
- `checklists/ui-review.md` — full UI audit checklist; not a release checklist.

## Review output

Findings are ordered by impact and include:

- target platform and surface;
- observed evidence;
- why the behavior reads as web-like;
- the smallest owning correction;
- exact verification steps;
- evidence limits.

The review preserves working native behavior and product identity instead of blindly replacing custom UI with stock controls.

## License

MIT — see `LICENSE`.
