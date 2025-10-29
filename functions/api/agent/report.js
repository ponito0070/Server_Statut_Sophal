export const onRequestOptions = async () =>
  new Response(null, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });

export const onRequestPost = async (context) => {
  const { SERVICES_KV } = context.env;

  let data;
  try { data = await context.request.json(); }
  catch { return json({ error: "JSON invalide" }, 400); }

  const { service, url = "", from, status = "online", time } = data || {};
  if (!service || !from) return json({ error: "Paramètres manquants" }, 400);

  const entry = {
    service,
    url,
    from,
    status,
    time: time || new Date().toISOString()
  };

  const key = `${from}::${service}`;
  await SERVICES_KV.put(key, JSON.stringify(entry));

  return json({ ok: true }, 200);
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
