const contactForm = document.getElementById('contact-form');
const contactError = document.getElementById('contact-error');
const contactButton = contactForm.querySelector('button[type="submit"]');
const GENERIC_ERROR = 'No pudimos enviar tu mensaje. Intenta más tarde.';

const showError = (message) => {
    contactError.textContent = message;
    contactError.hidden = false;
};

// El endpoint regresa aquí con ?error=1 cuando el envío se hizo sin JavaScript.
if (new URLSearchParams(location.search).has('error')) showError(GENERIC_ERROR);

contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    contactError.hidden = true;
    contactButton.disabled = true;
    contactButton.textContent = 'Enviando…';

    try {
        const response = await fetch(contactForm.action, {
            method: 'POST',
            headers: { Accept: 'application/json' },
            body: new URLSearchParams(new FormData(contactForm)),
        });
        if (response.ok) {
            location.href = '/sent';
            return;
        }
        const { error } = await response.json().catch(() => ({}));
        showError(error || GENERIC_ERROR);
    } catch {
        showError(GENERIC_ERROR);
    }

    contactButton.disabled = false;
    contactButton.textContent = 'Enviar';
});
