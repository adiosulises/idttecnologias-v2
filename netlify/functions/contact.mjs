// Recibe el formulario de contacto y lo envía por correo con Resend.
// Variables de entorno: RESEND_API_KEY, CONTACT_FROM y CONTACT_TO (ver .env.example).

const LIMITS = { name: 100, subject: 150, mail: 254, message: 5000 };
const EMAIL = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

// Con JavaScript respondemos JSON; sin JavaScript, redirigimos.
const reply = (request, status, error) => {
    if (request.headers.get('accept')?.includes('application/json')) {
        return Response.json(error ? { error } : { ok: true }, { status });
    }
    return new Response(null, {
        status: 303,
        headers: { Location: error ? '/contacto?error=1' : '/sent' },
    });
};

const isSameSite = (request) => {
    const origin = request.headers.get('origin');
    if (!origin) return true;
    return URL.canParse(origin) && new URL(origin).host === new URL(request.url).host;
};

export const config = { path: '/api/contact', method: 'POST' };

export default async (request) => {
    if (!isSameSite(request)) return reply(request, 403, 'Origen no permitido.');

    let form;
    try {
        form = await request.formData();
    } catch {
        return reply(request, 400, 'No pudimos leer el formulario.');
    }

    // Campo trampa: una persona no lo ve, un bot sí lo llena.
    if (form.get('website')) return reply(request, 200);

    const data = {};
    for (const [field, max] of Object.entries(LIMITS)) {
        const value = form.get(field);
        data[field] = typeof value === 'string' ? value.trim() : '';
        if (!data[field] || data[field].length > max) {
            return reply(request, 400, 'Revisa que todos los campos estén completos y no sean demasiado largos.');
        }
    }
    if (!EMAIL.test(data.mail)) return reply(request, 400, 'Revisa tu correo electrónico.');

    const { RESEND_API_KEY, CONTACT_FROM, CONTACT_TO } = process.env;
    if (!RESEND_API_KEY || !CONTACT_FROM || !CONTACT_TO) {
        console.error('Faltan variables de entorno para enviar el formulario de contacto.');
        return reply(request, 500, 'No pudimos enviar tu mensaje. Intenta más tarde.');
    }

    try {
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${RESEND_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: CONTACT_FROM,
                to: [CONTACT_TO],
                reply_to: data.mail,
                subject: `[Contacto web] ${data.subject.replace(/\s+/g, ' ')}`,
                text: `Nombre: ${data.name}\nCorreo: ${data.mail}\n\n${data.message}`,
            }),
            signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) throw new Error(`Resend respondió ${response.status}: ${await response.text()}`);
    } catch (error) {
        console.error(error);
        return reply(request, 502, 'No pudimos enviar tu mensaje. Intenta más tarde.');
    }

    return reply(request, 200);
};
