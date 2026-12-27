# Domaine — Cloudflare Workers AI Proxy (`domaine-ai-render`)

Free **image-to-image** endpoint powered by Cloudflare Workers AI (`@cf/runwayml/stable-diffusion-v1-5-img2img` + `@cf/meta/llama-3.1-8b-instruct`). Runs on Cloudflare's **free daily Neuron quota** (no credit card required).

## Deploy (3 commands)

```bash
npm install --global cf
cf auth login
cd worker && cf deploy
```

`cf deploy` prints your live Worker URL, for example:
`https://domaine-ai-render.<your-subdomain>.workers.dev`

Then paste that URL into **Domaine** when clicking **« ✨ Générer directement ici »**, **or** set `DEFAULT_CLOUDFLARE_AI_ENDPOINT` in `js/valuation.js` so every player uses it automatically without any configuration.
