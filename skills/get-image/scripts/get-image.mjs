#!/usr/bin/env node

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.join(SCRIPT_DIR, ".env");
const DEFAULT_BASE_URL = "https://api.shu.cool/v1";
const DEFAULT_MODEL = "gpt-image-2.5-flare";
const MODEL_ALIASES = new Map([
  ["2", "gpt-image-2"],
  ["gpt-image-2", "gpt-image-2"],
  ["flare", "gpt-image-2.5-flare"],
  ["gpt-image-2.5-flare", "gpt-image-2.5-flare"],
  ["sunburst", "gpt-image-2.5-sunburst"],
  ["gpt-image-2.5-sunburst", "gpt-image-2.5-sunburst"],
]);

const HELP = `get-image - generate an image with an OpenAI-compatible Images API

Usage:
  node scripts/get-image.mjs --prompt TEXT --output FILE [options]
  node scripts/get-image.mjs --prompt-file FILE --output FILE [options]

Options:
  -p, --prompt TEXT       Image prompt
      --prompt-file FILE  Read the prompt from a UTF-8 file
  -o, --output FILE       Output image path (default: ./generated-images/image-TIMESTAMP.png)
  -m, --model MODEL       2, flare, sunburst, or a full supported model ID
                          (default: flare)
      --size WIDTHxHEIGHT Image size (default: 1024x1024)
      --quality VALUE     API quality value (default: high)
      --format FORMAT     png, jpeg, or webp (default: inferred from output, else png)
      --transparent       Request genuine alpha transparency in the prompt; forces PNG
      --base-url URL      Override GET_IMAGE_BASE_URL / OPENAI_BASE_URL
      --timeout SECONDS   Request timeout (default: 300)
      --dry-run           Print the request URL/body without making a request
      --list-models       Print supported model aliases
  -h, --help              Show this help

Environment:
  The script automatically loads scripts/.env. Shell variables override that file.
  GET_IMAGE_API_KEY       Required API key
  GET_IMAGE_BASE_URL      Base URL (default: https://api.shu.cool/v1)
  OPENAI_API_KEY          Fallback API key variable
  OPENAI_BASE_URL         Fallback base URL variable
`;

function parseEnvValue(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

async function loadLocalEnv() {
  let source;
  try {
    source = await readFile(ENV_PATH, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return;
    fail(`Could not read ${ENV_PATH}: ${error.message}`);
  }

  for (const rawLine of source.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator <= 0) continue;
    const key = line.slice(0, separator).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    if (process.env[key] === undefined) {
      process.env[key] = parseEnvValue(line.slice(separator + 1));
    }
  }
}

function fail(message, exitCode = 1) {
  console.error(`Error: ${message}`);
  process.exit(exitCode);
}

function takeValue(argv, index, flag) {
  const value = argv[index + 1];
  if (!value || value.startsWith("--")) {
    fail(`${flag} requires a value.`);
  }
  return value;
}

function parseArgs(argv) {
  const options = {
    model: process.env.GET_IMAGE_MODEL || DEFAULT_MODEL,
    size: "1024x1024",
    quality: "high",
    timeout: 300,
    transparent: false,
    dryRun: false,
    listModels: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    switch (arg) {
      case "-h":
      case "--help":
        console.log(HELP);
        process.exit(0);
      case "--list-models":
        options.listModels = true;
        break;
      case "-p":
      case "--prompt":
        options.prompt = takeValue(argv, i, arg);
        i += 1;
        break;
      case "--prompt-file":
        options.promptFile = takeValue(argv, i, arg);
        i += 1;
        break;
      case "-o":
      case "--output":
        options.output = takeValue(argv, i, arg);
        i += 1;
        break;
      case "-m":
      case "--model":
        options.model = takeValue(argv, i, arg);
        i += 1;
        break;
      case "--size":
        options.size = takeValue(argv, i, arg);
        i += 1;
        break;
      case "--quality":
        options.quality = takeValue(argv, i, arg);
        i += 1;
        break;
      case "--format":
        options.format = takeValue(argv, i, arg).toLowerCase();
        i += 1;
        break;
      case "--transparent":
        options.transparent = true;
        break;
      case "--base-url":
        options.baseUrl = takeValue(argv, i, arg);
        i += 1;
        break;
      case "--timeout":
        options.timeout = Number(takeValue(argv, i, arg));
        i += 1;
        break;
      case "--dry-run":
        options.dryRun = true;
        break;
      default:
        fail(`Unknown argument: ${arg}. Use --help for usage.`);
    }
  }

  return options;
}

function resolveModel(value) {
  const model = MODEL_ALIASES.get(value.toLowerCase());
  if (!model) {
    fail(`Unsupported model "${value}". Use 2, flare, or sunburst.`);
  }
  return model;
}

function formatFromOutput(output) {
  const extension = path.extname(output).toLowerCase();
  if (extension === ".jpg" || extension === ".jpeg") return "jpeg";
  if (extension === ".webp") return "webp";
  if (extension === ".png") return "png";
  return undefined;
}

function extensionForFormat(format) {
  if (format === "jpeg") return ".jpg";
  return `.${format}`;
}

function defaultOutput(format) {
  const stamp = new Date().toISOString().replaceAll(":", "-").replaceAll(".", "-");
  return path.join(process.cwd(), "generated-images", `image-${stamp}${extensionForFormat(format)}`);
}

function transparencyPrompt(prompt) {
  return `${prompt.trim()}\n\nOutput requirement: isolate the subject on a genuinely transparent background with a real alpha channel. Preserve a complete clean silhouette, smooth antialiased edges, and transparent padding. Do not draw a checkerboard, white backdrop, colored backdrop, room, surface, frame, or cast shadow. Return a PNG with transparency outside the subject.`;
}

async function readPrompt(options) {
  if (options.prompt && options.promptFile) {
    fail("Use either --prompt or --prompt-file, not both.");
  }
  if (options.promptFile) {
    return (await readFile(path.resolve(options.promptFile), "utf8")).trim();
  }
  return options.prompt?.trim() || "";
}

function redactErrorText(text, apiKey) {
  return text.replaceAll(apiKey, "[REDACTED]").slice(0, 4000);
}

async function saveImage(data, output, apiKey, timeoutMs) {
  if (data.b64_json) {
    await writeFile(output, Buffer.from(data.b64_json, "base64"));
    return;
  }

  if (data.url) {
    const response = await fetch(data.url, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) {
      const message = redactErrorText(await response.text(), apiKey);
      fail(`Image download failed with HTTP ${response.status}: ${message}`);
    }
    await writeFile(output, Buffer.from(await response.arrayBuffer()));
    return;
  }

  fail("The API response contained neither b64_json nor an image URL.");
}

async function main() {
  await loadLocalEnv();
  const options = parseArgs(process.argv.slice(2));

  if (options.listModels) {
    console.log("2         gpt-image-2");
    console.log("flare     gpt-image-2.5-flare");
    console.log("sunburst  gpt-image-2.5-sunburst");
    return;
  }

  if (!Number.isFinite(options.timeout) || options.timeout <= 0) {
    fail("--timeout must be a positive number of seconds.");
  }
  if (!/^\d+x\d+$/.test(options.size)) {
    fail("--size must use WIDTHxHEIGHT, for example 1024x1024.");
  }

  const model = resolveModel(options.model);
  let prompt = await readPrompt(options);
  if (!prompt) fail("A non-empty --prompt or --prompt-file is required.");

  const outputFormat = options.output ? formatFromOutput(options.output) : undefined;
  if (options.output && !outputFormat) {
    fail("--output must end in .png, .jpg, .jpeg, or .webp.");
  }

  let format = options.format || outputFormat || "png";
  if (!new Set(["png", "jpeg", "webp"]).has(format)) {
    fail("--format must be png, jpeg, or webp.");
  }
  if (options.format && outputFormat && options.format !== outputFormat) {
    fail(`--format ${options.format} does not match the output filename ${options.output}.`);
  }

  if (options.transparent) {
    if (options.output && path.extname(options.output).toLowerCase() !== ".png") {
      fail("--transparent requires an output filename ending in .png.");
    }
    format = "png";
    prompt = transparencyPrompt(prompt);
  }

  const output = path.resolve(options.output || defaultOutput(format));
  const baseUrl = (
    options.baseUrl ||
    process.env.GET_IMAGE_BASE_URL ||
    process.env.OPENAI_BASE_URL ||
    DEFAULT_BASE_URL
  ).replace(/\/+$/, "");
  const requestUrl = `${baseUrl}/images/generations`;
  const body = {
    model,
    prompt,
    n: 1,
    size: options.size,
    quality: options.quality,
    output_format: format,
  };

  if (options.dryRun) {
    console.log(JSON.stringify({ requestUrl, output, body }, null, 2));
    return;
  }

  const apiKey = process.env.GET_IMAGE_API_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    fail(`No API key was found. Ask the user for a key, then save it as GET_IMAGE_API_KEY in ${ENV_PATH}.`);
  }

  let response;
  try {
    response = await fetch(requestUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(options.timeout * 1000),
    });
  } catch (error) {
    if (error.name === "TimeoutError") {
      fail(`The image request timed out after ${options.timeout} seconds.`);
    }
    fail(`The image request failed: ${redactErrorText(String(error.message || error), apiKey)}`);
  }

  const responseText = await response.text();
  let responseJson;
  try {
    responseJson = JSON.parse(responseText);
  } catch {
    fail(`The API returned non-JSON HTTP ${response.status}: ${redactErrorText(responseText, apiKey)}`);
  }

  if (!response.ok) {
    const message = responseJson.error?.message || responseJson.message || responseText;
    fail(`The API returned HTTP ${response.status}: ${redactErrorText(String(message), apiKey)}`);
  }

  const image = responseJson.data?.[0];
  if (!image) fail("The API returned no image data.");

  await mkdir(path.dirname(output), { recursive: true });
  await saveImage(image, output, apiKey, options.timeout * 1000);

  console.log(`Generated with ${model}`);
  console.log(output);
}

main().catch((error) => fail(error.stack || error.message || String(error)));
