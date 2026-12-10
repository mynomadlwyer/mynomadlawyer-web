// Endpoint temporal de diagnóstico (POST): se eliminará tras depurar el 502.
export async function onRequestPost(context) {
  const { env } = context;
  const results = {};
  results.keyPresent = Boolean(env.BREVO_API_KEY);
  results.keyType = typeof env.BREVO_API_KEY;
  results.keyLength = env.BREVO_API_KEY ? env.BREVO_API_KEY.length : 0;
  results.keyHasWhitespace = env.BREVO_API_KEY ? /\s/.test(env.BREVO_API_KEY) : null;
  try {
    new Headers({ 'api-key': env.BREVO_API_KEY || '' });
    results.headersBuild = 'ok';
  } catch (err) {
    results.headersBuild = `threw: ${(err && err.message) || err}`;
  }
  try {
    const r = await fetch('https://example.com', { method: 'POST', body: JSON.stringify({ a: 1 }), headers: { 'Content-Type': 'application/json' } });
    results.postExample = `status ${r.status}`;
  } catch (err) {
    results.postExample = `threw: ${(err && err.message) || err}`;
  }
  try {
    const r = await fetch('https://api.brevo.com/api/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY || 'invalid', 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ sender: { name: 't', email: 'info@mynomadlawyer.com' }, to: [{ email: 'info@mynomadlawyer.com' }], subject: 'diag', textContent: 'diag' }),
    });
    results.postBrevo = `status ${r.status}`;
    const text = await r.text();
    results.brevoBody = text.slice(0, 200);
  } catch (err) {
    results.postBrevo = `threw: ${(err && err.message) || err}`;
  }
  return new Response(JSON.stringify(results, null, 2), { headers: { 'Content-Type': 'application/json' } });
}
