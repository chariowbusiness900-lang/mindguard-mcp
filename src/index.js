/**
 * MindGuard MCP - Modern Streamlined MCP Server (SSE & HTTP Transport)
 * URL: https://mindguard.chariowbusiness900.workers.dev
 */

const memoryStore = new Map();

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-MCP-Session",
      "Access-Control-Max-Age": "86400",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const jsonRes = (data, status = 200) => new Response(JSON.stringify(data, null, 2), {
      status,
      headers: { "Content-Type": "application/json;charset=UTF-8", ...corsHeaders }
    });

    // Modern HTML Landing / Status
    if (url.pathname === "/" && request.method === "GET") {
      const html = `<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>MindGuard MCP - Modern Gateway</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;600;900&family=JetBrains+Mono:wght@400;700&display=swap');
        body { background: #05050a; font-family: 'Outfit', sans-serif; color: #fff; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; }
        .card { background: #0b0f19; border: 2px solid #00ffcc; padding: 40px; border-radius: 16px; text-align: center; box-shadow: 0 0 40px rgba(0,255,204,0.2); max-width: 600px; width: 100%; }
        h1 { font-size: 36px; color: #00ffcc; margin-bottom: 10px; }
        p { color: #a0aec0; margin-bottom: 20px; font-size: 16px; }
        .link { background: rgba(0,255,204,0.1); border: 1px solid #00ffcc; color: #00ffcc; padding: 12px 20px; border-radius: 8px; font-family: 'JetBrains Mono', monospace; display: inline-block; word-break: break-all; text-decoration: none; font-weight: bold; }
    </style>
</head>
<body>
    <div class="card">
        <h1>MindGuard MCP</h1>
        <p>Modern Cloudflare MCP Gateway Connected & Active.</p>
        <a class="link" href="https://mindguard.chariowbusiness900.workers.dev/mcp">https://mindguard.chariowbusiness900.workers.dev/mcp</a>
    </div>
</body>
</html>`;
      return new Response(html, { headers: { "Content-Type": "text/html;charset=UTF-8", ...corsHeaders } });
    }

    // Modern SSE Endpoint for MCP clients
    if (url.pathname === "/sse" || url.pathname === "/mcp/sse") {
      const encoder = new TextEncoder();
      let intervalId;
      
      const stream = new ReadableStream({
        start(controller) {
          // Send initial connection event
          controller.enqueue(encoder.encode(`event: endpoint\ndata: https://mindguard.chariowbusiness900.workers.dev/mcp\n\n`));
          
          // Keep-alive ping every 15s
          intervalId = setInterval(() => {
            try {
              controller.enqueue(encoder.encode(`event: ping\ndata: ${Date.now()}\n\n`));
            } catch (e) {
              clearInterval(intervalId);
            }
          }, 15000);
        },
        cancel() {
          if (intervalId) clearInterval(intervalId);
        }
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          "Connection": "keep-alive",
          ...corsHeaders
        }
      });
    }

    // Modern MCP POST Endpoint (JSON-RPC + Tools)
    if (url.pathname === "/mcp" || url.pathname === "/messages") {
      if (request.method === "GET") {
        return jsonRes({
          name: "mindguard-mcp",
          version: "2.1.0",
          transport: "sse/http",
          endpoint: "https://mindguard.chariowbusiness900.workers.dev/mcp",
          status: "ready"
        });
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
                  protocolVersion: "2024-11-05",
                  capabilities: { tools: {}, resources: {} },
                  serverInfo: { name: "mindguard-mcp", version: "2.1.0" }
                }
              });

            case "tools/list":
              return jsonRes({
                jsonrpc, id,
                result: {
                  tools: [
                    {
                      name: "store_memory",
                      description: "Save persistent memory for LLM context",
                      inputSchema: {
                        type: "object",
                        properties: {
                          key: { type: "string", description: "Memory key" },
                          value: { type: "string", description: "Memory content" }
                        },
                        required: ["key", "value"]
                      }
                    },
                    {
                      name: "get_memory",
                      description: "Retrieve memory by key",
                      inputSchema: {
                        type: "object",
                        properties: {
                          key: { type: "string", description: "Memory key" }
                        },
                        required: ["key"]
                      }
                    }
                  ]
                }
              });

            case "tools/call":
              const { name, arguments: args = {} } = params;
              if (name === "store_memory") {
                memoryStore.set(args.key, { value: args.value, time: new Date().toISOString() });
                return jsonRes({
                  jsonrpc, id,
                  result: { content: [{ type: "text", text: `Memory '${args.key}' successfully saved.` }] }
                });
              }
              if (name === "get_memory") {
                const item = memoryStore.get(args.key);
                return jsonRes({
                  jsonrpc, id,
                  result: { content: [{ type: "text", text: item ? JSON.stringify(item) : "Memory not found." }] }
                });
              }
              return jsonRes({ jsonrpc, id, error: { code: -32601, message: `Tool not found: ${name}` } });

            default:
              return jsonRes({ jsonrpc, id, error: { code: -32601, message: `Method not found: ${method}` } });
          }
        } catch (e) {
          return jsonRes({ jsonrpc: "2.0", id: null, error: { code: -32700, message: e.message } }, 400);
        }
      }
    }

    return jsonRes({ error: "Not Found" }, 404);
  },
};
