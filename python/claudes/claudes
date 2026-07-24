#!/usr/bin/env python3
"""Switch Claude Code providers from one ~/.claude/models.json file."""

from __future__ import annotations

import argparse
import copy
import getpass
import json
import os
import shutil
import sys
import tempfile
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path
from typing import Any, Iterator

CLAUDE_HOME = Path(os.environ.get("CLAUDE_HOME", Path.home() / ".claude"))
MODELS_FILE = Path(os.environ.get("CLAUDE_MODELS_FILE", CLAUDE_HOME / "models.json"))
SETTINGS_FILE = CLAUDE_HOME / "settings.json"
LOCK_DIR = CLAUDE_HOME / ".claudes.lock"
BACKUP_LIMIT = 10
MODEL_ENV_KEYS = {
    "haiku": "ANTHROPIC_DEFAULT_HAIKU_MODEL",
    "sonnet": "ANTHROPIC_DEFAULT_SONNET_MODEL",
    "opus": "ANTHROPIC_DEFAULT_OPUS_MODEL",
    "default": "ANTHROPIC_MODEL",
    "reasoning": "ANTHROPIC_REASONING_MODEL",
}


class ClaudesError(Exception):
    pass


def load_json(path: Path) -> dict[str, Any]:
    if not path.is_file():
        raise ClaudesError(f"Missing file: {path}")
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise ClaudesError(f"Cannot read valid JSON from {path}: {exc}") from exc
    if not isinstance(value, dict):
        raise ClaudesError(f"Expected a JSON object in {path}")
    return value


def validate_models(data: dict[str, Any]) -> None:
    if not isinstance(data.get("settings", {}), dict):
        raise ClaudesError("models.json field 'settings' must be an object")
    providers = data.get("providers")
    if not isinstance(providers, dict) or not providers:
        raise ClaudesError("models.json field 'providers' must be a non-empty object")
    if "official" not in providers:
        raise ClaudesError("models.json must define the 'official' provider")
    for provider_id, provider in providers.items():
        if not isinstance(provider_id, str) or not provider_id:
            raise ClaudesError("Provider names must be non-empty strings")
        if not isinstance(provider, dict):
            raise ClaudesError(f"Provider '{provider_id}' must be an object")
        for field in ("models", "settings", "env"):
            if field in provider and not isinstance(provider[field], dict):
                raise ClaudesError(f"Provider '{provider_id}' field '{field}' must be an object")


def deep_merge(base: dict[str, Any], override: dict[str, Any]) -> dict[str, Any]:
    result = copy.deepcopy(base)
    for key, value in override.items():
        if isinstance(value, dict) and isinstance(result.get(key), dict):
            result[key] = deep_merge(result[key], value)
        else:
            result[key] = copy.deepcopy(value)
    return result


def provider_config(data: dict[str, Any], provider_id: str) -> dict[str, Any]:
    providers = data["providers"]
    if provider_id not in providers:
        available = ", ".join(sorted(providers))
        raise ClaudesError(f"Unknown provider '{provider_id}'. Available: {available}")
    provider = providers[provider_id]
    assert isinstance(provider, dict)
    return provider


def build_settings(data: dict[str, Any], provider_id: str) -> dict[str, Any]:
    provider = provider_config(data, provider_id)
    settings = deep_merge(data.get("settings", {}), provider.get("settings", {}))
    env = copy.deepcopy(settings.get("env", {}))
    if not isinstance(env, dict):
        raise ClaudesError("Merged settings.env must be an object")

    if provider_id != "official":
        base_url = str(provider.get("baseUrl", "")).strip()
        api_key = str(provider.get("apiKey", "")).strip()
        if not base_url:
            raise ClaudesError(f"Provider '{provider_id}' has no baseUrl")
        if not api_key:
            raise ClaudesError(f"Provider '{provider_id}' has no API key. Run: claudes key {provider_id}")
        env["ANTHROPIC_BASE_URL"] = base_url
        env["ANTHROPIC_AUTH_TOKEN"] = api_key
        models = provider.get("models", {})
        for role, env_key in MODEL_ENV_KEYS.items():
            value = str(models.get(role, "")).strip()
            if value:
                env[env_key] = value
        for key, value in provider.get("env", {}).items():
            env[str(key)] = str(value)

    settings["env"] = env
    return settings


def atomic_write_json(path: Path, data: dict[str, Any], mode: int | None = None) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temp_name = tempfile.mkstemp(prefix=f".{path.name}.", suffix=".tmp", dir=path.parent)
    temp_path = Path(temp_name)
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8") as handle:
            json.dump(data, handle, ensure_ascii=False, indent=2)
            handle.write("\n")
            handle.flush()
            os.fsync(handle.fileno())
        if mode is None and path.exists():
            mode = path.stat().st_mode & 0o777
        os.chmod(temp_path, mode or 0o600)
        os.replace(temp_path, path)
    finally:
        temp_path.unlink(missing_ok=True)


def backup(path: Path) -> Path | None:
    if not path.is_file():
        return None
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S-%f")[:-3]
    target = path.with_name(f"{path.name}.backup-{stamp}")
    shutil.copy2(path, target)
    backups = sorted(
        path.parent.glob(f"{path.name}.backup-*"),
        key=lambda item: item.stat().st_mtime_ns,
        reverse=True,
    )
    for expired in backups[BACKUP_LIMIT:]:
        expired.unlink()
    return target


@contextmanager
def config_lock() -> Iterator[None]:
    CLAUDE_HOME.mkdir(parents=True, exist_ok=True)
    try:
        LOCK_DIR.mkdir()
    except FileExistsError as exc:
        raise ClaudesError(f"Another claudes process is running: {LOCK_DIR}") from exc
    try:
        yield
    finally:
        try:
            LOCK_DIR.rmdir()
        except FileNotFoundError:
            pass


def load_models() -> dict[str, Any]:
    data = load_json(MODELS_FILE)
    validate_models(data)
    return data


def detect_provider(data: dict[str, Any], settings: dict[str, Any]) -> str:
    env = settings.get("env", {})
    if not isinstance(env, dict):
        return "unknown"
    base_url = str(env.get("ANTHROPIC_BASE_URL", "")).rstrip("/")
    if not base_url:
        return "official"

    matches: list[tuple[str, dict[str, Any]]] = []
    for provider_id, provider in data["providers"].items():
        if provider_id == "official" or not isinstance(provider, dict):
            continue
        candidate = str(provider.get("baseUrl", "")).rstrip("/")
        if candidate and candidate == base_url:
            matches.append((provider_id, provider))
    if len(matches) == 1:
        return matches[0][0]

    active_model = str(env.get("ANTHROPIC_MODEL", "")).strip()
    if active_model:
        model_matches = [
            provider_id
            for provider_id, provider in matches
            if active_model == str(provider.get("models", {}).get("default", "")).strip()
        ]
        if len(model_matches) == 1:
            return model_matches[0]
    return "unknown"


def use_provider(provider_id: str) -> None:
    with config_lock():
        data = load_models()
        settings = build_settings(data, provider_id)
        settings_backup = backup(SETTINGS_FILE)
        atomic_write_json(SETTINGS_FILE, settings)
        data["activeProvider"] = provider_id
        atomic_write_json(MODELS_FILE, data, 0o600)
    if settings_backup:
        print(f"Backup: {settings_backup}")
    print(f"Active provider: {provider_id}")
    print("Restart Claude Code for the change to take effect.")


def set_key(provider_id: str, value: str | None) -> None:
    with config_lock():
        data = load_models()
        provider = provider_config(data, provider_id)
        if provider_id == "official":
            raise ClaudesError("The official provider does not use a stored third-party API key")
        if value is None:
            value = getpass.getpass(f"API key for {provider_id}: ")
        if value.lower() == "clear":
            value = ""
        else:
            value = value.strip()
            if not value:
                raise ClaudesError("API key cannot be empty; use 'clear' to remove it")
            if any(character in value for character in "\r\n\0"):
                raise ClaudesError("API key contains an invalid control character")
        backup(MODELS_FILE)
        provider["apiKey"] = value
        atomic_write_json(MODELS_FILE, data, 0o600)
    print(f"API key for {provider_id}: {'cleared' if not value else 'set'}")


def show_list(data: dict[str, Any]) -> None:
    active = str(data.get("activeProvider", "official"))
    for provider_id in sorted(data["providers"]):
        provider = data["providers"][provider_id]
        marker = "*" if provider_id == active else " "
        name = str(provider.get("name", provider_id))
        key_state = "not required" if provider_id == "official" else ("set" if provider.get("apiKey") else "missing key")
        print(f"{marker} {provider_id:<16} {name} [{key_state}]")


def show_status() -> None:
    data = load_models()
    selected = str(data.get("activeProvider", "official"))
    if SETTINGS_FILE.is_file():
        settings = load_json(SETTINGS_FILE)
        detected = detect_provider(data, settings)
    else:
        detected = "missing settings"
    provider = provider_config(data, selected)
    model = provider.get("models", {}).get("default", "Claude default")
    key_state = "not required" if selected == "official" else ("set" if provider.get("apiKey") else "missing")
    print("===== Claude Code provider status =====")
    print(f"Models file      : {MODELS_FILE}")
    print(f"Settings file    : {SETTINGS_FILE}")
    print(f"Selected provider: {selected}")
    print(f"Detected provider: {detected}")
    print(f"Default model    : {model}")
    print(f"API key          : {key_state}")
    print(f"Settings in sync : {'yes' if selected == detected else 'no'}")


def show_help() -> None:
    print(
        """Claude Code provider switcher

Commands:
  claudes list                       List providers
  claudes status                     Show selected and detected providers
  claudes use <provider>             Generate settings.json and switch provider
  claudes key <provider>             Enter an API key securely
  claudes key <provider> <key>       Set an API key from the command line
  claudes key <provider> clear       Remove a stored API key
  claudes help                       Show this help

Configuration:
  ~/.claude/models.json              Common settings, providers, models and keys
  ~/.claude/settings.json            Generated Claude Code settings

Environment overrides:
  CLAUDE_HOME                        Override ~/.claude
  CLAUDE_MODELS_FILE                 Override models.json path

Provider keys are stored in models.json. Keep that file private and do not commit real keys."""
    )


def parser() -> argparse.ArgumentParser:
    result = argparse.ArgumentParser(add_help=False)
    subparsers = result.add_subparsers(dest="command")
    subparsers.add_parser("status", add_help=False)
    subparsers.add_parser("list", add_help=False)
    subparsers.add_parser("help", add_help=False)
    use = subparsers.add_parser("use", add_help=False)
    use.add_argument("provider")
    key = subparsers.add_parser("key", add_help=False)
    key.add_argument("provider")
    key.add_argument("value", nargs="?")
    return result


def main() -> None:
    args = parser().parse_args()
    command = args.command or "status"
    if command == "status":
        show_status()
    elif command == "list":
        show_list(load_models())
    elif command == "use":
        use_provider(args.provider)
    elif command == "key":
        set_key(args.provider, args.value)
    else:
        show_help()


if __name__ == "__main__":
    try:
        main()
    except (ClaudesError, OSError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        raise SystemExit(1)
