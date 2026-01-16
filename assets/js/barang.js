// barang.js - Handles product management
document.addEventListener('DOMContentLoaded', function() {
    initializeBarang();
});

function initializeBarang() {
    loadProductsTable();
    setupEventListeners();
}

function setupEventListeners() {
    // Form tambah barang
    const formTambah = document.getElementById('form-tambah-barang');
    if (formTambah) {
        formTambah.addEventListener('submit', function(e) {
            e.preventDefault();
            tambahBarang();
        });
    }

    // Search
    const searchInput = document.getElementById('search-barang');
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', function(e) {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                loadProductsTable(e.target.value);
            }, 500);
        });
    }

    // Filter category
    const filterCategory = document.getElementById('filter-category');
    if (filterCategory) {
        filterCategory.addEventListener('change', function() {
            const search = document.getElementById('search-barang').value;
            loadProductsTable(search, this.value);
        });
    }

    // Edit modal
    const closeEdit = document.getElementById('close-edit');
    const cancelEdit = document.getElementById('cancel-edit');
    const saveEdit = document.getElementById('save-edit');

    if (closeEdit) {
        closeEdit.addEventListener('click', () => {
            document.getElementById('edit-modal').classList.remove('active');
        });
    }

    if (cancelEdit) {
        cancelEdit.addEventListener('click', () => {
            document.getElementById('edit-modal').classList.remove('active');
        });
    }

    if (saveEdit) {
        saveEdit.addEventListener('click', updateBarang);
    }
}

async function loadProductsTable(search = '', category = '') {
    const container = document.getElementById('table-barang');
    const loading = document.getElementById('loading-barang');
    
    if (loading) loading.style.display = 'block';
    if (container) container.innerHTML = '';
    
    try {
        const products = await loadProducts(search, category);
        
        if (loading) loading.style.display = 'none';
        if (!container) return;
        
        if (products.length === 0) {
            container.innerHTML = `
                <tr>
                    <td colspan="8" class="empty-state">
                        <i class="fas fa-box-open"></i>
                        <p>Tidak ada data barang</p>
                    </td>
                </tr>
            `;
            return;
        }
        
        container.innerHTML = products.map(product => `
            <tr>
                <td>${product.barcode || '-'}</td>
                <td>${product.name}</td>
                <td><span class="badge category-${product.category}">${product.category}</span></td>
                <td>${formatCurrency(product.purchase_price)}</td>
                <td>${formatCurrency(product.selling_price)}</td>
                <td>
                    <span class="stock ${product.stock <= product.min_stock ? 'low-stock' : ''}">
                        ${product.stock}
                        ${product.stock <= product.min_stock ? '<i class="fas fa-exclamation-triangle"></i>' : ''}
                    </span>
                </td>
                <td>${product.min_stock}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-outline" onclick="editBarang(${product.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
        
    } catch (error) {
        console.error('Failed to load products:', error);
        if (loading) loading.style.display = 'none';
        if (container) {
            container.innerHTML = `
                <tr>
                    <td colspan="8" class="error-state">
                        <i class="fas fa-exclamation-triangle"></i>
                        <p>Gagal memuat data barang</p>
                    </td>
                </tr>
            `;
        }
    }
}

async function tambahBarang() {
    const form = document.getElementById('form-tambah-barang');
    const formData = {
        barcode: document.getElementById('barcode').value,
        name: document.getElementById('name').value,
        category: document.getElementById('category').value,
        purchase_price: parseInt(document.getElementById('purchase_price').value),
        selling_price: parseInt(document.getElementById('selling_price').value),
        stock: parseInt(document.getElementById('stock').value),
        min_stock: parseInt(document.getElementById('min_stock').value) || 10
    };
    
    // Validasi
    if (!formData.name || !formData.category || !formData.purchase_price || !formData.selling_price) {
        showNotification('error', 'Harap lengkapi semua field yang wajib diisi');
        return;
    }
    
    if (formData.selling_price < formData.purchase_price) {
        showNotification('error', 'Harga jual tidak boleh kurang dari harga beli');
        return;
    }
    
    try {
        showNotification('info', 'Menyimpan barang...');
        
        const result = await apiRequest('/api/products', 'POST', formData);
        
        showNotification('success', 'Barang berhasil ditambahkan');
        form.reset();
        loadProductsTable();
        
    } catch (error) {
        console.error('Failed to add product:', error);
        showNotification('error', error.message || 'Gagal menambahkan barang');
    }
}

async function editBarang(productId) {
    try {
        const products = await loadProducts();
        const product = products.find(p => p.id === productId);
        
        if (!product) {
            showNotification('error', 'Barang tidak ditemukan');
            return;
        }
        
        // Isi form edit
        document.getElementById('edit-id').value = product.id;
        document.getElementById('edit-barcode').value = product.barcode || '';
        document.getElementById('edit-name').value = product.name;
        document.getElementById('edit-category').value = product.category;
        document.getElementById('edit-purchase_price').value = product.purchase_price;
        document.getElementById('edit-selling_price').value = product.selling_price;
        document.getElementById('edit-min_stock').value = product.min_stock;
        
        // Tampilkan modal
        document.getElementById('edit-modal').classList.add('active');
        
    } catch (error) {
        console.error('Failed to load product for edit:', error);
        showNotification('error', 'Gagal memuat data barang');
    }
}

async function updateBarang() {
    const productId = document.getElementById('edit-id').value;
    const formData = {
        name: document.getElementById('edit-name').value,
        category: document.getElementById('edit-category').value,
        purchase_price: parseInt(document.getElementById('edit-purchase_price').value),
        selling_price: parseInt(document.getElementById('edit-selling_price').value),
        min_stock: parseInt(document.getElementById('edit-min_stock').value)
    };
    
    // Validasi
    if (!formData.name || !formData.category || !formData.purchase_price || !formData.selling_price) {
        showNotification('error', 'Harap lengkapi semua field');
        return;
    }
    
    try {
        showNotification('info', 'Memperbarui barang...');
        
        await apiRequest(`/api/products/${productId}`, 'PUT', formData);
        
        showNotification('success', 'Barang berhasil diperbarui');
        document.getElementById('edit-modal').classList.remove('active');
        loadProductsTable();
        
    } catch (error) {
        console.error('Failed to update product:', error);
        showNotification('error', 'Gagal memperbarui barang');
    }
}