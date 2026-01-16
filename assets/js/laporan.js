// laporan.js - Handles reports
document.addEventListener('DOMContentLoaded', function() {
    initializeLaporan();
});

function initializeLaporan() {
    setupEventListenersLaporan();
    loadDefaultReport();
}

function setupEventListenersLaporan() {
    // Period selector
    const periodSelect = document.getElementById('report-period');
    if (periodSelect) {
        periodSelect.addEventListener('change', function() {
            const customDateRange = document.getElementById('custom-date-range');
            if (this.value === 'custom') {
                customDateRange.style.display = 'block';
                
                // Set default dates (last 7 days)
                const endDate = new Date();
                const startDate = new Date();
                startDate.setDate(startDate.getDate() - 7);
                
                document.getElementById('start-date').value = startDate.toISOString().split('T')[0];
                document.getElementById('end-date').value = endDate.toISOString().split('T')[0];
            } else {
                customDateRange.style.display = 'none';
            }
        });
    }
    
    // Generate report button
    const generateBtn = document.getElementById('generate-report');
    if (generateBtn) {
        generateBtn.addEventListener('click', generateReport);
    }
    
    // Download PDF button
    const downloadPdfBtn = document.getElementById('download-pdf');
    if (downloadPdfBtn) {
        downloadPdfBtn.addEventListener('click', downloadReportPdf);
    }
    
    // Detail modal
    const closeDetail = document.getElementById('close-detail');
    const closeDetailBtn = document.getElementById('close-detail-btn');
    
    if (closeDetail) {
        closeDetail.addEventListener('click', () => {
            document.getElementById('detail-modal').classList.remove('active');
        });
    }
    
    if (closeDetailBtn) {
        closeDetailBtn.addEventListener('click', () => {
            document.getElementById('detail-modal').classList.remove('active');
        });
    }
}

async function loadDefaultReport() {
    // Load today's report by default
    await loadReportData('today');
}

async function generateReport() {
    const period = document.getElementById('report-period').value;
    
    if (period === 'custom') {
        const startDate = document.getElementById('start-date').value;
        const endDate = document.getElementById('end-date').value;
        
        if (!startDate || !endDate) {
            showNotification('error', 'Pilih rentang tanggal terlebih dahulu');
            return;
        }
        
        // For custom date, use month endpoint for now
        await loadReportData('month');
    } else {
        await loadReportData(period);
    }
}

async function loadReportData(period) {
    try {
        showNotification('info', 'Memuat laporan...');
        
        const data = await apiRequest(`/api/reports/sales?period=${period}`);
        
        // Update summary
        document.getElementById('total-income').textContent = formatCurrency(data.totals.total_amount);
        document.getElementById('total-transactions').textContent = data.totals.total_transactions;
        
        // Calculate total items sold
        let totalItems = 0;
        if (data.transactions) {
            data.transactions.forEach(transaction => {
                totalItems += transaction.items_count || 0;
            });
        }
        document.getElementById('total-items').textContent = totalItems;
        
        // Update transactions table
        updateTransactionsTable(data.transactions);
        
        // Update chart
        updateSalesChart(data, period);
        
        showNotification('success', 'Laporan berhasil dimuat');
        
    } catch (error) {
        console.error('Failed to load report:', error);
        showNotification('error', 'Gagal memuat laporan');
    }
}

function updateTransactionsTable(transactions) {
    const container = document.getElementById('table-transactions');
    const loading = document.getElementById('loading-transactions');
    
    if (loading) loading.style.display = 'none';
    if (!container) return;
    
    if (!transactions || transactions.length === 0) {
        container.innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    <i class="fas fa-receipt"></i>
                    <p>Tidak ada transaksi pada periode ini</p>
                </td>
            </tr>
        `;
        return;
    }
    
    container.innerHTML = transactions.map(transaction => `
        <tr>
            <td>${transaction.transaction_number}</td>
            <td>${formatDate(transaction.transaction_date)}</td>
            <td>${formatCurrency(transaction.total_amount)}</td>
            <td>${formatCurrency(transaction.cash_paid)}</td>
            <td>${formatCurrency(transaction.change_amount)}</td>
            <td>
                <button class="btn btn-sm btn-outline" onclick="showTransactionDetail('${transaction.transaction_number}')">
                    <i class="fas fa-eye"></i> Lihat
                </button>
            </td>
        </tr>
    `).join('');
}

async function showTransactionDetail(transactionNumber) {
    try {
        const transaction = await apiRequest(`/api/reports/transaction/${transactionNumber}`);
        
        const detailContent = document.getElementById('detail-content');
        if (detailContent) {
            detailContent.innerHTML = `
                <div class="transaction-detail">
                    <div class="detail-header">
                        <h4>Transaksi: ${transaction.transaction.transaction_number}</h4>
                        <p>Tanggal: ${formatDate(transaction.transaction.transaction_date)}</p>
                    </div>
                    
                    <table class="detail-table">
                        <thead>
                            <tr>
                                <th>Barang</th>
                                <th>Qty</th>
                                <th>Harga</th>
                                <th>Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${transaction.items.map(item => `
                                <tr>
                                    <td>${item.product_name}</td>
                                    <td>${item.quantity}</td>
                                    <td>${formatCurrency(item.price)}</td>
                                    <td>${formatCurrency(item.subtotal)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                        <tfoot>
                            <tr>
                                <td colspan="3" style="text-align: right;"><strong>Total:</strong></td>
                                <td><strong>${formatCurrency(transaction.transaction.total_amount)}</strong></td>
                            </tr>
                            <tr>
                                <td colspan="3" style="text-align: right;">Tunai:</td>
                                <td>${formatCurrency(transaction.transaction.cash_paid)}</td>
                            </tr>
                            <tr>
                                <td colspan="3" style="text-align: right;">Kembali:</td>
                                <td>${formatCurrency(transaction.transaction.change_amount)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            `;
        }
        
        document.getElementById('detail-modal').classList.add('active');
        
    } catch (error) {
        console.error('Failed to load transaction detail:', error);
        showNotification('error', 'Gagal memuat detail transaksi');
    }
}

function updateSalesChart(data, period) {
    const ctx = document.getElementById('sales-chart');
    
    if (!ctx) return;
    
    // Destroy existing chart
    if (window.salesChart) {
        window.salesChart.destroy();
    }
    
    // Prepare data
    let labels = [];
    let chartData = [];
    
    if (period === 'today') {
        // For today, show transactions by hour
        const hourlyData = {};
        
        if (data.transactions) {
            data.transactions.forEach(t => {
                const hour = new Date(t.transaction_date).getHours();
                hourlyData[hour] = (hourlyData[hour] || 0) + t.total_amount;
            });
        }
        
        for (let i = 0; i < 24; i++) {
            labels.push(`${i}:00`);
            chartData.push(hourlyData[i] || 0);
        }
    } else {
        // For other periods, use 7 days of data
        const dailyData = {};
        
        if (data.transactions) {
            data.transactions.forEach(t => {
                const date = t.transaction_date.split(' ')[0];
                dailyData[date] = (dailyData[date] || 0) + t.total_amount;
            });
        }
        
        // Get last 7 days
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            
            labels.push(dateStr);
            chartData.push(dailyData[dateStr] || 0);
        }
    }
    
    window.salesChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Pendapatan (Rp)',
                data: chartData,
                backgroundColor: 'rgba(67, 97, 238, 0.5)',
                borderColor: 'rgba(67, 97, 238, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return 'Rp ' + value.toLocaleString('id-ID');
                        }
                    }
                }
            },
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
            }
        }
    });
}

async function downloadReportPdf() {
    try {
        const period = document.getElementById('report-period').value;
        let url = `${BASE_API_URL}/api/reports/pdf?period=${period}`;
        
        if (period === 'custom') {
            const startDate = document.getElementById('start-date').value;
            const endDate = document.getElementById('end-date').value;
            url += `&start_date=${startDate}&end_date=${endDate}`;
        }
        
        // Trigger download in new tab
        window.open(url, '_blank');
        
        showNotification('success', 'Laporan PDF sedang dibuka');
    } catch (error) {
        showNotification('error', 'Gagal membuka laporan PDF');
    }
}