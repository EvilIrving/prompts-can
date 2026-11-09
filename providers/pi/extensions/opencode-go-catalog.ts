/**
 * Keep OpenCode Go's catalog to models.json only.
 *
 * models.json overlays the built-in opencode-go provider, so its full catalog
 * would otherwise appear in /model. A native provider with the same id replaces
 * that catalog — and with it the built-in api map, which is why this file once
 * carried its own `x-opencode-session` wrapper.
 *
 * Since pi 1.4.0 that header is upstream's job: `ModelRuntime.prepareRequest`
 * (and pi-ai's `Models.applyAuth`) add it from `options.sessionId` for any
 * request whose provider is opencode/opencode-go or whose host is opencode.ai,
 * whichever api adapter runs. Do not re-add a wrapper here. The 1.4.0 bug it
 * would recreate: a hand-copied model entry whose api no longer matched
 * models.json routed through a bare adapter, and every registry.streamSimple
 * caller (auto-name, subagents, cache warmer) got `400 MissingSessionID` while
 * interactive chat kept working.
 *
 * What this file must still do is declare a model for every api models.json
 * actually uses — composition only routes a model here when one of the declared
 * models uses that same api (`supportsBaseApi` in provider-composer) — and give
 * that api a streams implementation.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getAgentDir, type ExtensionAPI } from "@earendil-works/pi-coding-agent";
import {
	anthropicMessagesApi,
	createProvider,
	envApiKeyAuth,
	getApiProvider,
	googleGenerativeAIApi,
	openAICompletionsApi,
	openAIResponsesApi,
	type ProviderStreams,
} from "@earendil-works/pi-ai/compat";

const PROVIDER_ID = "opencode-go";

const CHAT_APIS: Record<string, () => ProviderStreams> = {
	"openai-completions": openAICompletionsApi,
	"openai-responses": openAIResponsesApi,
	"anthropic-messages": anthropicMessagesApi,
	"google-generative-ai": googleGenerativeAIApi,
};

type ConfiguredProvider = {
	name?: string;
	baseUrl?: string;
	api?: string;
	models?: Array<Record<string, unknown> & { id: string; api?: string; baseUrl?: string }>;
};

function configuredProvider(): ConfiguredProvider | undefined {
	try {
		const parsed = JSON.parse(readFileSync(join(getAgentDir(), "models.json"), "utf8")) as {
			providers?: Record<string, ConfiguredProvider>;
		};
		return parsed.providers?.[PROVIDER_ID];
	} catch {
		return undefined;
	}
}

export default function (pi: ExtensionAPI) {
	const configured = configuredProvider();
	const declared = (configured?.models ?? []).map((model) => ({
		...model,
		provider: PROVIDER_ID,
		api: model.api ?? configured?.api ?? "openai-completions",
		baseUrl: model.baseUrl ?? configured?.baseUrl,
	}));
	if (declared.length === 0) return;

	const api: Record<string, ProviderStreams> = {};
	for (const name of new Set(declared.map((model) => model.api))) {
		const streams = CHAT_APIS[name]?.() ?? getApiProvider(name);
		if (!streams) throw new Error(`opencode-go: no streams implementation for api "${name}"`);
		api[name] = streams;
	}

	pi.registerProvider(
		createProvider({
			id: PROVIDER_ID,
			name: configured?.name ?? "OpenCode Go",
			auth: { apiKey: envApiKeyAuth("OpenCode API key", ["OPENCODE_API_KEY"]) },
			models: declared,
			api,
		}),
	);
}
