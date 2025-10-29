export const onRequestGet = async (context) => {
  const { SERVICES_KV } = context.env;

  const list = await SERVICES_KV.list();
  const results = [];

  for (const { name } of list.keys) {
    const v = await SERVICES_KV.get(name);
    if (!v) continue;
    try { results.push(JSON.parse(v)); } catch {}
  }

  return new Response(JSON.stringify(results), {
    headers: { "content-type": "application/json; charset=utf-8" }
  });
};
