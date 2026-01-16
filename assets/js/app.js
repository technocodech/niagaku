// BASE API URL from Ngrok
// GANTI DENGAN URL NGROK ANDA
const BASE_API_URL = 'https://1234abcd.ngrok.io';

// Global state
const AppState = {
    cart: [],
    products: [],
    currentTransaction: null
};

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    initializeSidebar();
    initializeTheme();
    checkConnection();
    
    // Check connection every 30 seconds
    setInterval(checkConnection, 30000);
});

// Sidebar functionality
function initializeSidebar() {
    const toggleSidebar = document.getElementById('toggle-sidebar');
    const closeSidebar = document.getElementById('close-sidebar');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');

    if (toggleSidebar && sidebar) {
        toggleSidebar.addEventListener('click', function() {
            sidebar.classList.add('active');
            overlay.classList.add('active');
            document.body.style.overflow = 'hidden';
        });
    }

    if (closeSidebar && sidebar) {
        closeSidebar.addEventListener('click', function() {
            sidebar.classList.remove('active');
            overlay.classList.remove('active');
            document.body.style.overflow = '';
        });
    }

    if (overlay && sidebar) {
        overlay.addEventListener('click', function() {
            sidebar.classList.remove('active');
            overlay.classList.remove('active');
            document.body.style.overflow = '';
        });
    }

    // Auto-hide sidebar on mobile
    if (window.innerWidth <= 992) {
        sidebar.classList.remove('active');
    }

    // Handle window resize
    window.addEventListener('resize', function() {
        if (window.innerWidth > 992) {
            sidebar.classList.add('active');
            overlay.classList.remove('active');
            document.body.style.overflow = '';
        } else {
            sidebar.classList.remove('active');
        }
    });
}

// Theme functionality
function initializeTheme() {
    const themeToggle = document.getElementById('theme-toggle');
    
    if (themeToggle) {
        // Load saved theme
        const savedTheme = localStorage.getItem('theme') || 'light';
        if (savedTheme === 'dark') {
            document.body.classList.add('dark-mode');
            updateThemeIcon('sun');
        } else {
            updateThemeIcon('moon');
        }
        
        themeToggle.addEventListener('click', function() {
            document.body.classList.toggle('dark-mode');
            const isDarkMode = document.body.classList.contains('dark-mode');
            
            // Save preference
            localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
            
            // Update icon
            updateThemeIcon(isDarkMode ? 'sun' : 'moon');
        });
    }
}

function updateThemeIcon(iconName) {
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        const icon = themeToggle.querySelector('i');
        icon.className = `fas fa-${iconName}`;
    }
}

// Connection status
async function checkConnection() {
    const statusElement = document.getElementById('connection-status');
    
    if (!statusElement) return;
    
    try {
        statusElement.className = 'connection-status connecting';
        statusElement.innerHTML = '<i class="fas fa-circle"></i> <span>Menyambung...</span>';
        
        const response = await fetch(`${BASE_API_URL}/api/health`);
        
        if (response.ok) {
            statusElement.className = 'connection-status';
            statusElement.innerHTML = '<i class="fas fa-circle"></i> <span>Terhubung</span>';
        } else {
            throw new Error('Server error');
        }
    } catch (error) {
        statusElement.className = 'connection-status error';
        statusElement.innerHTML = '<i class="fas fa-circle"></i> <span>Koneksi Gagal</span>';
        console.error('Connection error:', error);
    }
}

// API Request helper
async function apiRequest(endpoint, method = 'GET', data = null) {
    const url = `${BASE_API_URL}${endpoint}`;
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json'
        }
    };

    if (data) {
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(url, options);
        
        if (!response.ok) {
            const error = await response.json().catch(() => ({ error: 'Server error' }));
            throw new Error(error.error || `HTTP ${response.status}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error(`API request failed (${endpoint}):`, error);
        showNotification('error', `Gagal menghubungi server: ${error.message}`);
        throw error;
    }
}

// Notification system
function showNotification(type, message) {
    // Remove existing notifications
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };
    
    notification.innerHTML = `
        <i class="fas ${icons[type] || 'fa-info-circle'}"></i>
        <span>${message}</span>
        <button class="notification-close"><i class="fas fa-times"></i></button>
    `;
    
    // Add styles
    const style = document.createElement('style');
    style.textContent = `
        .notification {
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 5px;
            display: flex;
            align-items: center;
            gap: 10px;
            color: white;
            z-index: 9999;
            animation: slideIn 0.3s ease;
            max-width: 400px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        .notification-success { background-color: #10b981; }
        .notification-error { background-color: #ef4444; }
        .notification-warning { background-color: #f59e0b; }
        .notification-info { background-color: #3b82f6; }
        .notification-close {
            background: none;
            border: none;
            color: white;
            cursor: pointer;
            margin-left: auto;
            padding: 0;
        }
    `;
    
    document.head.appendChild(style);
    document.body.appendChild(notification);
    
    // Add close button functionality
    notification.querySelector('.notification-close').addEventListener('click', () => {
        notification.remove();
    });
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

// Format currency
function formatCurrency(amount) {
    return 'Rp ' + amount.toLocaleString('id-ID');
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Load products for cashier
async function loadProducts(search = '', category = '') {
    try {
        const params = new URLSearchParams();
        if (search) params.append('search', search);
        if (category) params.append('category', category);
        
        const query = params.toString() ? `?${params.toString()}` : '';
        const products = await apiRequest(`/api/products${query}`);
        
        AppState.products = products;
        return products;
    } catch (error) {
        return [];
    }
}

// Cart management
function addToCart(product, quantity = 1) {
    const existingItem = AppState.cart.find(item => item.product_id === product.id);
    
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        AppState.cart.push({
            product_id: product.id,
            name: product.name,
            price: product.selling_price,
            quantity: quantity,
            stock: product.stock
        });
    }
    
    updateCartDisplay();
    showNotification('success', `${product.name} ditambahkan ke keranjang`);
}

function updateCartItem(productId, quantity) {
    const item = AppState.cart.find(item => item.product_id === productId);
    
    if (item) {
        if (quantity <= 0) {
            removeFromCart(productId);
        } else if (quantity > item.stock) {
            showNotification('error', 'Stok tidak mencukupi');
            return false;
        } else {
            item.quantity = quantity;
        }
        
        updateCartDisplay();
        return true;
    }
    
    return false;
}

function removeFromCart(productId) {
    AppState.cart = AppState.cart.filter(item => item.product_id !== productId);
    updateCartDisplay();
    showNotification('info', 'Item dihapus dari keranjang');
}

function clearCart() {
    AppState.cart = [];
    updateCartDisplay();
}

function getCartTotal() {
    return AppState.cart.reduce((total, item) => total + (item.price * item.quantity), 0);
}

// Export for use in other modules
window.AppState = AppState;
window.apiRequest = apiRequest;
window.showNotification = showNotification;
window.formatCurrency = formatCurrency;
window.formatDate = formatDate;
window.loadProducts = loadProducts;
window.addToCart = addToCart;
window.updateCartItem = updateCartItem;
window.removeFromCart = removeFromCart;
window.clearCart = clearCart;
window.getCartTotal = getCartTotal;