---
name: dmg-background
description: Design, generate, or integrate a macOS DMG installer background for any app. Use when the user asks for DMG artwork, a drag-to-Applications installer layout, an image-model prompt for a DMG background, or help aligning a background with Finder icons. Derives branding, canvas size, icon positions, scale, and output paths from the current project instead of assuming a specific app or packaging tool.
---

# DMG Background

Create a project-specific DMG installer background without baking one app's branding or geometry into the skill.

## Operating modes

Infer the requested mode:

- **Prompt**: produce a ready-to-paste image-model prompt.
- **Design**: produce the artwork directly when an image or graphics tool is available.
- **Integrate**: place an approved image into the project and update packaging configuration if needed.
- **Audit**: inspect an existing background for alignment, readability, resolution, and packaging issues.

If the user only asks to create or redesign the background and direct image generation is unavailable, default to **Prompt**. Do not claim an image was generated when only a prompt or specification was produced.

## Workflow

### 1. Discover the project

Read the smallest set of authoritative project files needed to establish:

- app name, purpose, audience, and user-facing capabilities;
- icon and existing visual assets;
- brand colors, typography, and light/dark appearance;
- supported languages relevant to the installer;
- packaging tool, background path, window size, icon size, and icon positions.

Likely sources include `README*`, project manifests, app metadata, localization files, website assets, About views, release configuration, and packaging scripts. Search for terms such as `create-dmg`, `dmgbuild`, `appdmg`, `DMG`, `background`, `window-size`, `icon-size`, `Applications`, and `set position of item`.

Treat the packaging configuration as the geometry source of truth. Support common setups including shell/Finder AppleScript, `create-dmg`, `dmgbuild`, and `appdmg`; do not assume any one of them exists.

Never invent product claims, features, localization support, coordinates, or output paths. If a required fact cannot be discovered and choosing incorrectly would break alignment, ask one focused question.

### 2. Derive the layout

Calculate the artwork from the actual configuration:

1. Determine the Finder window's content size in points.
2. Determine whether the background is 1×, 2×, or another scale from the existing asset or build configuration.
3. Convert the canvas to pixels: `pixel size = point size × scale`.
4. Map each Finder item center to the background using `x / window width` and `y / window height`.
5. Reserve calm, low-detail zones around the app and Applications icons using their real icon size plus label and breathing-room margins.
6. Keep the drag path between the icons readable and unobstructed.

Do not describe safe zones as visible blank circles or placeholders. Finder overlays the real icons; the background must remain a continuous finished composition beneath them.

If no packaging geometry exists yet, propose a conventional two-icon layout and clearly label it as a new recommended configuration rather than a discovered fact.

### 3. Choose a visual direction

Ground the art direction in the current app instead of applying a fixed "Apple-like" aesthetic to every project. Choose one restrained direction that fits the product:

- **Minimal**: quiet gradient, subtle texture, maximum icon clarity.
- **Product-led**: abstracted visual language derived from the app's real UI or icon.
- **Illustrative**: branded artwork for expressive products, while preserving icon safe zones.

Prefer installer clarity over marketing density. Usually include only:

- the real app name, if useful;
- a short verified tagline, if it improves orientation;
- a directional cue from the app icon to Applications;
- a localized “Drag to Applications” caption when appropriate.

Feature lists, chips, version numbers, badges, screenshots, and long copy are opt-in, not defaults. Never generate fake UI or place essential text beneath Finder icons. Respect contrast, legibility, and the project's existing visual system. Use an available visual-design skill when helpful, but do not make this skill depend on one.

### 4. Produce the requested deliverable

#### Prompt mode

Return one copy-pasteable prompt in the user's language. Also provide an English version when the target image model is likely to follow English art direction more reliably.

Each prompt must state:

- exact pixel dimensions and scale;
- app name and only verified copy;
- palette, mood, composition, and texture;
- normalized and pixel/point locations of overlaid Finder icons;
- calm low-detail zones around those locations;
- arrow/caption placement and direction;
- prohibited elements: icon placeholders, Finder chrome, traffic lights, outer window borders, unintended shadows, illegible text, and busy detail under icons.

Keep layout instructions precise and visual. Do not include repository analysis or implementation commentary inside the copy-pasteable prompt.

#### Design mode

Generate at the derived pixel dimensions. Keep text and arrows editable when the tool supports layers or source files. Export a lossless PNG unless the packaging system explicitly requires another format. Do not upscale a low-resolution result and call it retina-ready.

#### Integrate mode

Before replacing an existing asset, inspect its path, dimensions, and current Git state. Preserve unrelated user changes. Put the new file at the packaging configuration's real source path and update coordinates only when the approved design requires it.

#### Audit mode

Report concrete findings with the current asset dimensions, configured window geometry, icon centers, safe-zone conflicts, contrast/readability issues, and the smallest correction.

### 5. Verify

Use the strongest checks available:

- inspect image dimensions, format, alpha channel, and DPI metadata;
- confirm canvas scale matches the configured window;
- confirm all item coordinates fall inside the window;
- render, build, mount, or open the DMG when feasible;
- visually verify that app and Applications icons, labels, arrow, and copy do not overlap or clip;
- check both light and dark desktop contexts if transparency or edge contrast makes them relevant.

A successful build alone does not prove the installer looks correct. If visual mounting cannot be performed, say so and report the static checks that were completed.

## Output discipline

- Lead with the finished prompt, asset path, integration result, or audit findings, according to mode.
- Briefly list the project sources used for branding and geometry outside the prompt block.
- Distinguish discovered constraints from proposed design choices.
- Do not hardcode another project's app name, languages, dimensions, coordinates, build script, or asset path.
