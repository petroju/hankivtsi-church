// Cloudflare Worker for the church site: /api/admin goes to the pult's save function,
// everything else is served from the "site" folder (static assets).
import { onRequest } from "../functions/api/admin.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/admin") return onRequest({ request, env });
    return env.ASSETS.fetch(request);
  },
};
