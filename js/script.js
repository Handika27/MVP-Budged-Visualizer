// --- STATE & LOCAL STORAGE ---
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let categories = JSON.parse(localStorage.getItem('categories')) || ['Food', 'Transport', 'Fun'];
let expenseChart; // Chart instance

// --- 1. DARK MODE TOGGLE ---
const themeToggle = document.getElementById('theme-toggle');
if (localStorage.getItem('theme') === 'dark') {
    document.body.classList.add('dark-mode');
}
themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    localStorage.setItem('theme', document.body.classList.contains('dark-mode') ? 'dark' : 'light');
    updateChart(); // Redraw chart for theme colors
});

// --- 2. CATEGORY MANAGEMENT ---
const categorySelect = document.getElementById('item-category');

function renderCategories() {
    categorySelect.innerHTML = '<option value="" disabled selected>Select category</option>';
    categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        categorySelect.appendChild(option);
    });
}

document.getElementById('add-category-btn').addEventListener('click', () => {
    const input = document.getElementById('new-category');
    const newCat = input.value.trim();
    if (newCat && !categories.includes(newCat)) {
        categories.push(newCat);
        localStorage.setItem('categories', JSON.stringify(categories));
        renderCategories();
        categorySelect.value = newCat; // Auto-select new category
        input.value = '';
    }
});

// --- 3. RENDER TRANSACTIONS & TOTAL ---
const transactionList = document.getElementById('transaction-list');
const totalBalanceDisplay = document.getElementById('total-balance');
const sortSelect = document.getElementById('sort-transactions');

function getSortedTransactions() {
    const sortType = sortSelect.value;
    let sorted = [...transactions];
    if (sortType === 'amount-high') sorted.sort((a, b) => b.amount - a.amount);
    else if (sortType === 'amount-low') sorted.sort((a, b) => a.amount - b.amount);
    else if (sortType === 'category') sorted.sort((a, b) => a.category.localeCompare(b.category));
    else sorted.sort((a, b) => parseInt(b.id) - parseInt(a.id)); // newest first by timestamp
    return sorted;
}

function renderTransactions() {
    transactionList.innerHTML = '';
    let total = 0;
    
    const sortedTransactions = getSortedTransactions();

    sortedTransactions.forEach(t => {
        total += t.amount;
        const li = document.createElement('li');

        // textContent untuk mencegah XSS
        const itemDetails = document.createElement('div');
        itemDetails.className = 'item-details';

        const h4 = document.createElement('h4');
        h4.textContent = t.name;

        const p = document.createElement('p');
        p.textContent = t.category;

        itemDetails.appendChild(h4);
        itemDetails.appendChild(p);

        const actionDiv = document.createElement('div');
        actionDiv.style.cssText = 'display: flex; align-items: center; gap: 15px;';

        const span = document.createElement('span');
        span.className = 'item-amount';
        span.textContent = `Rp${t.amount.toLocaleString('id-ID')}`;

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn danger';
        deleteBtn.textContent = 'Delete';
        deleteBtn.addEventListener('click', () => deleteTransaction(t.id));

        actionDiv.appendChild(span);
        actionDiv.appendChild(deleteBtn);

        li.appendChild(itemDetails);
        li.appendChild(actionDiv);
        transactionList.appendChild(li);
    });

    totalBalanceDisplay.textContent = `Rp${total.toLocaleString('id-ID')}`;
    updateChart();
}

sortSelect.addEventListener('change', renderTransactions);

// --- 4. FORM HANDLING ---
document.getElementById('transaction-form').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = document.getElementById('item-name').value.trim();
    const amount = parseFloat(document.getElementById('item-amount').value);
    const category = document.getElementById('item-category').value;

    // Validation
    if (!name || isNaN(amount) || amount <= 0 || !category) {
        alert('Please fill out all fields correctly.');
        return;
    }

    const newTransaction = {
        id: Date.now().toString(),
        name,
        amount,
        category
    };

    transactions.push(newTransaction);
    localStorage.setItem('transactions', JSON.stringify(transactions));
    
    // Reset form
    e.target.reset();
    renderTransactions();
});

// --- 5. DELETE TRANSACTION ---
window.deleteTransaction = (id) => {
    transactions = transactions.filter(t => t.id !== id);
    localStorage.setItem('transactions', JSON.stringify(transactions));
    renderTransactions();
};

// --- 6. CHART.JS INTEGRATION ---
function updateChart() {
    const ctx = document.getElementById('expenseChart').getContext('2d');

    // Destroy existing chart to prevent overlap
    if (expenseChart) {
        expenseChart.destroy();
        expenseChart = null;
    }

    // Guard:
    if (transactions.length === 0) {
        return;
    }

    // Aggregate amounts by category
    const categoryTotals = {};
    transactions.forEach(t => {
        categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
    });

    const labels = Object.keys(categoryTotals);
    const data = Object.values(categoryTotals);

    // Theme colors for text
    const isDark = document.body.classList.contains('dark-mode');
    const textColor = isDark ? '#f8fafc' : '#0f172a';

    expenseChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: [
                    '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'
                ],
                borderWidth: 1,
                borderColor: isDark ? '#1e293b' : '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: textColor }
                }
            }
        }
    });
}

// --- INITIALIZE ---
renderCategories();
renderTransactions();