/* Domaine — Free Cloudflare Workers AI Image-to-Image Proxy
 * Runs on Cloudflare's free daily Workers AI Neuron quota (no credit card required).
 * Endpoints:
 *   GET  /health      -> { ok: true, service: "domaine-ai-render" }
 *   POST /api/render  -> { imageBase64, prompt, strength?, appraisalPrompt? }
 *                        returns { imageDataUrl, appraisalText, model, strength }
 */

export interface Env {
  AI: {
    run(model: string, input: Record<string, unknown>): Promise<unknown>;
  };
}

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/(www\.)?heliniere\.fr$/i,
  /^http:\/\/localhost(:\d+)?$/i,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/i,
];

const MAX_BODY_BYTES = 3_500_000;
const IMG_MODEL = "@cf/runwayml/stable-diffusion-v1-5-img2img";
const TEXT_MODEL = "@cf/meta/llama-3.1-8b-instruct";

function getCorsHeaders(origin: string | null): Record<string, string> {
  const allowed = origin && ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(origin));
  return {
    "Access-Control-Allow-Origin": allowed ? origin! : "https://heliniere.fr",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function jsonResponse(data: unknown, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...getCorsHeaders(origin),
    },
  });
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function aiResultToBytes(result: unknown): Promise<Uint8Array> {
  if (result instanceof Uint8Array) return result;
  if (result instanceof ReadableStream) {
    const ab = await new Response(result).arrayBuffer();
    return new Uint8Array(ab);
  }
  if (result && typeof result === "object" && "image" in result && typeof (result as { image: unknown }).image === "string") {
    const b64 = (result as { image: string }).image;
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  throw new Error("Format de réponse Workers AI inattendu.");
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get("Origin");
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: getCorsHeaders(origin) });
    }

    if (request.method === "GET" && (url.pathname === "/health" || url.pathname === "/")) {
      return jsonResponse({ ok: true, service: "domaine-ai-render", model: IMG_MODEL }, 200, origin);
    }

    if (request.method !== "POST" || url.pathname !== "/api/render") {
      return jsonResponse({ error: "Not found" }, 404, origin);
    }

    const contentLength = Number(request.headers.get("Content-Length") || 0);
    if (contentLength > MAX_BODY_BYTES) {
      return jsonResponse({ error: "Image trop volumineuse (max 3,5 Mo)." }, 413, origin);
    }

    let body: {
      imageBase64?: string;
      prompt?: string;
      strength?: number;
      appraisalPrompt?: string;
    };
    try {
      const rawText = await request.text();
      if (rawText.length > MAX_BODY_BYTES) {
        return jsonResponse({ error: "Requête trop volumineuse." }, 413, origin);
      }
      body = JSON.parse(rawText);
    } catch {
      return jsonResponse({ error: "JSON invalide." }, 400, origin);
    }

    const rawB64 = String(body.imageBase64 || "").replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "").trim();
    const prompt = String(body.prompt || "").trim().slice(0, 1200);
    if (!rawB64) return jsonResponse({ error: "imageBase64 manquant." }, 400, origin);
    if (!prompt) return jsonResponse({ error: "prompt manquant." }, 400, origin);

    // Low strength keeps the 3D layout & silhouettes locked tightly while photorealizing textures
    const strength = Math.max(0.28, Math.min(0.75, Number(body.strength) || 0.48));
    const t0 = Date.now();

    try {
      // Enhance prompt slightly for SD1.5 architecture photography while preserving user intent
      const sdPrompt = `${prompt}, photorealistic architectural photography, Architectural Digest France, natural stone texture, realistic foliage, crisp sky, preserve exact layout and building positions, natural shadows, 8k`;

      const imgRes = await env.AI.run(IMG_MODEL, {
        prompt: sdPrompt.slice(0, 1400),
        image_b64: rawB64,
        strength,
        num_steps: 20,
        guidance: 7.5,
      });
      const imgBytes = await aiResultToBytes(imgRes);
      const imageDataUrl = `data:image/png;base64,${bytesToBase64(imgBytes)}`;

      // Optional concise French real-estate appraisal using free Llama 3.1 8B
      let appraisalText = "";
      if (body.appraisalPrompt) {
        try {
          const txtRes = await env.AI.run(TEXT_MODEL, {
            messages: [
              {
                role: "system",
                content: "Tu es un agent immobilier de prestige français (type Barnes). Réponds de manière concise en français (maximum 6 lignes) : fourchette de prix réaliste (€), 3 points forts, 1 conseil pour augmenter la valeur.",
              },
              {
                role: "user",
                content: String(body.appraisalPrompt).slice(0, 1600),
              },
            ],
            max_tokens: 260,
          }) as { response?: string };
          appraisalText = (txtRes?.response || "").trim();
        } catch (txtErr) {
          console.log(JSON.stringify({ event: "appraisal_skipped", error: String(txtErr) }));
        }
      }

      console.log(JSON.stringify({
        event: "render_ok",
        model: IMG_MODEL,
        strength,
        ms: Date.now() - t0,
        bytes: imgBytes.length,
      }));

      return jsonResponse({ imageDataUrl, appraisalText, model: IMG_MODEL, strength }, 200, origin);
    } catch (err) {
      console.log(JSON.stringify({ event: "render_error", error: String(err), ms: Date.now() - t0 }));
      return jsonResponse({ error: `Workers AI : ${String(err)}` }, 502, origin);
    }
  },
};
