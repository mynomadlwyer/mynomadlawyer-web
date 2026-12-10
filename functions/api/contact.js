// Cloudflare Pages Function: POST /api/contact
// Recibe el formulario de contacto y envía la consulta por email vía Brevo.
// Requiere el secreto BREVO_API_KEY en el proyecto de Cloudflare Pages.

const TO = 'info@mynomadlawyer.com';
// Remitente verificado en Brevo (confirmación por email al buzón, sin DNS).
const FROM = { name: 'My Nomad Lawyer Website', email: 'info@mynomadlawyer.com' };

export async function onRequestPost(context) {
  try {
    return await handle(context);
  } catch (err) {
    return json({ ok: false, error: 'Unhandled error in contact handler.', debug: (err && err.stack) ? err.stack : String(err) }, 500);
  }
}

async function handle({ request, env }) {

  if (!env.BREVO_API_KEY) {
    return json({ ok: false, error: 'Email service is not configured.' }, 500);
  }

  let data;
  const contentType = request.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try { data = await request.json(); } catch { return json({ ok: false, error: 'Invalid request.' }, 400); }
  } else {
    data = Object.fromEntries((await request.formData()).entries());
  }

  // wpforms[fields][N] — nombres del formulario clonado de WPForms
  const pick = (n) => (data[`wpforms[fields][${n}]`] ?? data[String(n)] ?? '').toString().trim();
  const name = pick(1);
  const email = pick(2);
  const purpose = pick(4);
  const datetime = pick(5);
  const interest = pick(7);
  const message = pick(3);

  // Validación mínima en servidor (además de la del navegador)
  if (!name || !email || !message) {
    return json({ ok: false, error: 'Name, email and message are required.' }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return json({ ok: false, error: 'Please enter a valid email address.' }, 400);
  }
  // Límite de tamaño para evitar abusos
  if ([name, email, purpose, datetime, interest, message].some((v) => v.length > 5000)) {
    return json({ ok: false, error: 'Message is too long.' }, 413);
  }

  const subject = `New consultation from mynomadlawyer.com — ${name}`;
  const lines = [
    `Name: ${name}`,
    `Email: ${email}`,
    interest ? `Interested in: ${interest}` : null,
    purpose ? `Purpose: ${purpose}` : null,
    datetime ? `Date and time: ${datetime}` : null,
    '',
    message,
  ].filter((l) => l !== null);

  const payload = {
    sender: FROM,
    to: [{ email: TO }],
    replyTo: { email },
    subject,
    textContent: lines.join('\n'),
  };

  let resp;
  let fetchError = null;
  try {
    resp = await fetch('https://api.brevo.com/api/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': env.BREVO_API_KEY,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    fetchError = (err && err.message) ? err.message : String(err);
    return json({ ok: false, error: 'Could not reach the email service. Please try again later.', debug: fetchError }, 502);
  }

  if (!resp.ok) {
    // No exponemos el detalle de la API al cliente (solo el código de estado)
    return json({ ok: false, error: 'The email could not be sent. Please try again later.', debug: 'brevo status ' + resp.status }, 502);
  }

  return json({ ok: true });
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
