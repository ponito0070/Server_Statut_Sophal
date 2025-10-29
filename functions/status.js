export const onRequestGet = async (context) => {
  try {
    const kv = context.env?.SERVICES_KV;
    if (!kv) {
      console.error("SERVICES_KV binding is missing");
      return new Response(JSON.stringify([]), {
        headers: { "content-type": "application/json; charset=utf-8" },
        status: 500
      });
    }

    const MAX_AGE_MS = 2 * 60 * 60 * 1000; // 2h
    const now = Date.now();

    const list = await kv.list(); // { keys: [{name}, ...] }
    const results = [];

    for (const { name } of list.keys) {
      const v = await kv.get(name);
      if (!v) continue;

      try {
        const entry = JSON.parse(v);

        // Sécurité: si time est invalide, on laisse tel quel
        const t = Date.parse(entry.time);
        if (!Number.isNaN(t)) {
          const age = now - t;
          if (age > MAX_AGE_MS) {
            // Marque la carte en ORANGE (dégradé) sans toucher au KV
            entry.status = "slow";
            entry.stale = true; // optionnel: utile si tu veux afficher un tooltip "Hors délai"
          }
        }

        results.push(entry);
      } catch {}
    }

    return new Response(JSON.stringify(results), {
      headers: { "content-type": "application/json; charset=utf-8" }
    });
  } catch (err) {
    console.error("Unhandled error in /status:", err);
    return new Response(JSON.stringify([]), {
      headers: { "content-type": "application/json; charset=utf-8" },
      status: 500
    });
  }
};
