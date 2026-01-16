// Dashboard functionality
document.addEventListener('DOMContentLoaded', function() {
    loadDashboardData();
    
    // Refresh data every minute
    setInterval(loadDashboardData, 60000);
    
    // Auto-refresh chart when tab becomes visible
    document.addEventListener('visibilitychange', function() {
        if (!document.hidden) {
            loadDashboardData();
        }
    });
});

async function loadDashboardData() {
    try {
        await Promise.all([
            loadSummary(),
            loadChart(),
            loadRecentTransactions(),
            loadLowStock()
        ]);
    } catch (error) {
        console.error('Failed to load dashboard data:', error);
    }
}

async function loadSummary() {
    try {
        const data = await apiRequest('/api/dashboard/summary');
        
        document.getElementById('today-income').textContent = formatCurrency(data.today_income);
        document.getElementById('today-transactions').textContent = data.today_transactions;
        document.getElementById('total-products').textContent = data.total_products;
        document.getElementById('low-stock-count').textContent = data.low_stock.length;
    } catch (error) {
        console.error('Failed to load summary:', error);
    }
}

async function loadChart() {
    try {
        const data = await apiRequest('/api/dashboard/chart');
        const ctx = document.getElementById('income-chart');
        
        if (!ctx) return;
        
        // Destroy existing chart
        if (window.incomeChart) {
            window.incomeChart.destroy();
        }
        
        window.incomeChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.labels,
                datasets: [{
                    label: 'Pendapatan (Rp)',
                    data: data.data,
                    borderColor: '#4361ee',
                    backgroundColor: 'rgba(67, 97, 238, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `Rp ${context.raw.toLocaleString('id-ID')}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return 'Rp ' + value.toLocaleString('id-ID');
                            }
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        }
                    },
                    x: {
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        }
                    }
                }
            }
        });
    } catch (error) {
        console.error('Failed to load chart:', error);
    }
}

async function loadRecentTransactions() {
    try {
        const data = await apiRequest('/api/reports/sales?period=today');
        const container = document.getElementById('recent-transactions');
        
        if (!container) return;
        
        if (!data.transactions || data.transactions.length === 0) {
            container.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-state">
                        <i class="fas fa-receipt"></i>
                        <p>Belum ada transaksi hari ini</p>
                    </td>
                </tr>
            `;
            return;
        }
        
        container.innerHTML = data.transactions.slice(0, 10).map(transaction => `
            <tr>
                <td>${transaction.transaction_number}</td>
                <td>${formatDate(transaction.transaction_date)}</td>
                <td>${formatCurrency(transaction.total_amount)}</td>
                <td>${formatCurrency(transaction.cash_paid)}</td>
                <td>${formatCurrency(transaction.change_amount)}</td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Failed to load recent transactions:', error);
    }
}

async function loadLowStock() {
    try {
        const data = await apiRequest('/api/dashboard/summary');
        const container = document.getElementById('low-stock-list');
        
        if (!container) return;
        
        if (!data.low_stock || data.low_stock.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-check-circle"></i>
                    <p>Tidak ada barang dengan stok menipis</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = data.low_stock.map(product => `
            <div class="low-stock-item">
                <div class="low-stock-info">
                    <h4>${product.name}</h4>
                    <p>Stok: ${product.stock} | Minimal: ${product.min_stock}</p>
                </div>
                <div class="low-stock-actions">
                    <button class="btn btn-sm btn-warning" onclick="goToRestock(${product.id})">
                        <i class="fas fa-plus"></i> Restok
                    </button>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Failed to load low stock:', error);
    }
}

function goToRestock(productId) {
    window.location.href = `pages/restok.html?product_id=${productId}`;
}