// Endpoint temporal de diagnóstico: se eliminará tras depurar el 502.
export async function onRequestGet() {
  const results = {};
  for (const url of ['https://example.com', 'https://api.brevo.com/api/v3/organization']) {
    try {
      const r = await fetch(url, { headers: { 'api-key': 'invalid' } });
      results[url] = `status ${r.status}`;
    } catch (err) {
      results[url] = `threw: ${(err && err.message) || err}`;
    }
  }
  return new Response(JSON.stringify(results, null, 2), {
    headers: { 'Content-Type': 'application/json' },
  });
}
