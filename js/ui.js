// LUNACITY UI MANAGER
(function () {
    const TRANSLATIONS = {
        es: {
            nav_shop: "Colección",
            nav_catalog: "Catálogo",
            brand_name: "LUNACITY",
            hero_phrase: "DOMINA LA NOCHE",
            hero_btn_shop: "Explorar Drop",
            shop_title: "Drops de Luna",
            cart_title: "Tu Bolsa",
            cart_total: "Total",
            ig_title: "Catálogo @_.lunacity._",
            ig_desc: "Últimos lanzamientos e inspiración urbana."
        },
        en: {
            nav_shop: "Shop",
            nav_catalog: "Catalog",
            brand_name: "LUNACITY",
            hero_phrase: "SEIZE THE NIGHT",
            hero_btn_shop: "Explore Drop",
            shop_title: "Moon Drops",
            cart_title: "Your Bag",
            cart_total: "Total",
            ig_title: "Catalog @_.lunacity._",
            ig_desc: "Latest drops and street inspiration."
        }
    };

    window.currentLang = localStorage.getItem('lc_lang') || 'es';

    const UI = {
        showNotification(message) {
            const notif = document.getElementById('notification');
            if (!notif) return;
            notif.innerText = message;
            notif.classList.add('show');
            setTimeout(() => {
                notif.classList.remove('show');
            }, 3000);
        },

        updateTranslations() {
            const elements = document.querySelectorAll('[data-i18n]');
            elements.forEach(el => {
                const key = el.getAttribute('data-i18n');
                if (TRANSLATIONS[window.currentLang][key]) {
                    el.innerText = TRANSLATIONS[window.currentLang][key];
                }
            });
            document.dispatchEvent(new CustomEvent('langUpdate', { detail: window.currentLang }));
        },

        toggleCart(show) {
            const sideCart = document.getElementById('side-cart');
            const overlay = document.getElementById('global-overlay');
            if (!sideCart || !overlay) return;

            if (show) {
                sideCart.classList.add('open');
                overlay.style.display = 'block';
                document.body.style.overflow = 'hidden';
            } else {
                sideCart.classList.remove('open');
                overlay.style.display = 'none';
                document.body.style.overflow = 'auto';
            }
        },

        init() {
            // Lang Toggle
            const langBtn = document.getElementById('lang-toggle-btn');
            if (langBtn) {
                langBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    window.currentLang = window.currentLang === 'es' ? 'en' : 'es';
                    localStorage.setItem('lc_lang', window.currentLang);
                    langBtn.innerText = window.currentLang === 'es' ? 'ES/EN' : 'EN/ES';
                    this.updateTranslations();
                });
            }

            // Cart Toggles
            const cartToggle = document.getElementById('cart-toggle-btn');
            if (cartToggle) cartToggle.addEventListener('click', (e) => { e.preventDefault(); this.toggleCart(true); });

            const closeCart = document.getElementById('close-cart-btn');
            if (closeCart) closeCart.addEventListener('click', () => this.toggleCart(false));

            const overlay = document.getElementById('global-overlay');
            if (overlay) overlay.addEventListener('click', () => this.toggleCart(false));

            // Scroll Effect
            window.addEventListener('scroll', () => {
                const nav = document.getElementById('navbar');
                if (!nav) return;
                if (window.scrollY > 50) {
                    nav.style.background = 'rgba(0, 0, 0, 0.98)';
                    nav.style.padding = '1rem 0';
                } else {
                    nav.style.background = 'rgba(0, 0, 0, 0.9)';
                    nav.style.padding = '2rem 0';
                }
            });

            this.updateTranslations();
        }
    };

    window.UI = UI;
    document.addEventListener('DOMContentLoaded', () => UI.init());
})();
