// LUNACITY SHOP ENGINE
(function () {
    class Shop {
        constructor() {
            this.cart = window.db ? window.db.getCart() : [];
            this.products = window.db ? window.db.getProducts() : [];
            this.paypalInitialized = false;
            this.init();
        }

        renderProducts() {
            const grid = document.getElementById('product-grid');
            if (!grid) return;
            grid.innerHTML = '';

            this.products.forEach(p => {
                const card = document.createElement('div');
                card.className = 'product-card';
                const isSoldOut = p.stock === 0;

                card.innerHTML = `
                    <div class="product-image">
                        <img src="${p.image}" alt="${p.name}" onerror="this.src='https://placehold.co/400x533/111/fff?text=${p.name}'">
                    </div>
                    <div>
                        <p style="color: #444; font-size: 0.7rem; letter-spacing: 0.2em; margin-bottom: 0.5rem;">${p.category}</p>
                        <h3 style="font-size: 1rem; letter-spacing: 0.1em; margin-bottom: 0.5rem;">${p.name}</h3>
                        <p style="font-weight: 800; font-size: 1.1rem; margin-bottom: 2rem;">$${p.price}.00 USD</p>
                        <button class="add-to-cart-action btn-metallic" data-id="${p.id}" style="width: 100%;" ${isSoldOut ? 'disabled' : ''}>
                            ${isSoldOut ? 'SOLD OUT' : 'ADD TO BAG'}
                        </button>
                    </div>
                `;
                grid.appendChild(card);
            });
        }

        updateCartUI() {
            const container = document.getElementById('cart-container');
            const counter = document.getElementById('cart-counter');
            const totalEl = document.getElementById('cart-total-price');

            if (!container) return;

            container.innerHTML = '';
            let total = 0;
            let count = 0;

            this.cart.forEach(item => {
                total += item.price * item.quantity;
                count += item.quantity;

                const itemDiv = document.createElement('div');
                itemDiv.style.cssText = 'display: flex; gap: 1.5rem; margin-bottom: 2.5rem; align-items: start;';
                itemDiv.innerHTML = `
                    <img src="${item.image}" style="width: 80px; aspect-ratio: 1/1; object-fit: cover; border: 1px solid #1a1a1a;">
                    <div style="flex-grow: 1;">
                        <h4 style="font-size: 0.8rem; letter-spacing: 0.1em; margin-bottom: 0.5rem; color: #fff;">${item.name}</h4>
                        <p style="color: #666; font-size: 0.75rem;">$${item.price}.00 x ${item.quantity}</p>
                        <div style="display: flex; align-items: center; gap: 1.5rem; margin-top: 1rem;">
                             <button class="qty-change" data-id="${item.id}" data-delta="-1" style="background: none; border: 1px solid #333; color: white; cursor: pointer; width: 25px; height: 25px;">-</button>
                             <span style="font-size: 0.8rem;">${item.quantity}</span>
                             <button class="qty-change" data-id="${item.id}" data-delta="1" style="background: none; border: 1px solid #333; color: white; cursor: pointer; width: 25px; height: 25px;">+</button>
                        </div>
                    </div>
                    <button class="remove-item" data-id="${item.id}" style="background: none; border: none; color: #444; cursor: pointer; font-size: 0.8rem;"><i class="fa-solid fa-trash"></i></button>
                `;
                container.appendChild(itemDiv);
            });

            counter.innerText = count;
            counter.style.display = count > 0 ? 'flex' : 'none';
            totalEl.innerText = `$${total}.00 USD`;

            if (this.cart.length === 0) {
                container.innerHTML = '<p style="text-align: center; color: #333; padding: 5rem 0; letter-spacing: 0.3em; font-size: 0.7rem;">BAG IS EMPTY</p>';
                document.getElementById('paypal-button-container').style.display = 'none';
            } else {
                document.getElementById('paypal-button-container').style.display = 'block';
                this.initPayPal(total);
            }
        }

        addToCart(id) {
            const product = this.products.find(p => p.id == id);
            if (!product || product.stock <= 0) return;

            const existing = this.cart.find(item => item.id == id);
            if (existing) {
                if (existing.quantity < product.stock) {
                    existing.quantity++;
                } else {
                    window.UI.showNotification("MAX STOCK REACHED");
                    return;
                }
            } else {
                this.cart.push({ ...product, quantity: 1 });
            }

            this.saveAndSync();
            window.UI.showNotification("ADDED TO BAG");
            window.UI.toggleCart(true);
        }

        handleQuantity(id, delta) {
            const idx = this.cart.findIndex(item => item.id == id);
            if (idx === -1) return;

            this.cart[idx].quantity += delta;

            if (this.cart[idx].quantity > this.products.find(p => p.id == id).stock) {
                this.cart[idx].quantity = this.products.find(p => p.id == id).stock;
            }

            if (this.cart[idx].quantity <= 0) {
                this.cart.splice(idx, 1);
            }

            this.saveAndSync();
        }

        removeItem(id) {
            this.cart = this.cart.filter(item => item.id != id);
            this.saveAndSync();
        }

        saveAndSync() {
            if (window.db) window.db.saveCart(this.cart);
            this.updateCartUI();
        }

        initPayPal(total) {
            const container = document.getElementById('paypal-button-container');
            if (!container || this.paypalInitialized) return;

            container.innerHTML = ''; // Keep it clean
            this.paypalInitialized = true;

            paypal.Buttons({
                createOrder: (data, actions) => {
                    return actions.order.create({
                        purchase_units: [{
                            amount: { value: total.toString() }
                        }]
                    });
                },
                onApprove: (data, actions) => {
                    return actions.order.capture().then(details => {
                        this.processOrder();
                    });
                }
            }).render('#paypal-button-container');
        }

        processOrder() {
            // Deduct stock and clear cart
            this.cart.forEach(item => {
                const product = this.products.find(p => p.id == item.id);
                product.stock -= item.quantity;
                window.db.updateProduct(item.id, { stock: product.stock });
            });

            window.db.addOrder({
                items: [...this.cart],
                total: this.cart.reduce((sum, i) => sum + (i.price * i.quantity), 0),
                user: window.db.getUser() || { name: 'VALUED CUSTOMER' }
            });

            this.cart = [];
            this.saveAndSync();
            this.products = window.db.getProducts();
            this.renderProducts();
            window.UI.toggleCart(false);
            window.UI.showNotification("TRANSACTION COMPLETE");
        }

        init() {
            this.renderProducts();
            this.updateCartUI();

            document.addEventListener('click', (e) => {
                const addBtn = e.target.closest('.add-to-cart-action');
                if (addBtn) this.addToCart(addBtn.dataset.id);

                const qtyBtn = e.target.closest('.qty-change');
                if (qtyBtn) this.handleQuantity(qtyBtn.dataset.id, parseInt(qtyBtn.dataset.delta));

                const removeBtn = e.target.closest('.remove-item');
                if (removeBtn) this.removeItem(removeBtn.dataset.id);
            });
        }
    }

    window.addEventListener('load', () => {
        window.shop = new Shop();
    });
})();
