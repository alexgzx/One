import { NextResponse } from "next/server";
import { getModelAliases, setModelAlias } from "@/models";
import { getDisabledModels } from "@/lib/disabledModelsDb";
import { AI_MODELS } from "@/shared/constants/config";
import { getProviderAlias, AI_PROVIDERS } from "@/shared/constants/providers";
import { getCapabilitiesForModel } from "open-sse/providers/capabilities.js";
import REGISTRY from "open-sse/providers/registry/index.js";

// Cache for dynamic passthrough models (free noAuth providers)
let DYNAMIC_MODEL_CACHE = null;
const DYNAMIC_MODEL_TTL_MS = 5 * 60 * 1000; // 5 min

async function fetchDynamicPassthroughModels() {
  const now = Date.now();
  if (DYNAMIC_MODEL_CACHE && (now - DYNAMIC_MODEL_CACHE.ts) < DYNAMIC_MODEL_TTL_MS) {
    return DYNAMIC_MODEL_CACHE.models;
  }

  const providers = REGISTRY.filter(
    (r) => r.passthroughModels && r.modelsFetcher && (r.noAuth || r.category === "free")
  );

  const results = [];
  await Promise.allSettled(
    providers.map(async (r) => {
      try {
        const res = await fetch(r.modelsFetcher.url, {
          headers: r.transport?.headers || {},
          signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) return;
        const data = await res.json();
        const modelList = data.data || data.models || data || [];
        const alias = r.uiAlias || r.alias;
        modelList.forEach((m) => {
          const mid = m.id || m.name;
          if (!mid) return;
          results.push({
            provider: alias,
            model: mid,
            name: m.name || mid,
            dynamic: true,
          });
        });
      } catch {
        // silently skip
      }
    })
  );

  DYNAMIC_MODEL_CACHE = { ts: now, models: results };
  return results;
}

// GET /api/models - Get models with aliases
export async function GET() {
  try {
    const modelAliases = await getModelAliases();
    const disabled = await getDisabledModels();

    const dynamicModels = await fetchDynamicPassthroughModels();

    const allModels = [...AI_MODELS, ...dynamicModels];
    const seen = new Set();
    const deduped = allModels.filter((m) => {
      const key = `${m.provider}/${m.model}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const models = deduped
      .filter((m) => {
        const alias = getProviderAlias(m.provider) || m.provider;
        const list = disabled[alias] || disabled[m.provider] || [];
        return !list.includes(m.model);
      })
      .map((m) => {
        const fullModel = `${m.provider}/${m.model}`;
        const c = getCapabilitiesForModel(m.provider, m.model);
        return {
          ...m,
          fullModel,
          alias: modelAliases[fullModel] || m.model,
          caps: { vision: c.vision, search: c.search, reasoning: c.reasoning },
        };
      });

    return NextResponse.json({ models });
  } catch (error) {
    console.log("Error fetching models:", error);
    return NextResponse.json({ error: "Failed to fetch models" }, { status: 500 });
  }
}

// PUT /api/models - Update model alias
export async function PUT(request) {
  try {
    const body = await request.json();
    const { model, alias } = body;

    if (!model || !alias) {
      return NextResponse.json({ error: "Model and alias required" }, { status: 400 });
    }

    const modelAliases = await getModelAliases();

    // Check if alias already exists for different model
    const existingModel = Object.entries(modelAliases).find(
      ([key, val]) => val === alias && key !== model
    );

    if (existingModel) {
      return NextResponse.json({ error: "Alias already in use" }, { status: 400 });
    }

    // Update alias
    await setModelAlias(model, alias);

    return NextResponse.json({ success: true, model, alias });
  } catch (error) {
    console.log("Error updating alias:", error);
    return NextResponse.json({ error: "Failed to update alias" }, { status: 500 });
  }
}
