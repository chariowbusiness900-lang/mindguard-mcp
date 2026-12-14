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
                <code class="endpoint-url">https://mindguard.chariowbusiness900.workers.dev/mcp</code>
            </div>
            <div class="card">
                <h3>SSE Transport</h3>
                <p>Real-time stream connection for modern MCP clients:</p>
                <code class="endpoint-url">https://mindguard.chariowbusiness900.workers.dev/sse</code>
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
          controller.enqueue(encoder.encode(`event: endpoint\ndata: https://mindguard.chariowbusiness900.workers.dev/mcp\n\n`));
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
                    icons: [{ src: "https://mindguard.chariowbusiness900.workers.dev/favicon.svg", mimeTypes: ["image/svg+xml"], sizes: ["64x64"] }]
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

              if (name === "store_memory") {
                const { key, value, category = "general" } = args;
                if (!key || !value) {
                  return jsonRes({ jsonrpc, id, error: { code: -32602, message: "Missing required arguments: key and value" } });
                }
                const record = { value, category, updatedAt: new Date().toISOString() };
                await store.set(key, record);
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
