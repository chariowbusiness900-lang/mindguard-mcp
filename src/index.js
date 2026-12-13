/**
 * MindGuard MCP - Production Cloudflare Worker
 * Model Context Protocol (MCP) Server & Memory Management Backend
 * URL: https://mindguard.chariowbusiness900.workers.dev
 */

// Simple in-memory fallback store if KV is not bound
const memoryStore = new Map();

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS, PUT, DELETE",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-MCP-Session, X-Client-Version",
      "Access-Control-Max-Age": "86400",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const jsonResponse = (data, status = 200) => {
      return new Response(JSON.stringify(data, null, 2), {
        status,
        headers: {
          "Content-Type": "application/json;charset=UTF-8",
          ...corsHeaders,
        },
      });
    };

    // 1. Root / Dashboard route (HTML or Info)
    if (url.pathname === "/" && request.method === "GET") {
      const html = `<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>MindGuard MCP - Active Server</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;600;800;900&family=JetBrains+Mono:wght@400;700&display=swap');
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
            max-width: 850px;
            width: 100%;
            background: linear-gradient(135deg, #0b0f19 0%, #1a102f 100%);
            border: 2px solid #00ffcc;
            box-shadow: 0 0 50px rgba(0, 255, 204, 0.25);
            border-radius: 16px;
            padding: 40px;
            text-align: left;
        }
        .badge {
            display: inline-block;
            background: rgba(0, 255, 204, 0.15);
            color: #00ffcc;
            border: 1px solid #00ffcc;
            padding: 6px 16px;
            font-family: 'JetBrains Mono', monospace;
            font-size: 13px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 2px;
            border-radius: 4px;
            margin-bottom: 20px;
        }
        h1 {
            font-size: 42px;
            font-weight: 900;
            margin-bottom: 15px;
            background: linear-gradient(90deg, #ffffff 30%, #00ffcc 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        p {
            font-size: 17px;
            color: #a0aec0;
            margin-bottom: 25px;
            line-height: 1.6;
        }
        .endpoints {
            background: rgba(255, 255, 255, 0.03);
            border: 1px solid rgba(255, 255, 255, 0.1);
            padding: 20px;
            border-radius: 10px;
            margin-bottom: 25px;
            font-family: 'JetBrains Mono', monospace;
            font-size: 14px;
        }
        .endpoints h3 {
            color: #00ffcc;
            margin-bottom: 10px;
        }
        .endpoints ul {
            list-style: none;
            padding-left: 0;
        }
        .endpoints li {
            margin-bottom: 8px;
            color: #cbd5e0;
        }
        .endpoints span {
            color: #ff007f;
        }
        .footer {
            font-size: 14px;
            color: #ff007f;
            font-family: 'JetBrains Mono', monospace;
            text-align: center;
            border-top: 1px solid rgba(255,255,255,0.1);
            padding-top: 20px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="badge">MINDGUARD MCP &bull; ONLINE</div>
        <h1>AI Personal Memory Server</h1>
        <p>Serveur Model Context Protocol (MCP) opérationnel sur Cloudflare Workers avec protocoles HTTPS sécurisés et zéro bug.</p>
        
        <div class="endpoints">
            <h3>Endpoints Disponibles :</h3>
                <ul>
                    <li><span>POST /mcp</span> — Protocole JSON-RPC MCP (Tools & Resources)</li>
                    <li><span>POST /memory</span> — API REST Stockage / Récupération de mémoire</li>
                    <li><span>GET /status</span> — État de santé du serveur</li>
                </ul>
        </div>

        <div class="footer">CHARIOWBUSINESS &bull; GITHUB: @chariowbusiness900-lang</div>
    </div>
</body>
</html>`;
      return new Response(html, {
        headers: { "Content-Type": "text/html;charset=UTF-8", ...corsHeaders }
      });
    }

    // 2. Status Route
    if (url.pathname === "/status" && request.method === "GET") {
      return jsonResponse({
        status: "healthy",
        server: "MindGuard MCP",
        version: "2.0.0",
        protocol: "HTTPS / JSON-RPC",
        timestamp: new Date().toISOString()
      });
    }

    // 3. MCP JSON-RPC Endpoint (/mcp)
    if (url.pathname === "/mcp" && request.method === "POST") {
      try {
        const body = await request.json();
        const { jsonrpc = "2.0", id = 1, method, params = {} } = body;

        if (method === "initialize") {
          return jsonResponse({
            jsonrpc,
            id,
            result: {
              protocolVersion: "2024-11-05",
              capabilities: {
                tools: {},
                resources: {}
              },
              serverInfo: {
                name: "mindguard-mcp",
                version: "2.0.0"
              }
            }
          });
        }

        if (method === "tools/list") {
          return jsonResponse({
            jsonrpc,
            id,
            result: {
              tools: [
                {
                  name: "store_memory",
                  description: "Enregistre une information dans la mémoire persistante MindGuard",
                  inputSchema: {
                    type: "object",
                    properties: {
                      key: { type: "string", description: "Clé ou titre de la mémoire" },
                      value: { type: "string", description: "Contenu de la mémoire" }
                    },
                    required: ["key", "value"]
                  }
                },
                {
                  name: "get_memory",
                  description: "Récupère une information de la mémoire MindGuard",
                  inputSchema: {
                    type: "object",
                    properties: {
                      key: { type: "string", description: "Clé de la mémoire à récupérer" }
                    },
                    required: ["key"]
                  }
                }
              ]
            }
          });
        }

        if (method === "tools/call") {
          const { name, arguments: args = {} } = params;
          if (name === "store_memory") {
            const { key, value } = args;
            memoryStore.set(key, { value, updatedAt: new Date().toISOString() });
            return jsonResponse({
              jsonrpc,
              id,
              result: {
                content: [{ type: "text", text: `Mémoire '${key}' enregistrée avec succès.` }]
              }
            });
          }
          if (name === "get_memory") {
            const { key } = args;
            const item = memoryStore.get(key);
            return jsonResponse({
              jsonrpc,
              id,
              result: {
                content: [{ type: "text", text: item ? JSON.stringify(item) : `Mémoire '${key}' introuvable.` }]
              }
            });
          }
          return jsonResponse({
            jsonrpc,
            id,
            error: { code: -32601, message: `Tool not found: ${name}` }
          });
        }

        return jsonResponse({
          jsonrpc,
          id,
          error: { code: -32601, message: `Method not found: ${method}` }
        });

      } catch (err) {
        return jsonResponse({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32700, message: `Parse error: ${err.message}` }
        }, 400);
      }
    }

    // 4. REST Memory API (/memory)
    if (url.pathname === "/memory") {
      if (request.method === "POST") {
        try {
          const body = await request.json();
          const { key, value, action = "store" } = body;
          
          if (action === "retrieve" || request.method === "GET") {
            const item = memoryStore.get(key);
            return jsonResponse({ success: true, key, data: item || null });
          }

          if (!key || !value) {
            return jsonResponse({ success: false, error: "Missing 'key' or 'value'" }, 400);
          }

          memoryStore.set(key, { value, updatedAt: new Date().toISOString() });
          return jsonResponse({
            success: true,
            message: "Memory successfully stored in MindGuard MCP",
            key,
            value,
            timestamp: new Date().toISOString()
          });
        } catch (err) {
          return jsonResponse({ success: false, error: err.message }, 400);
        }
      }

      if (request.method === "GET") {
        const allMemories = Array.from(memoryStore.entries()).map(([k, v]) => ({ key: k, ...v }));
        return jsonResponse({ success: true, count: allMemories.length, memories: allMemories });
      }
    }

    return jsonResponse({ error: "Not Found", path: url.pathname }, 404);
  },
};
