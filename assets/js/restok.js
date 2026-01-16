// restok.js - Handles restocking
document.addEventListener('DOMContentLoaded', function() {
    initializeRestok();
});

function initializeRestok() {
    loadProductsForRestok();
    loadRestokHistory();
    setupEventListenersRestok();
}

function setupEventListenersRestok() {
    // Form restok
    const formRestok = document.getElementById('form-restok');
    if (formRestok) {
        formRestok.addEventListener('submit', function(e) {
            e.preventDefault();
            processRestok();
        });
    }
    
    // Product select change
    const productSelect = document.getElementById('product-select');
    if (productSelect) {
        productSelect.addEventListener('change', function() {
            updateCurrentStock(this.value);
        });
    }
}

async function loadProductsForRestok() {
    const select = document.getElementById('product-select');
    if (!select) return;
    
    try {
        const products = await loadProducts();
        
        // Clear existing options except the first one
        select.innerHTML = '<option value="">Cari atau pilih barang...</option>';
        
        products.forEach(product => {
            const option = document.createElement('option');
            option.value = product.id;
            option.textContent = `${product.name} (Stok: ${product.stock})`;
            select.appendChild(option);
        });
        
    } catch (error) {
        console.error('Failed to load products for restok:', error);
    }
}

async function updateCurrentStock(productId) {
    const currentStockInput = document.getElementById('current-stock');
    if (!currentStockInput) return;
    
    if (!productId) {
        currentStockInput.value = '';
        return;
    }
    
    try {
        // Load product details
        const products = await loadProducts();
        const product = products.find(p => p.id === parseInt(productId));
        
        if (product) {
            currentStockInput.value = product.stock;
        }
    } catch (error) {
        console.error('Failed to update current stock:', error);
    }
}

async function processRestok() {
    const productSelect = document.getElementById('product-select');
    const quantityInput = document.getElementById('restock-quantity');
    const noteInput = document.getElementById('restock-note');
    
    if (!productSelect.value) {
        showNotification('error', 'Pilih barang terlebih dahulu');
        return;
    }
    
    const quantity = parseInt(quantityInput.value);
    if (!quantity || quantity <= 0) {
        showNotification('error', 'Jumlah restok harus lebih dari 0');
        return;
    }
    
    const restokData = {
        product_id: parseInt(productSelect.value),
        quantity: quantity,
        note: noteInput.value
    };
    
    try {
        showNotification('info', 'Memproses restok...');
        
        await apiRequest('/api/restock', 'POST', restokData);
        
        showNotification('success', 'Restok berhasil dilakukan');
        
        // Reset form
        document.getElementById('form-restok').reset();
        document.getElementById('current-stock').value = '';
        
        // Reload data
        loadProductsForRestok();
        loadRestokHistory();
        
    } catch (error) {
        console.error('Failed to process restok:', error);
        showNotification('error', 'Gagal melakukan restok');
    }
}

async function loadRestokHistory() {
    const container = document.getElementById('table-restok');
    const loading = document.getElementById('loading-restok');
    
    if (loading) loading.style.display = 'block';
    if (container) container.innerHTML = '';
    
    try {
        const logs = await apiRequest('/api/restock/logs');
        
        if (loading) loading.style.display = 'none';
        if (!container) return;
        
        if (!logs || logs.length === 0) {
            container.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        <i class="fas fa-history"></i>
                        <p>Belum ada riwayat restok</p>
                    </td>
                </tr>
            `;
            return;
        }
        
        container.innerHTML = logs.map(log => `
            <tr>
                <td>${formatDate(log.created_at)}</td>
                <td>${log.product_name} (${log.barcode || '-'})</td>
                <td>${log.old_stock}</td>
                <td>${log.new_stock}</td>
                <td>
                    <span class="${log.difference > 0 ? 'positive' : 'negative'}">
                        ${log.difference > 0 ? '+' : ''}${log.difference}
                    </span>
                </td>
                <td>${log.note || '-'}</td>
            </tr>
        `).join('');
        
    } catch (error) {
        console.error('Failed to load restok history:', error);
        if (loading) loading.style.display = 'none';
        if (container) {
            container.innerHTML = `
                <tr>
                    <td colspan="6" class="error-state">
                        <i class="fas fa-exclamation-triangle"></i>
                        <p>Gagal memuat riwayat restok</p>
                    </td>
                </tr>
            `;
        }
    }
}