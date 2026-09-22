# Mole command cheat sheet

Binary: `mo` or `mole` (Homebrew: `brew install mole`)

## Everyday

```bash
mo --version
mo clean --dry-run          # preview caches / logs / orphan leftovers
mo clean                    # apply
mo uninstall --list         # apps + exact names
mo uninstall --dry-run NAME
mo uninstall NAME [NAME…]   # to Trash by default
mo uninstall --permanent NAME
mo installer --dry-run
mo installer
mo purge --dry-run
mo purge
mo optimize --dry-run
mo optimize
mo history
mo history --json --limit 50
```

## Inspect

```bash
mo status -json
mo analyze -json
mo analyze /Volumes         # external volumes (TUI-oriented)
df -h /
```

## Safety knobs

```bash
mo clean --whitelist        # protect caches from clean
mo optimize --whitelist
mo purge --paths            # which project roots purge scans
```

Default purge roots (typical): `~/www`, `~/dev`, `~/Projects`, `~/GitHub`,
`~/Code`, `~/Workspace`, `~/Repos`, `~/Development`, CloudStorage, …

## Logs

- Operations: `~/Library/Logs/mole/operations.log`
- Disable op log: `MO_NO_OPLOG=1`

## Pairing with Homebrew

| Situation | Action |
|-----------|--------|
| GUI app from brew cask | `mo uninstall` and/or `brew uninstall --cask …` |
| Orphan brew cask after manual delete | `brew uninstall --cask --force …` |
| Formula CLI only | `brew uninstall …` then `brew autoremove` |
| App never via brew | `mo uninstall` only |

## App still there vs already deleted

| State | Tool |
|-------|------|
| App installed | `mo uninstall` |
| App gone, junk remains | `mo clean` |
