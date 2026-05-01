const balanceEl = document.getElementById('balance');
const incomeEl = document.getElementById('income');
const expenseEl = document.getElementById('expense');
const listEl = document.getElementById('history-list');
const formEl = document.getElementById('transaction-form');
const amountEl = document.getElementById('amount');
const noteEl = document.getElementById('note');
const typeRadios = document.getElementsByName('type');
const categoryContainer = document.getElementById('category-selector');
const dateEl = document.getElementById('current-date');
const chartEmptyState = document.getElementById('chart-empty');
const canvasEl = document.getElementById('expenseChart');

const monthLabelEl = document.getElementById('current-month-label');
const prevMonthBtn = document.getElementById('prev-month');
const nextMonthBtn = document.getElementById('next-month');

const todayExpenseEl = document.getElementById('today-expense');
const weekExpenseEl = document.getElementById('week-expense');
const todayIncomeEl = document.getElementById('today-income');
const weekIncomeEl = document.getElementById('week-income');
const prevDayBtn = document.getElementById('prev-day');
const nextDayBtn = document.getElementById('next-day');
const dayLabel = document.getElementById('day-label');
const prevWeekBtn = document.getElementById('prev-week');
const nextWeekBtn = document.getElementById('next-week');
const weekLabel = document.getElementById('week-label');

const themeToggleBtn = document.getElementById('theme-toggle');

const monthPicker = document.getElementById('month-picker');
const dayPicker = document.getElementById('day-picker');
const weekPicker = document.getElementById('week-picker');

let transactions = JSON.parse(localStorage.getItem('easymoney_transactions_v2')) || [];
let currentMonthTransactions = [];
let selectedCategory = '';

const currentTheme = localStorage.getItem('easymoney_theme');
if (currentTheme === 'dark') {
    document.body.classList.add('dark-theme');
    themeToggleBtn.innerHTML = '<i class="ph ph-sun"></i>';
}

themeToggleBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-theme');
    if (document.body.classList.contains('dark-theme')) {
        localStorage.setItem('easymoney_theme', 'dark');
        themeToggleBtn.innerHTML = '<i class="ph ph-sun"></i>';
    } else {
        localStorage.setItem('easymoney_theme', 'light');
        themeToggleBtn.innerHTML = '<i class="ph ph-moon"></i>';
    }
    updateChart();
});

amountEl.addEventListener('input', function(e) {
    let val = this.value.replace(/,/g, '');
    if(val === '') return;
    val = val.replace(/[^\d.]/g, '');
    
    const parts = val.split('.');
    if(parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
    
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    this.value = parts.join('.');
});

const currentDateObj = new Date();
let displayMonth = currentDateObj.getMonth();
let displayYear = currentDateObj.getFullYear();
const monthNames = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

let viewedDate = new Date();
viewedDate.setHours(0,0,0,0);

let viewedWeekStart = new Date();
viewedWeekStart.setHours(0,0,0,0);
const currentDayOfWeek = viewedWeekStart.getDay();
const diffToMonday = viewedWeekStart.getDate() - currentDayOfWeek + (currentDayOfWeek === 0 ? -6 : 1);
viewedWeekStart.setDate(diffToMonday);

const isToday = (d) => {
    const today = new Date();
    return d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
};

const updateDayLabel = () => {
    if(isToday(viewedDate)) {
        dayLabel.innerText = 'วันนี้';
    } else {
        dayLabel.innerText = viewedDate.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
    }
    dayPicker.value = `${viewedDate.getFullYear()}-${String(viewedDate.getMonth() + 1).padStart(2, '0')}-${String(viewedDate.getDate()).padStart(2, '0')}`;
};

const updateWeekLabel = () => {
    const today = new Date();
    const todayStart = new Date(today);
    todayStart.setHours(0,0,0,0);
    const day = todayStart.getDay();
    const diff = todayStart.getDate() - day + (day === 0 ? -6 : 1);
    todayStart.setDate(diff);

    if(viewedWeekStart.getTime() === todayStart.getTime()) {
        weekLabel.innerText = 'สัปดาห์นี้';
    } else {
        const weekEnd = new Date(viewedWeekStart);
        weekEnd.setDate(viewedWeekStart.getDate() + 6);
        weekLabel.innerText = `${viewedWeekStart.getDate()}-${weekEnd.getDate()} ${monthNames[weekEnd.getMonth()]}`;
    }
    weekPicker.value = `${viewedWeekStart.getFullYear()}-${String(viewedWeekStart.getMonth() + 1).padStart(2, '0')}-${String(viewedWeekStart.getDate()).padStart(2, '0')}`;
};

const categories = {
    expense: [
        { id: 'food', name: 'อาหาร', icon: 'ph-hamburger' },
        { id: 'transport', name: 'เดินทาง', icon: 'ph-car' },
        { id: 'shopping', name: 'ช้อปปิ้ง', icon: 'ph-shopping-bag' },
        { id: 'bills', name: 'บิลต่างๆ', icon: 'ph-receipt' },
        { id: 'entertainment', name: 'บันเทิง', icon: 'ph-film-strip' },
        { id: 'health', name: 'สุขภาพ', icon: 'ph-heartbeat' },
        { id: 'education', name: 'การศึกษา', icon: 'ph-book-open' },
        { id: 'other_expense', name: 'อื่นๆ', icon: 'ph-dots-three-circle' }
    ],
    income: [
        { id: 'salary', name: 'เงินเดือน', icon: 'ph-money' },
        { id: 'business', name: 'ธุรกิจ', icon: 'ph-storefront' },
        { id: 'investment', name: 'ลงทุน', icon: 'ph-chart-line-up' },
        { id: 'other_income', name: 'อื่นๆ', icon: 'ph-plus-circle' }
    ]
};

const formatCurrency = (amount) => new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' }).format(amount);
const formatTime = (dateStr) => {
    return new Date(dateStr).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
};

const formatCompactCurrency = (amount) => {
    const absVal = Math.abs(amount);
    if (absVal >= 100000000) {
        return (amount < 0 ? '-' : '') + '฿' + Math.floor(absVal / 1000000) + 'M++';
    }
    return formatCurrency(amount);
};

const setupToggleValue = (el, amount) => {
    const full = formatCurrency(amount);
    const compact = formatCompactCurrency(amount);
    el.setAttribute('data-full', full);
    el.setAttribute('data-compact', compact);
    el.setAttribute('data-is-compact', 'true');
    el.innerText = compact;
    
    if (full !== compact) {
        el.style.cursor = 'pointer';
        el.title = 'คลิกเพื่อดูยอดเต็ม';
    } else {
        el.style.cursor = 'default';
        el.title = '';
    }
};

[balanceEl, incomeEl, expenseEl, todayExpenseEl, weekExpenseEl, todayIncomeEl, weekIncomeEl].forEach(el => {
    if (!el) return;
    el.addEventListener('click', function() {
        if (this.getAttribute('data-full') !== this.getAttribute('data-compact')) {
            const isCompact = this.getAttribute('data-is-compact') === 'true';
            this.innerText = isCompact ? this.getAttribute('data-full') : this.getAttribute('data-compact');
            this.setAttribute('data-is-compact', isCompact ? 'false' : 'true');
        }
    });
});

const updateDateHeader = () => {
    dateEl.innerText = new Date().toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    monthLabelEl.innerText = `${monthNames[displayMonth]} ${displayYear + 543}`;
    
    monthPicker.value = `${displayYear}-${String(displayMonth + 1).padStart(2, '0')}`;
};

prevMonthBtn.addEventListener('click', () => {
    displayMonth--;
    if (displayMonth < 0) { displayMonth = 11; displayYear--; }
    updateDateHeader();
    updateUI();
});

nextMonthBtn.addEventListener('click', () => {
    displayMonth++;
    if (displayMonth > 11) { displayMonth = 0; displayYear++; }
    updateDateHeader();
    updateUI();
});

monthPicker.addEventListener('change', (e) => {
    if(!e.target.value) return;
    const [year, month] = e.target.value.split('-');
    displayYear = parseInt(year);
    displayMonth = parseInt(month) - 1;
    updateDateHeader();
    updateUI();
});

prevDayBtn.addEventListener('click', () => {
    viewedDate.setDate(viewedDate.getDate() - 1);
    updateDayLabel();
    updateUI();
});
nextDayBtn.addEventListener('click', () => {
    viewedDate.setDate(viewedDate.getDate() + 1);
    updateDayLabel();
    updateUI();
});

dayPicker.addEventListener('change', (e) => {
    if(!e.target.value) return;
    viewedDate = new Date(e.target.value);
    viewedDate.setHours(0,0,0,0);
    updateDayLabel();
    updateUI();
});

prevWeekBtn.addEventListener('click', () => {
    viewedWeekStart.setDate(viewedWeekStart.getDate() - 7);
    updateWeekLabel();
    updateUI();
});
nextWeekBtn.addEventListener('click', () => {
    viewedWeekStart.setDate(viewedWeekStart.getDate() + 7);
    updateWeekLabel();
    updateUI();
});

weekPicker.addEventListener('change', (e) => {
    if(!e.target.value) return;
    const picked = new Date(e.target.value);
    picked.setHours(0,0,0,0);
    
    const day = picked.getDay();
    const diff = picked.getDate() - day + (day === 0 ? -6 : 1);
    picked.setDate(diff);
    
    viewedWeekStart = picked;
    updateWeekLabel();
    updateUI();
});

const renderCategories = (type) => {
    categoryContainer.innerHTML = '';
    const cats = categories[type];
    
    cats.forEach((cat, index) => {
        const div = document.createElement('div');
        div.className = `category-btn ${index === 0 ? 'selected' : ''}`;
        div.dataset.id = cat.id;
        div.dataset.name = cat.name;
        div.dataset.icon = cat.icon;
        
        if (index === 0) selectedCategory = cat;

        div.innerHTML = `
            <i class="ph ${cat.icon}"></i>
            <span>${cat.name}</span>
        `;
        
        div.addEventListener('click', () => {
            document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('selected'));
            div.classList.add('selected');
            selectedCategory = cat;
        });
        
        categoryContainer.appendChild(div);
    });
};

typeRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
        renderCategories(e.target.value);
    });
});

const updateUI = () => {
    currentMonthTransactions = transactions.filter(t => {
        const d = new Date(t.date);
        return d.getMonth() === displayMonth && d.getFullYear() === displayYear;
    });

    const income = currentMonthTransactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const expense = currentMonthTransactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
    const balance = income - expense;

    setupToggleValue(balanceEl, balance);
    setupToggleValue(incomeEl, income);
    setupToggleValue(expenseEl, expense);

    let todayExp = 0, todayInc = 0;
    let weekExp = 0, weekInc = 0;

    const viewedWeekEnd = new Date(viewedWeekStart);
    viewedWeekEnd.setDate(viewedWeekStart.getDate() + 6);
    viewedWeekEnd.setHours(23, 59, 59, 999);

    transactions.forEach(t => {
        const d = new Date(t.date);
        
        if (d.getDate() === viewedDate.getDate() && 
            d.getMonth() === viewedDate.getMonth() && 
            d.getFullYear() === viewedDate.getFullYear()) {
            if (t.type === 'expense') todayExp += t.amount;
            else todayInc += t.amount;
        }
        
        if (d >= viewedWeekStart && d <= viewedWeekEnd) {
            if (t.type === 'expense') weekExp += t.amount;
            else weekInc += t.amount;
        }
    });

    setupToggleValue(todayExpenseEl, todayExp);
    setupToggleValue(weekExpenseEl, weekExp);
    setupToggleValue(todayIncomeEl, todayInc);
    setupToggleValue(weekIncomeEl, weekInc);

    renderList();
    updateChart();
    localStorage.setItem('easymoney_transactions_v2', JSON.stringify(transactions));
};

const renderList = () => {
    listEl.innerHTML = '';
    if (currentMonthTransactions.length === 0) {
        listEl.innerHTML = `
            <div class="empty-state">
                <i class="ph ph-receipt-x" style="font-size: 3rem; opacity: 0.5;"></i>
                <p style="margin-top: 1rem;">ยังไม่มีรายการในเดือนนี้</p>
            </div>
        `;
        return;
    }

    const sorted = [...currentMonthTransactions].sort((a, b) => new Date(b.date) - new Date(a.date));
    const grouped = {};

    sorted.forEach(t => {
        const dStr = new Date(t.date).toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' });
        if (!grouped[dStr]) {
            grouped[dStr] = { items: [], totalExpense: 0 };
        }
        grouped[dStr].items.push(t);
        if (t.type === 'expense') {
            grouped[dStr].totalExpense += t.amount;
        }
    });

    const realTodayStr = new Date().toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' });

    for (let [dateStr, data] of Object.entries(grouped)) {
        
        const headerTitle = dateStr === realTodayStr ? `วันนี้ (${dateStr})` : dateStr;
        
        const header = document.createElement('div');
        header.className = 'day-header';
        header.innerHTML = `
            <span class="day-header-title">${headerTitle}</span>
            ${data.totalExpense > 0 ? `<span class="day-header-total">ยอดจ่าย: ${formatCurrency(data.totalExpense)}</span>` : '<span></span>'}
        `;
        listEl.appendChild(header);

        data.items.forEach(t => {
            const isIncome = t.type === 'income';
            const sign = isIncome ? '+' : '-';
            const amountClass = isIncome ? 'income-text' : 'expense-text';
            const title = t.note ? `${t.categoryName} - ${t.note}` : t.categoryName;
            
            const absAmount = Math.abs(t.amount);
            let compactAmountStr, fullAmountStr;
            if (absAmount >= 100000000) {
                compactAmountStr = `${sign}฿${Math.floor(absAmount / 1000000)}M++`;
                fullAmountStr = `${sign}${formatCurrency(absAmount)}`;
            } else {
                compactAmountStr = `${sign}${formatCurrency(absAmount)}`;
                fullAmountStr = compactAmountStr;
            }

            const amountHtml = compactAmountStr !== fullAmountStr 
                ? `<div class="item-amount ${amountClass}" style="cursor:pointer;" onclick="this.innerText = this.innerText === '${compactAmountStr}' ? '${fullAmountStr}' : '${compactAmountStr}'" title="คลิกดูยอดเต็ม">${compactAmountStr}</div>`
                : `<div class="item-amount ${amountClass}">${compactAmountStr}</div>`;

            const item = document.createElement('div');
            item.className = 'history-item';
            item.innerHTML = `
                <div class="item-icon">
                    <i class="ph ${t.categoryIcon}"></i>
                </div>
                <div class="item-details">
                    <div class="item-title">${title}</div>
                    <div class="item-date">${formatTime(t.date)} น.</div>
                </div>
                <div class="item-actions">
                    ${amountHtml}
                    <button class="btn-delete" onclick="deleteTransaction('${t.id}')" title="ลบรายการนี้">
                        <i class="ph ph-trash"></i>
                    </button>
                </div>
            `;
            listEl.appendChild(item);
        });
    }
};

formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const cleanAmount = parseFloat(amountEl.value.replace(/,/g, ''));
    if (isNaN(cleanAmount) || cleanAmount <= 0) return;

    const type = document.querySelector('input[name="type"]:checked').value;
    
    const newTransaction = {
        id: window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : Date.now().toString(),
        type,
        amount: cleanAmount,
        categoryId: selectedCategory.id,
        categoryName: selectedCategory.name,
        categoryIcon: selectedCategory.icon,
        note: noteEl.value.trim(),
        date: new Date().toISOString()
    };

    transactions.push(newTransaction);
    amountEl.value = '';
    noteEl.value = '';
    
    renderCategories(type);
    
    const realDate = new Date();
    if (displayMonth !== realDate.getMonth() || displayYear !== realDate.getFullYear()) {
        displayMonth = realDate.getMonth();
        displayYear = realDate.getFullYear();
        updateDateHeader();
    }
    
    updateUI();
    
    const btn = formEl.querySelector('.btn-primary');
    const oldText = btn.innerHTML;
    btn.innerHTML = 'บันทึกสำเร็จ!';
    setTimeout(() => {
        btn.innerHTML = oldText;
    }, 1500);
});

window.deleteTransaction = (id) => {
    if(confirm('ต้องการลบรายการนี้ใช่หรือไม่?')) {
        transactions = transactions.filter(t => t.id !== id);
        updateUI();
    }
};

document.getElementById('clear-all').addEventListener('click', () => {
    if(currentMonthTransactions.length === 0) return;
    if(confirm('คุณแน่ใจหรือไม่ว่าต้องการลบข้อมูลทั้งหมดของ "เดือนนี้"? (ไม่สามารถกู้คืนได้)')) {
        transactions = transactions.filter(t => {
            const d = new Date(t.date);
            return !(d.getMonth() === displayMonth && d.getFullYear() === displayYear);
        });
        updateUI();
    }
});

document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        btn.classList.add('active');
        document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
        
        if (btn.dataset.tab === 'chart') {
            updateChart();
        }
    });
});

let chartInstance = null;
const updateChart = () => {
    if (!canvasEl) return;

    const expenses = currentMonthTransactions.filter(t => t.type === 'expense');
    
    if (expenses.length === 0) {
        canvasEl.style.display = 'none';
        chartEmptyState.style.display = 'flex';
        if(chartInstance) { chartInstance.destroy(); chartInstance = null; }
        return;
    } else {
        canvasEl.style.display = 'block';
        chartEmptyState.style.display = 'none';
    }

    const dataMap = {};
    expenses.forEach(t => {
        dataMap[t.categoryName] = (dataMap[t.categoryName] || 0) + t.amount;
    });

    const labels = Object.keys(dataMap);
    const data = Object.values(dataMap);
    
    const isDark = document.body.classList.contains('dark-theme');
    const textColor = isDark ? '#9ca3af' : '#6b7280';
    const tooltipBg = isDark ? '#2a2d34' : '#ffffff';
    const tooltipTitle = isDark ? '#ffffff' : '#111827';
    const tooltipBorder = isDark ? '#4b5563' : '#e5e7eb';

    const config = {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{
                data,
                backgroundColor: [
                    '#2563eb', '#10b981', '#f59e0b', '#ef4444', 
                    '#8b5cf6', '#0ea5e9', '#64748b', '#a8a29e'
                ],
                borderWidth: 0,
                hoverOffset: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '75%',
            plugins: {
                legend: { 
                    position: 'right', 
                    labels: { 
                        color: textColor, 
                        font: { family: 'Prompt', size: 12 },
                        padding: 20
                    } 
                },
                tooltip: {
                    backgroundColor: tooltipBg,
                    titleColor: tooltipTitle,
                    bodyColor: textColor,
                    borderColor: tooltipBorder,
                    borderWidth: 1,
                    titleFont: { family: 'Prompt', size: 14 },
                    bodyFont: { family: 'Prompt', size: 14 },
                    padding: 12,
                    cornerRadius: 12,
                    callbacks: {
                        label: function(context) {
                            let label = context.label || '';
                            if (label) label += ': ';
                            if (context.parsed !== null) {
                                label += new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' }).format(context.parsed);
                            }
                            return label;
                        }
                    }
                }
            }
        }
    };

    if (chartInstance) {
        chartInstance.destroy();
    }
    chartInstance = new Chart(canvasEl, config);
};

updateDateHeader();
updateDayLabel();
updateWeekLabel();
renderCategories('expense');
updateUI();
