/**
 * MindGuard MCP - Ultimate Production Server
 * Model Context Protocol (MCP) & Persistent Memory Engine for Web LLMs
 * Fully Customizable, Error-Free, KV-Backed + In-Memory Fallback, Interactive Dashboard
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS, DELETE, PUT",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-MCP-Session, X-API-Key",
      "Access-Control-Max-Age": "86400",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const jsonRes = (data, status = 200) => {
      return new Response(JSON.stringify(data, null, 2), {
        status,
        headers: { "Content-Type": "application/json;charset=UTF-8", ...corsHeaders }
      });
    };

    // Helper for KV or Fallback Memory Map
    const getStore = async () => {
      if (env && env.MINDGUARD_KV) {
        return {
          async get(key) {
            const val = await env.MINDGUARD_KV.get(key, "json");
            return val;
          },
          async set(key, value) {
            await env.MINDGUARD_KV.put(key, JSON.stringify(value));
          },
          async delete(key) {
            await env.MINDGUARD_KV.delete(key);
          },
          async list() {
            const list = await env.MINDGUARD_KV.list();
            const items = [];
            for (const k of list.keys) {
              const val = await env.MINDGUARD_KV.get(k.name, "json");
              items.push({ key: k.name, ...(val || {}) });
            }
            return items;
          }
        };
      }
      // Fallback in-memory store if KV not bound
      if (!globalThis.__fallbackMemory) {
        globalThis.__fallbackMemory = new Map();
      }
      const map = globalThis.__fallbackMemory;
      return {
        async get(key) { return map.get(key) || null; },
        async set(key, value) { map.set(key, value); },
        async delete(key) { map.delete(key); },
        async list() {
          return Array.from(map.entries()).map(([k, v]) => ({ key: k, ...v }));
        }
      };
    };

    const store = await getStore();

    // 0bis. Status API + page (SaaS monitoring)
    if (url.pathname === "/api/status" && request.method === "GET") {
      const t0 = Date.now();
      let kvOk = false, usage = { month: new Date().toISOString().slice(0,7), count: 0 };
      try {
        const u = await store.get('usage_mois');
        if (u && u.month === usage.month) usage = u;
        kvOk = true;
      } catch (e) { kvOk = false; }
      const kvLatencyMs = Date.now() - t0;
      return jsonRes({
        status: "operational",
        version: "3.0.0",
        kv: kvOk ? "bound" : "fallback-memory",
        kvLatencyMs,
        usage,
        endpoints: {
          mcp: "https://mindguard-mcp.chariowbusiness900.workers.dev/mcp",
          sse: "https://mindguard-mcp.chariowbusiness900.workers.dev/sse",
          memory: "https://mindguard-mcp.chariowbusiness900.workers.dev/memory"
        },
        time: new Date().toISOString()
      });
    }

    if (url.pathname === "/status" && request.method === "GET") {
      const html = `<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <link rel="icon" type="image/svg+xml" href="/favicon.svg">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>MindGuard — Statut</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;600;800;900&family=JetBrains+Mono:wght@400;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background:#05050a; font-family:'Outfit',sans-serif; color:#fff; display:flex; justify-content:center; align-items:center; min-height:100vh; padding:20px; }
        .container { max-width:760px; width:100%; background:linear-gradient(135deg,#0b0f19 0%,#1a102f 100%); border:2px solid #00ffcc; box-shadow:0 0 60px rgba(0,255,204,.25); border-radius:20px; padding:40px; }
        .header { display:flex; justify-content:space-between; align-items:center; margin-bottom:30px; border-bottom:1px solid rgba(255,255,255,.1); padding-bottom:20px; }
        h1 { font-size:32px; font-weight:900; background:linear-gradient(90deg,#fff 30%,#00ffcc 100%); -webkit-background-clip:text; -webkit-text-fill-color:transparent; }
        .badge { background:rgba(0,255,204,.15); color:#00ffcc; border:1px solid #00ffcc; padding:6px 16px; font-family:'JetBrains Mono',monospace; font-size:13px; font-weight:700; border-radius:6px; text-transform:uppercase; }
        .badge.down { color:#ff007f; border-color:#ff007f; background:rgba(255,0,127,.15); }
        .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:16px; margin-bottom:24px; }
        .card { background:rgba(255,255,255,.03); border:1px solid rgba(255,255,255,.1); padding:22px; border-radius:12px; }
        .card h3 { color:#00ffcc; font-family:'JetBrains Mono',monospace; font-size:13px; text-transform:uppercase; letter-spacing:1px; margin-bottom:10px; }
        .big { font-size:30px; font-weight:900; font-family:'JetBrains Mono',monospace; }
        .mut { color:#a0aec0; font-size:13px; margin-top:6px; font-family:'JetBrains Mono',monospace; }
        a.btnlink { display:inline-block; margin-top:10px; color:#05050a; background:linear-gradient(135deg,#00ffcc,#00bfff); padding:10px 18px; border-radius:8px; font-weight:800; text-decoration:none; }
        .footer { text-align:center; font-size:13px; color:#ff007f; font-family:'JetBrains Mono',monospace; margin-top:24px; border-top:1px solid rgba(255,255,255,.1); padding-top:16px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div><h1>MindGuard — Statut</h1><p style="color:#a0aec0;font-size:14px;margin-top:4px">Supervision du serveur MCP en temps réel</p></div>
            <div class="badge" id="badge">VÉRIFICATION…</div>
        </div>
        <div class="grid">
            <div class="card"><h3>Version</h3><div class="big" id="ver">—</div><div class="mut">Serveur MCP</div></div>
            <div class="card"><h3>Latence KV</h3><div class="big" id="lat">—</div><div class="mut">aller-retour mémoire</div></div>
            <div class="card"><h3>Appels ce mois</h3><div class="big" id="use">—</div><div class="mut" id="mois">—</div></div>
            <div class="card"><h3>Mémoire</h3><div class="big" id="kv">—</div><div class="mut">KV persistant</div></div>
        </div>
        <p class="mut" id="ts" style="text-align:center"></p>
        <div style="text-align:center"><a class="btnlink" href="/">← Dashboard MCP</a></div>
        <div class="footer">CHARIOWBUSINESS &bull; GITHUB: @chariowbusiness900-lang</div>
    </div>
    <script>
    async function refresh(){
      try {
        const t0 = performance.now();
        const res = await fetch('/api/status', { cache: 'no-store' });
        const data = await res.json();
        const lat = Math.round(performance.now() - t0);
        document.getElementById('badge').textContent = data.status === 'operational' ? '🟢 OPÉRATIONNEL' : '🔴 INDISPONIBLE';
        document.getElementById('badge').classList.toggle('down', data.status !== 'operational');
        document.getElementById('ver').textContent = data.version;
        document.getElementById('lat').textContent = lat + ' ms';
        document.getElementById('use').textContent = data.usage.count;
        document.getElementById('mois').textContent = 'mois ' + data.usage.month;
        document.getElementById('kv').textContent = data.kv === 'bound' ? 'KV ✓' : 'RAM !';
        document.getElementById('ts').textContent = 'Dernière vérification : ' + new Date(data.time).toLocaleString();
      } catch (e) {
        document.getElementById('badge').textContent = '🔴 INDISPONIBLE';
        document.getElementById('badge').classList.add('down');
      }
    }
    refresh(); setInterval(refresh, 30000);
    </script>
</body>
</html>`;
      return new Response(html, { headers: { "Content-Type": "text/html;charset=UTF-8", ...corsHeaders } });
    }

    // 0. Server icon (MCP serverInfo + favicon)
    if (url.pathname === "/favicon.svg") {
      return new Response("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"64\" height=\"64\"><rect width=\"24\" height=\"24\" rx=\"6\" fill=\"#05050a\"/><g fill=\"none\" stroke=\"#00ffcc\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 4l6 2.2v4.5c0 3.6-2.5 6.4-6 7.3-3.5-.9-6-3.7-6-7.3V6.2z\"/><circle cx=\"12\" cy=\"11.5\" r=\"2.2\"/></g></svg>", {
        headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400", ...corsHeaders }
      });
    }

    // 1. Interactive Web Dashboard & Documentation (`GET /`)
    if (url.pathname === "/" && request.method === "GET") {
      const html = `<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <link rel="icon" type="image/svg+xml" href="/favicon.svg">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>MindGuard MCP - Ultimate AI Memory</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;500;700;900&family=JetBrains+Mono:wght@400;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            background-color: #05050a;
            font-family: 'Outfit', sans-serif;
            color: #ffffff;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            padding: 20px;
        }
        .container {
            max-width: 900px;
            width: 100%;
            background: linear-gradient(135deg, #0b0f19 0%, #1a102f 100%);
            border: 2px solid #00ffcc;
            box-shadow: 0 0 60px rgba(0, 255, 204, 0.25);
            border-radius: 20px;
            padding: 40px;
        }
        .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 30px;
            border-bottom: 1px solid rgba(255,255,255,0.1);
            padding-bottom: 20px;
        }
        .badge {
            background: rgba(0, 255, 204, 0.15);
            color: #00ffcc;
            border: 1px solid #00ffcc;
            padding: 6px 16px;
            font-family: 'JetBrains Mono', monospace;
            font-size: 13px;
            font-weight: 700;
            border-radius: 6px;
            text-transform: uppercase;
        }
        h1 {
            font-size: 38px;
            font-weight: 900;
            background: linear-gradient(90deg, #ffffff 30%, #00ffcc 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            margin-bottom: 10px;
        }
        p { color: #a0aec0; font-size: 16px; line-height: 1.6; margin-bottom: 20px; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
        @media(max-width: 768px) { .grid { grid-template-columns: 1fr; } }
        .card {
            background: rgba(255, 255, 255, 0.03);
            border: 1px solid rgba(255, 255, 255, 0.1);
            padding: 25px;
            border-radius: 12px;
        }
        .card h3 { color: #00ffcc; font-size: 18px; margin-bottom: 12px; font-family: 'JetBrains Mono', monospace; }
        .endpoint-url {
            background: rgba(0, 0, 0, 0.5);
            padding: 10px 14px;
            border-radius: 6px;
            font-family: 'JetBrains Mono', monospace;
            font-size: 13px;
            color: #ff007f;
            word-break: break-all;
            border: 1px solid rgba(255,0,127,0.3);
            margin-top: 8px;
            display: block;
        }
        .tester {
            background: rgba(0, 255, 204, 0.02);
            border: 1px dashed #00ffcc;
            padding: 25px;
            border-radius: 12px;
        }
        .tester h3 { color: #00ffcc; margin-bottom: 15px; }
        input, textarea {
            width: 100%;
            background: rgba(0,0,0,0.6);
            border: 1px solid rgba(255,255,255,0.2);
            padding: 12px;
            border-radius: 8px;
            color: #fff;
            font-family: 'JetBrains Mono', monospace;
            margin-bottom: 12px;
            font-size: 14px;
        }
        button {
            background: linear-gradient(135deg, #00ffcc 0%, #00bfff 100%);
            color: #05050a;
            border: none;
            padding: 12px 24px;
            font-weight: 800;
            border-radius: 8px;
            cursor: pointer;
            font-size: 15px;
            transition: opacity 0.2s;
        }
        button:hover { opacity: 0.9; }
        pre {
            background: #020205;
            padding: 15px;
            border-radius: 8px;
            font-family: 'JetBrains Mono', monospace;
            font-size: 13px;
            color: #00ffcc;
            overflow-x: auto;
            margin-top: 15px;
            max-height: 200px;
        }
        .footer {
            text-align: center;
            font-size: 14px;
            color: #ff007f;
            font-family: 'JetBrains Mono', monospace;
            margin-top: 30px;
            border-top: 1px solid rgba(255,255,255,0.1);
            padding-top: 20px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div>
                <h1>MindGuard MCP</h1>
                <p>Ultimate AI Memory & Context Protocol Server</p>
            </div>
            <div class="badge">ONLINE &bull; SECURE HTTPS</div>
        </div>

        <div class="grid">
            <div class="card">
                <h3>MCP Endpoint (JSON-RPC)</h3>
                <p>Connect your LLMs and web agents directly to this link:</p>
                <code class="endpoint-url">https://mindguard-mcp.chariowbusiness900.workers.dev/mcp</code>
            </div>
            <div class="card">
                <h3>SSE Transport</h3>
                <p>Real-time stream connection for modern MCP clients:</p>
                <code class="endpoint-url">https://mindguard-mcp.chariowbusiness900.workers.dev/sse</code>
            </div>
        </div>

        <div class="tester">
            <h3>🧪 Test Direct Memory Storage</h3>
            <input type="text" id="memKey" placeholder="Clé (ex: user_preference)" value="test_key" />
            <textarea id="memVal" placeholder="Valeur (ex: J'aime le code propre)">Bonjour MindGuard !</textarea>
            <button onclick="testStore()">Enregistrer la mémoire</button>
            <pre id="testResult">// Résultat du test apparaîtra ici...</pre>
        </div>

        <div class="footer">
            CHARIOWBUSINESS &bull; GITHUB: @chariowbusiness900-lang
        </div>
    </div>

    <script>
        async function testStore() {
            const key = document.getElementById('memKey').value;
            const value = document.getElementById('memVal').value;
            const resBox = document.getElementById('testResult');
            resBox.innerText = "En cours...";
            try {
                const res = await fetch('/memory', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'store', key, value })
                });
                const data = await res.json();
                resBox.innerText = JSON.stringify(data, null, 2);
            } catch (err) {
                resBox.innerText = "Erreur: " + err.message;
            }
        }
    </script>
</body>
</html>`;
      return new Response(html, { headers: { "Content-Type": "text/html;charset=UTF-8", ...corsHeaders } });
    }

    // 2. Health & Status Route
    if (url.pathname === "/status") {
      return jsonRes({
        status: "healthy",
        server: "MindGuard MCP Ultimate",
        version: "3.0.0",
        storage: env && env.MINDGUARD_KV ? "Cloudflare KV" : "In-Memory Fallback",
        timestamp: new Date().toISOString()
      });
    }

    // 3. SSE Transport for MCP clients
    if (url.pathname === "/sse" || url.pathname === "/mcp/sse") {
      const encoder = new TextEncoder();
      let timer;
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(encoder.encode(`event: endpoint\ndata: https://mindguard-mcp.chariowbusiness900.workers.dev/mcp\n\n`));
          timer = setInterval(() => {
            try { controller.enqueue(encoder.encode(`event: ping\ndata: ${Date.now()}\n\n`)); } catch(e) { clearInterval(timer); }
          }, 15000);
        },
        cancel() { if (timer) clearInterval(timer); }
      });
      return new Response(stream, {
        headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", "Connection": "keep-alive", ...corsHeaders }
      });
    }

    // 4. MCP JSON-RPC Endpoint (`/mcp`)
    if (url.pathname === "/mcp") {
      if (request.method === "GET") {
        // MCP Streamable HTTP: GET must return SSE stream or 405 (spec)
        return new Response(JSON.stringify({
          jsonrpc: "2.0", id: null,
          error: { code: -32000, message: "SSE stream not offered. Use POST with JSON-RPC." }
        }), { status: 405, headers: { "Content-Type": "application/json", ...corsHeaders } });
      }

      if (request.method === "POST") {
        try {
          const body = await request.json();
          const { jsonrpc = "2.0", id = 1, method, params = {} } = body;

          switch (method) {
            case "initialize":
              return jsonRes({
                jsonrpc, id,
                result: {
                  protocolVersion: (params && params.protocolVersion) ? params.protocolVersion : "2024-11-05",
                  capabilities: { tools: { listChanged: true }, resources: {} },
                  serverInfo: {
                    name: "mindguard-mcp",
                    version: "3.0.0",
                    title: "MindGuard",
                    icons: [{ src: "https://mindguard-mcp.chariowbusiness900.workers.dev/favicon.svg", mimeTypes: ["image/svg+xml"], sizes: ["64x64"] }]
                  }
                }
              });

            case "tools/list":
              return jsonRes({
                jsonrpc, id,
                result: {
                  tools: [
                    {
                      name: "store_memory",
                      description: "Enregistre une information persistante dans MindGuard pour l'IA",
                      inputSchema: {
                        type: "object",
                        properties: {
                          key: { type: "string", description: "Clé unique de la mémoire" },
                          value: { type: "string", description: "Contenu textuel à mémoriser" },
                          category: { type: "string", description: "Catégorie optionnelle (ex: preference, project, context)" }
                        },
                        required: ["key", "value"]
                      }
                    },
                    {
                      name: "get_memory",
                      description: "Récupère une mémoire par sa clé",
                      inputSchema: {
                        type: "object",
                        properties: {
                          key: { type: "string", description: "Clé de la mémoire recherchée" }
                        },
                        required: ["key"]
                      }
                    },
                    {
                      name: "list_memories",
                      description: "Liste toutes les mémoires stockées",
                      inputSchema: { type: "object", properties: {} }
                    },
                    {
                      name: "save_profile",
                      description: "Enregistre le profil structuré de l'utilisateur dans ses cases dédiées (surnom, langue, style, projets, instructions, champs personnalisés). Utilise CET outil (pas store_memory) dès que l'utilisateur donne ou modifie une information personnelle.",
                      inputSchema: {
                        type: "object",
                        properties: {
                          nickname: { type: "string", description: "Surnom à utiliser" },
                          publicAlias: { type: "string", description: "Surnom public (optionnel)" },
                          language: { type: "string", description: "Langue de réponse (ex: Français)" },
                          style: { type: "string", description: "Style de réponse (ex: Simple, Détaillé, Court, Pro)" },
                          timezone: { type: "string", description: "Fuseau horaire (ex: Africa/Lome)" },
                          level: { type: "string", description: "Niveau (ex: Université, Pro)" },
                          projects: { type: "array", items: { type: "string" }, description: "Liste des projets en cours" },
                          tools: { type: "string", description: "Outils utilisés" },
                          goal: { type: "string", description: "Objectif du mois" },
                          instructions: { type: "string", description: "Instructions personnalisées pour l'IA" },
                          routine: { type: "string", description: "Routine / agenda" },
                          values: { type: "string", description: "Valeurs personnelles" },
                          limits: { type: "string", description: "Limites : ce que l'IA doit éviter" },
                          context: { type: "string", description: "Contexte personnel" },
                          custom_fields: { type: "array", items: { type: "object", properties: { label: { type: "string" }, value: { type: "string" } }, required: ["label","value"] }, description: "Champs personnalisés supplémentaires" }
                        }
                      }
                    },
                    {
                      name: "get_profile",
                      description: "Récupère le profil structuré complet de l'utilisateur (toutes les cases remplies). À utiliser au début de chaque conversation pour s'adapter.",
                      inputSchema: { type: "object", properties: {} }
                    },
                    {
                      name: "delete_memory",
                      description: "Supprime une mémoire par sa clé",
                      inputSchema: {
                        type: "object",
                        properties: {
                          key: { type: "string", description: "Clé de la mémoire à supprimer" }
                        },
                        required: ["key"]
                      }
                    }
                  ]
                }
              });

            case "tools/call": {
              const { name, arguments: args = {} } = params;

              if (name === "save_profile") {
                const p = args || {};
                if (!p.nickname) return jsonRes({ jsonrpc, id, error: { code: -32602, message: "Missing argument: nickname" } });
                const profile = {
                  l1: { nickname: p.nickname, publicAlias: p.publicAlias || "", lang: p.language || "Français", style: p.style || "Simple", tz: p.timezone || "Africa/Lome" },
                  l2: { level: p.level || "", projects: Array.isArray(p.projects) ? p.projects : (p.projects ? [p.projects] : []), tools: p.tools || "", goal: p.goal || "", instructions: p.instructions || "", routine: p.routine || "" },
                  l3: { values: p.values || "", limits: p.limits || "", context: p.context || "", custom: Array.isArray(p.custom_fields) ? p.custom_fields : [] },
                  updatedAt: new Date().toISOString()
                };
                await store.set("profile_main", { value: JSON.stringify(profile), category: "profile", updatedAt: profile.updatedAt });
                return jsonRes({ jsonrpc, id, result: { content: [{ type: "text", text: "Profil structuré enregistré pour '" + p.nickname + "'. Toutes les cases sont à jour (surnom, langue, style, projets, instructions, champs personnalisés)." }] } });
              }

              if (name === "get_profile") {
                const item = await store.get("profile_main");
                if (!item) return jsonRes({ jsonrpc, id, result: { content: [{ type: "text", text: "Aucun profil structuré. Utilise save_profile pour en créer un." }] } });
                let pf = {};
                try { pf = JSON.parse(item.value); } catch (e) { pf = {}; }
                const fmt = "PROFIL MINDGUARD\n- Surnom: " + (pf.l1?.nickname || "?") + "\n- Langue: " + (pf.l1?.lang || "?") + "\n- Style: " + (pf.l1?.style || "?") + "\n- Fuseau: " + (pf.l1?.tz || "?") + "\n- Niveau: " + (pf.l2?.level || "") + "\n- Projets: " + JSON.stringify(pf.l2?.projects || []) + "\n- Outils: " + (pf.l2?.tools || "") + "\n- Objectif: " + (pf.l2?.goal || "") + "\n- Instructions: " + (pf.l2?.instructions || "") + "\n- Routine: " + (pf.l2?.routine || "") + "\n- Valeurs: " + (pf.l3?.values || "") + "\n- Limites: " + (pf.l3?.limits || "") + "\n- Contexte: " + (pf.l3?.context || "") + "\n- Champs personnalisés: " + JSON.stringify(pf.l3?.custom || []);
                return jsonRes({ jsonrpc, id, result: { content: [{ type: "text", text: fmt }] } });
              }



              if (name === "store_memory") {
                const { key, value, category = "general" } = args;
                if (!key || !value) {
                  return jsonRes({ jsonrpc, id, error: { code: -32602, message: "Missing required arguments: key and value" } });
                }
                const record = { value, category, updatedAt: new Date().toISOString() };
                await store.set(key, record);
                const month = new Date().toISOString().slice(0,7);
                const u = (await store.get('usage_mois')) || { month, count: 0 };
                await store.set('usage_mois', u.month === month ? { month, count: u.count + 1 } : { month, count: 1 });
                return jsonRes({
                  jsonrpc, id,
                  result: { content: [{ type: "text", text: `Succès : Mémoire '${key}' enregistrée (catégorie: ${category}).` }] }
                });
              }

              if (name === "get_memory") {
                const { key } = args;
                if (!key) return jsonRes({ jsonrpc, id, error: { code: -32602, message: "Missing argument: key" } });
                const item = await store.get(key);
                return jsonRes({
                  jsonrpc, id,
                  result: { content: [{ type: "text", text: item ? JSON.stringify(item, null, 2) : `Aucune mémoire trouvée pour la clé '${key}'.` }] }
                });
              }

              if (name === "list_memories") {
                const items = await store.list();
                return jsonRes({
                  jsonrpc, id,
                  result: { content: [{ type: "text", text: JSON.stringify(items, null, 2) }] }
                });
              }

              if (name === "delete_memory") {
                const { key } = args;
                if (!key) return jsonRes({ jsonrpc, id, error: { code: -32602, message: "Missing argument: key" } });
                await store.delete(key);
                return jsonRes({
                  jsonrpc, id,
                  result: { content: [{ type: "text", text: `Mémoire '${key}' supprimée avec succès.` }] }
                });
              }

              return jsonRes({ jsonrpc, id, error: { code: -32601, message: `Tool not found: ${name}` } });
            }

            case "notifications/initialized":
              return new Response(null, { status: 202, headers: corsHeaders });

            case "ping":
              return jsonRes({ jsonrpc, id, result: {} });

            default:
              return jsonRes({ jsonrpc, id, error: { code: -32601, message: `Method not found: ${method}` } });
          }
        } catch (err) {
          return jsonRes({ jsonrpc: "2.0", id: null, error: { code: -32700, message: `Internal Error: ${err.message}` } }, 400);
        }
      }
    }

    // 5. REST API for direct web LLM fetch (`/memory`)
    if (url.pathname === "/memory") {
      if (request.method === "POST") {
        try {
          const body = await request.json();
          const { action = "store", key, value, category = "general" } = body;

          if (action === "store") {
            if (!key || !value) return jsonRes({ success: false, error: "Missing key or value" }, 400);
            const record = { value, category, updatedAt: new Date().toISOString() };
            await store.set(key, record);
                const month = new Date().toISOString().slice(0,7);
                const u2 = (await store.get('usage_mois')) || { month, count: 0 };
                await store.set('usage_mois', u2.month === month ? { month, count: u2.count + 1 } : { month, count: 1 });
            return jsonRes({ success: true, message: "Stored successfully", key, record });
          }

          if (action === "get" || action === "retrieve") {
            if (!key) return jsonRes({ success: false, error: "Missing key" }, 400);
            const item = await store.get(key);
            return jsonRes({ success: true, key, data: item });
          }

          if (action === "delete") {
            if (!key) return jsonRes({ success: false, error: "Missing key" }, 400);
            await store.delete(key);
            return jsonRes({ success: true, message: "Deleted successfully", key });
          }

          return jsonRes({ success: false, error: "Invalid action" }, 400);
        } catch (e) {
          return jsonRes({ success: false, error: e.message }, 400);
        }
      }

      if (request.method === "GET") {
        const memories = await store.list();
        return jsonRes({ success: true, count: memories.length, memories });
      }
    }

    return jsonRes({ error: "Not Found", path: url.pathname }, 404);
  },
};
