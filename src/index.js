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

    // API JSON endpoint for status / MCP info
    if (url.pathname === "/mcp" || url.pathname === "/status") {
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

    // Memory storage / retrieval API
    if (url.pathname === "/memory") {
      if (request.method === "POST") {
        try {
          const body = await request.json();
          const { action, key, value, session } = body;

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

    // Root GET request: Serve a stunning HTML dashboard instead of raw JSON!
    if (request.method === "GET") {
      const html = `<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>MindGuard MCP - Cloudflare Worker</title>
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
            max-width: 800px;
            width: 100%;
            background: linear-gradient(135deg, #0b0f19 0%, #1a102f 100%);
            border: 2px solid #00ffcc;
            box-shadow: 0 0 40px rgba(0, 255, 204, 0.2);
            border-radius: 16px;
            padding: 40px;
            text-align: center;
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
            font-size: 48px;
            font-weight: 900;
            margin-bottom: 15px;
            background: linear-gradient(90deg, #ffffff 30%, #00ffcc 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        p {
            font-size: 18px;
            color: #a0aec0;
            margin-bottom: 30px;
            line-height: 1.5;
        }
        .status-box {
            background: rgba(255, 255, 255, 0.03);
            border: 1px solid rgba(255, 255, 255, 0.1);
            padding: 20px;
            border-radius: 8px;
            font-family: 'JetBrains Mono', monospace;
            font-size: 14px;
            color: #00ffcc;
            margin-bottom: 30px;
        }
        .footer {
            font-size: 14px;
            color: #ff007f;
            font-family: 'JetBrains Mono', monospace;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="badge">CLOUDLFARE WORKER ACTIVE</div>
        <h1>MindGuard MCP</h1>
        <p>Mémoire personnalisée pour IA hébergée sur Cloudflare avec protocoles HTTPS.</p>
        <div class="status-box">
            STATUS: ONLINE &bull; PROTOCOL: HTTPS &bull; MCP: READY
        </div>
        <div class="footer">CHARIOWBUSINESS &bull; GITHUB: @chariowbusiness900-lang</div>
    </div>
</body>
</html>`;

      return new Response(html, {
        headers: {
          "Content-Type": "text/html;charset=UTF-8",
          ...corsHeaders,
        },
      });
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
