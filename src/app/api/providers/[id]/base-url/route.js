import { NextResponse } from "next/server";
import REGISTRY from "open-sse/providers/registry/index.js";
import { getSettings, updateSettings } from "@/lib/localDb";
import { invalidateProviderBaseUrlCache } from "open-sse/services/providerBaseUrls.js";

function resolveProvider(id) {
  return REGISTRY.find((r) => r.id === id || r.alias === id || r.uiAlias === id) || null;
}

// PUT /api/providers/[id]/base-url - Save or reset a provider-level API URL override
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    if (!/^[a-zA-Z0-9_-]+$/.test(String(id || ""))) {
      return NextResponse.json({ error: "Invalid provider id" }, { status: 400 });
    }
    // Compatible nodes are not in the registry; they can still store an override.
    const provider = resolveProvider(id);

    const body = await request.json();
    const raw = typeof body?.baseUrl === "string" ? body.baseUrl.trim() : "";

    if (raw) {
      let parsed;
      try {
        parsed = new URL(raw);
      } catch {
        return NextResponse.json({ error: "Invalid API URL" }, { status: 400 });
      }
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        return NextResponse.json({ error: "API URL must use http or https" }, { status: 400 });
      }
    }

    const key = provider ? (provider.uiAlias || provider.alias || provider.id) : id;
    const settings = await getSettings();
    const map = { ...(settings.providerBaseUrls || {}) };

    if (raw) map[key] = raw;
    else delete map[key];
    // Keep the registry id in sync only when it differs from the routing alias.
    if (provider && provider.id !== key) {
      if (raw) map[provider.id] = raw;
      else delete map[provider.id];
    }

    await updateSettings({ providerBaseUrls: map });
    invalidateProviderBaseUrlCache();

    return NextResponse.json({
      baseUrl: raw || provider?.transport?.baseUrl || "",
      key,
    });
  } catch (error) {
    console.log("Error updating provider API URL:", error);
    return NextResponse.json({ error: "Failed to update API URL" }, { status: 500 });
  }
}
