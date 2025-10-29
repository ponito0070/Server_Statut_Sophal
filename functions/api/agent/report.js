export const onRequestOptions = async () =>
  new Response(null, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });

export const onRequestPost = async (context) => {
  try {
    const kv = context.env?.SERVICES_KV;
    if (!kv) return json({ error: "KV non configuré (SERVICES_KV)" }, 500);

    let data;
    try { data = await context.request.json(); }
    catch { return json({ error: "JSON invalide" }, 400); }

    const service = (data.service || "").trim();
    const from    = (data.from || "").trim();
    const url     = (data.url || "").trim();
    const status  = (data.status || "online").trim().toLowerCase();
    const time    = data.time || new Date().toISOString();

    if (!service || !from) return json({ error: "Paramètres manquants (service, from)" }, 400);

    const entry = { service, url, from, status, time };

    await kv.put(`${from}::${service}`, JSON.stringify(entry)); // <-- pas de TTL

    return json({ ok: true }, 200);
  } catch (err) {
    console.error("Unhandled error in /api/agent/report:", err);
    return json({ error: "Erreur interne (1101)" }, 500);
  }
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*"
    }
  });
}
