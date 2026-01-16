// Cashier functionality
document.addEventListener('DOMContentLoaded', function() {
    initializeCashier();
});

function initializeCashier() {
    loadProductsForCashier();
    initializeEventListeners();
    updateCartDisplay();
}

async function loadProductsForCashier(search = '', category = '') {
    const container = document.getElementById('products-grid');
    
    if (!container) return;
    
    // Show loading
    container.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 40px;">
            <div class="spinner"></div>
            <p>Memuat produk...</p>
        </div>
    `;
    
    try {
        const products = await loadProducts(search, category);
        
        if (products.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="grid-column: 1/-1;">
                    <i class="fas fa-box-open"></i>
                    <p>Tidak ada produk ditemukan</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = products.map(product => `
            <div class="product-card" data-id="${product.id}" onclick="selectProduct(${product.id})">
                <div class="product-name">${product.name}</div>
                <div class="product-price">${formatCurrency(product.selling_price)}</div>
                <div class="product-stock">
                    Stok: ${product.stock} | ${product.category}
                </div>
                ${product.stock <= 0 ? '<div class="out-of-stock">Habis</div>' : ''}
            </div>
        `).join('');
    } catch (error) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <i class="fas fa-exclamation-triangle"></i>
                <p>Gagal memuat produk</p>
                <button class="btn btn-sm btn-primary" onclick="loadProductsForCashier()">
                    <i class="fas fa-redo"></i> Coba Lagi
                </button>
            </div>
        `;
    }
}

function initializeEventListeners() {
    // Search functionality
    const searchInput = document.getElementById('search-product');
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', function(e) {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                loadProductsForCashier(e.target.value);
            }, 500);
        });
    }
    
    // Category filter
    document.querySelectorAll('.category-filter button').forEach(button => {
        button.addEventListener('click', function() {
            document.querySelectorAll('.category-filter button').forEach(btn => {
                btn.classList.remove('active');
            });
            this.classList.add('active');
            loadProductsForCashier(searchInput?.value || '', this.dataset.category);
        });
    });
    
    // Clear cart
    const clearCartBtn = document.getElementById('clear-cart');
    if (clearCartBtn) {
        clearCartBtn.addEventListener('click', clearCart);
    }
    
    // Process payment
    const processPaymentBtn = document.getElementById('process-payment');
    if (processPaymentBtn) {
        processPaymentBtn.addEventListener('click', processPayment);
    }
    
    // Cash paid input
    const cashPaidInput = document.getElementById('cash-paid');
    if (cashPaidInput) {
        cashPaidInput.addEventListener('input', updateChangeAmount);
    }
    
    // Receipt modal
    const closeReceiptBtn = document.getElementById('close-receipt');
    if (closeReceiptBtn) {
        closeReceiptBtn.addEventListener('click', () => {
            document.getElementById('receipt-modal').classList.remove('active');
        });
    }
    
    // Print receipt
    const printReceiptBtn = document.getElementById('print-receipt');
    if (printReceiptBtn) {
        printReceiptBtn.addEventListener('click', printReceipt);
    }
    
    // Download receipt as PDF
    const downloadPdfBtn = document.getElementById('download-receipt-pdf');
    if (downloadPdfBtn) {
        downloadPdfBtn.addEventListener('click', downloadReceiptPdf);
    }
    
    // Download receipt as image
    const downloadImageBtn = document.getElementById('download-receipt-image');
    if (downloadImageBtn) {
        downloadImageBtn.addEventListener('click', downloadReceiptImage);
    }
}

function selectProduct(productId) {
    const product = AppState.products.find(p => p.id === productId);
    
    if (!product) {
        showNotification('error', 'Produk tidak ditemukan');
        return;
    }
    
    if (product.stock <= 0) {
        showNotification('error', 'Stok produk habis');
        return;
    }
    
    addToCart(product, 1);
}

function updateCartDisplay() {
    const container = document.getElementById('cart-items');
    const subtotalElement = document.getElementById('cart-subtotal');
    const totalElement = document.getElementById('cart-total');
    
    if (!container) return;
    
    if (AppState.cart.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-shopping-cart"></i>
                <p>Keranjang kosong</p>
                <p class="text-muted">Pilih produk dari daftar</p>
            </div>
        `;
        
        if (subtotalElement) subtotalElement.textContent = 'Rp 0';
        if (totalElement) totalElement.textContent = 'Rp 0';
        
        return;
    }
    
    container.innerHTML = AppState.cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-info">
                <h4>${item.name}</h4>
                <p>${formatCurrency(item.price)}</p>
            </div>
            <div class="cart-item-actions">
                <div class="quantity-control">
                    <button onclick="updateCartItemQuantity(${item.product_id}, ${item.quantity - 1})">
                        <i class="fas fa-minus"></i>
                    </button>
                    <input type="number" value="${item.quantity}" 
                           min="1" max="${item.stock}"
                           onchange="updateCartItemInput(${item.product_id}, this.value)">
                    <button onclick="updateCartItemQuantity(${item.product_id}, ${item.quantity + 1})">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
                <div class="cart-item-total">
                    ${formatCurrency(item.price * item.quantity)}
                </div>
                <button class="btn btn-icon btn-danger" 
                        onclick="removeFromCart(${item.product_id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    const subtotal = getCartTotal();
    if (subtotalElement) subtotalElement.textContent = formatCurrency(subtotal);
    if (totalElement) totalElement.textContent = formatCurrency(subtotal);
    
    updateChangeAmount();
}

function updateCartItemQuantity(productId, newQuantity) {
    updateCartItem(productId, newQuantity);
}

function updateCartItemInput(productId, value) {
    const quantity = parseInt(value) || 1;
    updateCartItem(productId, quantity);
}

function updateChangeAmount() {
    const cashPaidInput = document.getElementById('cash-paid');
    const changeAmountDiv = document.getElementById('change-amount');
    const changeValueSpan = document.getElementById('change-value');
    
    if (!cashPaidInput || !changeAmountDiv || !changeValueSpan) return;
    
    const cashPaid = parseFloat(cashPaidInput.value) || 0;
    const total = getCartTotal();
    const change = cashPaid - total;
    
    if (cashPaid > 0 && change >= 0) {
        changeAmountDiv.style.display = 'block';
        changeValueSpan.textContent = formatCurrency(change);
    } else {
        changeAmountDiv.style.display = 'none';
    }
}

async function processPayment() {
    if (AppState.cart.length === 0) {
        showNotification('warning', 'Keranjang belanja kosong');
        return;
    }
    
    const cashPaidInput = document.getElementById('cash-paid');
    const cashPaid = parseFloat(cashPaidInput?.value) || 0;
    const total = getCartTotal();
    
    if (cashPaid < total) {
        showNotification('error', `Jumlah tunai kurang. Total: ${formatCurrency(total)}`);
        return;
    }
    
    try {
        showNotification('info', 'Memproses transaksi...');
        
        const transactionData = {
            items: AppState.cart.map(item => ({
                product_id: item.product_id,
                quantity: item.quantity
            })),
            cash_paid: cashPaid
        };
        
        const result = await apiRequest('/api/cashier/transaction', 'POST', transactionData);
        
        showNotification('success', 'Transaksi berhasil!');
        
        // Store transaction info
        AppState.currentTransaction = result;
        
        // Clear cart
        clearCart();
        
        // Show receipt
        showReceipt(result.transaction_number);
        
    } catch (error) {
        console.error('Payment failed:', error);
    }
}

async function showReceipt(transactionNumber) {
    try {
        const receiptContent = document.getElementById('receipt-content');
        if (receiptContent) {
            receiptContent.innerHTML = `
                <div style="text-align: center; padding: 20px;">
                    <div class="spinner"></div>
                    <p>Memuat struk...</p>
                </div>
            `;
        }
        
        const modal = document.getElementById('receipt-modal');
        if (modal) {
            modal.classList.add('active');
        }
        
        // Load transaction details
        const transaction = await apiRequest(`/api/reports/transaction/${transactionNumber}`);
        
        if (receiptContent) {
            receiptContent.innerHTML = `
                <div style="text-align: center; margin-bottom: 20px;">
                    <h3>TOKO MAKMUR JAYA</h3>
                    <p>Jl. Contoh No. 123, Jakarta</p>
                    <p>Telp: 0812-3456-7890</p>
                </div>
                
                <div style="margin-bottom: 20px;">
                    <p><strong>No Transaksi:</strong> ${transaction.transaction.transaction_number}</p>
                    <p><strong>Tanggal:</strong> ${formatDate(transaction.transaction.transaction_date)}</p>
                </div>
                
                <table style="width: 100%; margin-bottom: 20px;">
                    <thead>
                        <tr>
                            <th style="text-align: left;">Item</th>
                            <th style="text-align: right;">Qty</th>
                            <th style="text-align: right;">Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${transaction.items.map(item => `
                            <tr>
                                <td>${item.product_name}</td>
                                <td style="text-align: right;">${item.quantity}</td>
                                <td style="text-align: right;">${formatCurrency(item.subtotal)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                
                <div style="border-top: 2px solid #333; padding-top: 10px; margin-bottom: 20px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                        <strong>Total:</strong>
                        <strong>${formatCurrency(transaction.transaction.total_amount)}</strong>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                        <span>Tunai:</span>
                        <span>${formatCurrency(transaction.transaction.cash_paid)}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between;">
                        <span>Kembali:</span>
                        <span>${formatCurrency(transaction.transaction.change_amount)}</span>
                    </div>
                </div>
                
                <div style="text-align: center; margin-top: 20px;">
                    <p><em>Terima kasih telah berbelanja</em></p>
                    <p><em>Selamat datang kembali</em></p>
                </div>
            `;
        }
        
    } catch (error) {
        console.error('Failed to load receipt:', error);
        showNotification('error', 'Gagal memuat struk');
    }
}

function printReceipt() {
    window.print();
}

async function downloadReceiptPdf() {
    if (!AppState.currentTransaction) return;
    
    try {
        const transactionNumber = AppState.currentTransaction.transaction_number;
        const url = `${BASE_API_URL}/api/receipt/pdf/${transactionNumber}`;
        
        // Trigger download
        const link = document.createElement('a');
        link.href = url;
        link.download = `struk_${transactionNumber}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showNotification('success', 'Struk PDF sedang diunduh');
    } catch (error) {
        showNotification('error', 'Gagal mengunduh struk PDF');
    }
}

async function downloadReceiptImage() {
    if (!AppState.currentTransaction) return;
    
    try {
        const transactionNumber = AppState.currentTransaction.transaction_number;
        const url = `${BASE_API_URL}/api/receipt/image/${transactionNumber}`;
        
        // Trigger download
        const link = document.createElement('a');
        link.href = url;
        link.download = `struk_${transactionNumber}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showNotification('success', 'Struk gambar sedang diunduh');
    } catch (error) {
        showNotification('error', 'Gagal mengunduh struk gambar');
    }
}