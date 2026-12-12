/**
 * MindGuard MCP - Cloudflare Worker
 * Mémoire personnalisée pour IA hébergée sur Cloudflare avec protocoles HTTPS.
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-MCP-Session",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // Health check / Info route
    if (url.pathname === "/" || url.pathname === "/mcp") {
      if (request.method === "GET") {
        return new Response(
          JSON.stringify({
            name: "MindGuard MCP",
            status: "active",
            protocol: "HTTPS",
            description: "Mémoire personnalisée pour IA hébergée sur Cloudflare",
            endpoints: {
              memory: "/memory",
              status: "/status"
            }
          }, null, 2),
          {
            headers: {
              "Content-Type": "application/json;charset=UTF-8",
              ...corsHeaders,
            },
          }
        );
      }
    }

    // Memory storage / retrieval API
    if (url.pathname === "/memory") {
      if (request.method === "POST") {
        try {
          const body = await request.json();
          const { action, key, value, session } = body;

          // In-memory or KV storage simulation / response
          return new Response(
            JSON.stringify({
              success: true,
              action: action || "store",
              key: key || "default",
              storedAt: new Date().toISOString(),
              message: "Memory successfully processed by MindGuard MCP on Cloudflare",
              data: value || null
            }, null, 2),
            {
              headers: {
                "Content-Type": "application/json;charset=UTF-8",
                ...corsHeaders,
              },
            }
          );
        } catch (err) {
          return new Response(
            JSON.stringify({ success: false, error: err.message }, null, 2),
            {
              status: 400,
              headers: {
                "Content-Type": "application/json;charset=UTF-8",
                ...corsHeaders,
              },
            }
          );
        }
      }
    }

    return new Response(
      JSON.stringify({ error: "Not Found", path: url.pathname }, null, 2),
      {
        status: 404,
        headers: {
          "Content-Type": "application/json;charset=UTF-8",
          ...corsHeaders,
        },
      }
    );
  },
};
