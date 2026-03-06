// Data Schema
// Expense: { id: string, amount: number, category: string, date: string }

// State Management
let expenses = JSON.parse(localStorage.getItem('expenses')) || [];

// DOM Elements
const form = document.getElementById('expense-form');
const amountInput = document.getElementById('amount');
const categoryInput = document.getElementById('category');
const dateInput = document.getElementById('date');
const expenseList = document.getElementById('expense-list');
const emptyState = document.getElementById('empty-state');
const totalAmountEl = document.getElementById('total-amount');
const transactionCountEl = document.getElementById('transaction-count');
const chartCanvas = document.getElementById('expense-chart');

// Chart Instance
let expenseChart = null;

// Category Metadata mapping for UI
const categoryMeta = {
  'Food': { icon: '🍔', color: '#F59E0B' },
  'Transport': { icon: '🚗', color: '#3B82F6' },
  'Bills': { icon: '📄', color: '#EF4444' },
  'Shopping': { icon: '🛍️', color: '#8B5CF6' },
  'Other': { icon: '✨', color: '#10B981' }
};

// Initialize Date Input with today's date
dateInput.valueAsDate = new Date();

// Helper functions
const generateID = () => '_' + Math.random().toString(36).substr(2, 9);
const saveToLocalStorage = () => localStorage.setItem('expenses', JSON.stringify(expenses));
const formatMoney = (amount) => `$${amount.toFixed(2)}`;

// Formatting Date strings
const formatDateStr = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', options);
}

// ----------------------------------------------------
// UI Updating
// ----------------------------------------------------

function updateUI() {
    renderList();
    updateDashboard();
    updateChart();
}

function renderList() {
    expenseList.innerHTML = '';
    
    if (expenses.length === 0) {
        emptyState.classList.add('active');
        return;
    }
    
    emptyState.classList.remove('active');
    
    // Sort expenses by date (newest first)
    const sortedExpenses = [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    sortedExpenses.forEach(expense => {
        const li = document.createElement('li');
        li.classList.add('expense-item');
        
        const meta = categoryMeta[expense.category] || categoryMeta['Other'];
        
        li.innerHTML = `
            <div class="item-main">
                <div class="item-icon ${expense.category.toLowerCase()}">${meta.icon}</div>
                <div class="item-details">
                    <h4>${expense.category}</h4>
                    <p>${formatDateStr(expense.date)}</p>
                </div>
            </div>
            <div class="item-actions">
                <span class="item-amount">${formatMoney(expense.amount)}</span>
                <button class="delete-btn" onclick="deleteExpense('${expense.id}')" title="Delete Expense">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                </button>
            </div>
        `;
        
        expenseList.appendChild(li);
    });
}

function updateDashboard() {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    // Filter expenses for current month
    const thisMonthExpenses = expenses.filter(exp => {
        const expDate = new Date(exp.date);
        return expDate.getMonth() === currentMonth && expDate.getFullYear() === currentYear;
    });

    const total = thisMonthExpenses.reduce((acc, current) => acc + current.amount, 0);
    
    totalAmountEl.innerText = formatMoney(total);
    transactionCountEl.innerText = thisMonthExpenses.length;
}

function updateChart() {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    // Aggregate category totals for current month
    const categoryTotals = {};
    Object.keys(categoryMeta).forEach(cat => categoryTotals[cat] = 0);
    
    expenses.forEach(exp => {
        const expDate = new Date(exp.date);
        if (expDate.getMonth() === currentMonth && expDate.getFullYear() === currentYear) {
             categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + exp.amount;
        }
    });

    const labels = Object.keys(categoryTotals);
    const data = Object.values(categoryTotals);
    const backgroundColors = labels.map(cat => categoryMeta[cat].color);

    if (expenseChart) {
        expenseChart.data.datasets[0].data = data;
        expenseChart.update();
    } else {
        const ctx = chartCanvas.getContext('2d');
        expenseChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Amount ($)',
                    data: data,
                    backgroundColor: backgroundColors,
                    borderRadius: 6,
                    borderWidth: 0,
                    barPercentage: 0.6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#111827',
                        padding: 12,
                        callbacks: {
                            label: function(context) {
                                return ` $${context.raw.toFixed(2)}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)',
                            drawBorder: false
                        },
                        ticks: {
                            font: { family: "'Outfit', sans-serif" },
                            callback: function(value) { return '$' + value; }
                        }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { font: { family: "'Outfit', sans-serif" } }
                    }
                }
            }
        });
    }
}

// ----------------------------------------------------
// Event Listeners
// ----------------------------------------------------

form.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const amountStr = amountInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;
    
    if (amountStr.trim() === '' || category === '' || date === '') {
        alert('Please fill in all fields');
        return;
    }
    
    const amount = parseFloat(amountStr);
    
    const newExpense = {
        id: generateID(),
        amount,
        category,
        date
    };
    
    expenses.push(newExpense);
    saveToLocalStorage();
    
    // Reset form mostly
    amountInput.value = '';
    categoryInput.value = '';
    // keep date to last used date for convenience
    
    updateUI();
});

// Expose to window for inline onclick handler
window.deleteExpense = (id) => {
    expenses = expenses.filter(expense => expense.id !== id);
    saveToLocalStorage();
    updateUI();
};

// Start
updateUI();
