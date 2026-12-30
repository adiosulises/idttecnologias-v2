// Carga diferida de lo que loading="lazy" no cubre por sí solo.

const loadImages = (root) => {
    root.querySelectorAll('img[loading="lazy"]').forEach((img) => {
        img.loading = 'eager';
    });
};

// Fondos CSS y logos del carrusel: se cargan poco antes de entrar en pantalla.
const nearViewport = new IntersectionObserver((entries) => {
    entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        target.classList.remove('lazy-bg');
        loadImages(target);
        nearViewport.unobserve(target);
    });
}, { rootMargin: '400px' });

document.querySelectorAll('.lazy-bg, .marquee').forEach((el) => nearViewport.observe(el));

// Al abrir un modal se cargan todas sus fotos y la vista previa del video.
document.querySelectorAll('.modal').forEach((modal) => {
    modal.addEventListener('show.bs.modal', () => {
        loadImages(modal);
        modal.querySelectorAll('video[preload="none"]').forEach((video) => {
            video.preload = 'metadata';
        });
    });
});

// Las siguientes fotos del hero se cargan cuando la página ya terminó.
window.addEventListener('load', () => {
    const hero = document.getElementById('carouselHero');
    if (hero) loadImages(hero);
});
