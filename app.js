
// Inline SVG icons keep the interface crisp and consistent across Android, iOS and desktop.
function iconSvg(name, extraClass = '') {
    const shapes = {
        sparkles: '<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z"/><path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z"/>',
        trophy: '<path d="M8 21h8m-4-4v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v2a4 4 0 0 0 4 4m9-6h3v2a4 4 0 0 1-4 4"/>',
        star: '<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/>',
        flame: '<path d="M12 22c4 0 7-3 7-7 0-3-2-5-4-7 0 3-2 4-2 4 0-4-2-7-4-9 0 5-4 8-4 13 0 3 3 6 7 6Z"/>',
        target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
        sprout: '<path d="M12 21v-9m0 4c-5 0-8-3-8-8 5 0 8 3 8 8Zm0-4c0-5 3-8 8-8 0 5-3 8-8 8Z"/>',
        diamond: '<path d="m6 3 12 0 4 6-10 12L2 9l4-6Z"/><path d="m2 9 20 0M6 3l6 18 6-18"/>',
        lightbulb: '<path d="M9 18h6m-5 4h4m-6-8a7 7 0 1 1 8 0c-1 1-1 2-1 4h-6c0-2 0-3-1-4Z"/>',
        zap: '<path d="m13 2-3 8h7l-6 12 1-9H5l8-11Z"/>',
        camera: '<path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3.5"/>',
        check: '<path d="m5 12 4 4L19 6"/>',
        alert: '<path d="M10.3 3.9 2.7 17a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/>'
    };
    return `<svg class="ui-icon ${extraClass}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${shapes[name] || shapes.sparkles}</svg>`;
}

// ---------- app.js ----------


// ---------- Safe Data Loader ----------
function safeParse(key, fallback) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : fallback;
    } catch (e) {
        console.error("Corrupted data for", key, e);
        return fallback;
    }
}

// ---------- Data Structures ----------
let accounts = safeParse('mb_accounts', [
    { id: 'acc1', name: 'GCash', balance: 0 },
    { id: 'acc2', name: 'Maribank', balance: 0 },
    { id: 'acc3', name: 'Cash', balance: 0 }
]);
let transactions = safeParse('mb_transactions', []);
let budgets = safeParse('mb_budgets', {});
let savings = safeParse('mb_savings', []);
let savingsChallenge = safeParse('mb_savings_challenge', null);
let loans = safeParse('mb_loans', []);
let bills = safeParse('mb_bills', []);
let netWorthHistory = safeParse('mb_networth_history', []);
let appPin = localStorage.getItem('mb_pin') || null;
let recurringTx = safeParse('mb_recurring', []);
let customCategories = safeParse('mb_custom_categories', []);
let quickTemplates = safeParse('mb_templates', []);
let calendarEvents = safeParse('mb_calendar_events', []);
let subscriptions = safeParse('mb_subscriptions', []);
let emergencyFund = safeParse('mb_emergency_fund', { months: 3, monthlyExpense: 0, current: 0 });
let budgetRollover = localStorage.getItem('mb_budget_rollover') === 'true';
let budgetView = 'month';
let budgetAlertLog = safeParse('mb_budget_alert_log', {});
function saveTemplates() { localStorage.setItem('mb_templates', JSON.stringify(quickTemplates)); }
function saveCalendarEvents() { localStorage.setItem('mb_calendar_events', JSON.stringify(calendarEvents)); }
function saveSubscriptions() { localStorage.setItem('mb_subscriptions', JSON.stringify(subscriptions)); }
function saveEmergencyFund() { localStorage.setItem('mb_emergency_fund', JSON.stringify(emergencyFund)); }
function saveBudgetRollover() { localStorage.setItem('mb_budget_rollover', String(budgetRollover)); }
function saveBudgetAlertLog() { localStorage.setItem('mb_budget_alert_log', JSON.stringify(budgetAlertLog)); }

const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Health', 'Salary', 'Other Income', 'Other'];
function getAllCategories() {
    return [...DEFAULT_CATEGORIES, ...customCategories];
}
function saveCustomCategories() { localStorage.setItem('mb_custom_categories', JSON.stringify(customCategories)); }

// Helper to handle AI-generated new categories
function addAutoCategory(newCat) {
    if (!newCat || newCat === 'Other') return;
    const allCats = getAllCategories();
    // Check case-insensitively
    if (!allCats.some(c => c.toLowerCase() === newCat.toLowerCase())) {
        customCategories.push(newCat);
        saveCustomCategories();
        renderCustomCategories();
        
        // Update the dropdown in the transaction modal if it's open
        const catSelect = document.getElementById('modal-category');
        if (catSelect) {
            const opt = document.createElement('option');
            opt.value = newCat;
            opt.textContent = newCat;
            catSelect.appendChild(opt);
        }
        showToast(`${iconSvg('sparkles')} AI created new category: ${newCat}`, 'success');
    }
}
let advFilters = { start: '', end: '', category: 'all', account: 'all' };

function saveRecurring() { localStorage.setItem('mb_recurring', JSON.stringify(recurringTx)); }

let currentFilter = 'all';
let searchQuery = '';
let isDarkMode = localStorage.getItem('mb_theme') === 'dark';
let transparency = parseFloat(localStorage.getItem('mb_transparency')) || 0.65;
let currentPalette = 'forest';
let fontSize = localStorage.getItem('mb_font_size') || 'medium';
let density = localStorage.getItem('mb_density') || 'comfortable';
let notificationsEnabled = localStorage.getItem('mb_notifications') === 'true';
let lastKnownDate = new Date().toDateString();

let activeTab = 'home';
let currentFormType = null;

let incomeExpenseChartInstance = null;
let categoryPieChartInstance = null;
let netWorthChartInstance = null;
let accountsDoughnutChartInstance = null;
let budgetChartInstance = null;
let dailyIncomeExpenseChartInstance = null;

// ---------- Save Functions ----------
function saveAccounts() { localStorage.setItem('mb_accounts', JSON.stringify(accounts)); }
function saveTransactions() { localStorage.setItem('mb_transactions', JSON.stringify(transactions)); }
function saveBudgets() { localStorage.setItem('mb_budgets', JSON.stringify(budgets)); }
function saveSavings() { localStorage.setItem('mb_savings', JSON.stringify(savings)); }
function saveSavingsChallenge() { localStorage.setItem('mb_savings_challenge', JSON.stringify(savingsChallenge)); }
function saveLoans() { localStorage.setItem('mb_loans', JSON.stringify(loans)); }
function saveBills() { localStorage.setItem('mb_bills', JSON.stringify(bills)); }
function saveNetWorthHistory() { localStorage.setItem('mb_networth_history', JSON.stringify(netWorthHistory)); }
function saveTheme() { localStorage.setItem('mb_theme', isDarkMode ? 'dark' : 'light'); }
function saveTransparency() { localStorage.setItem('mb_transparency', transparency); }
function savePalette() { localStorage.setItem('mb_palette', currentPalette); }
function saveFontSize() { localStorage.setItem('mb_font_size', fontSize); }
function saveDensity() { localStorage.setItem('mb_density', density); }
function saveNotifications() { localStorage.setItem('mb_notifications', notificationsEnabled); }

// ---------- Utilities ----------
function formatCurrency(val) {
    return '₱' + Math.abs(val).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function getAmountClass(value) {
    if (value > 0) return 'positive';
    if (value < 0) return 'negative';
    return '';
}

function formatCurrencyWithColor(val) {
    const cls = getAmountClass(val);
    const formatted = formatCurrency(val);
    const sign = val > 0 ? '+' : (val < 0 ? '-' : '');
    return `<span class="${cls}">${sign}${formatted}</span>`;
}

// ---------- Account Logos ----------
function getAccountLogo(name, size = 36) {
    const n = (name || '').toLowerCase();
    
    if (n.includes('gcash')) {
        return `<svg class="account-logo" style="width:${size}px; height:${size}px;" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="12" fill="#007DFE"/><path d="M12 6a6 6 0 1 0 0 12 6 6 0 0 0 5.2-3H12v-2h6.9A6.1 6.1 0 0 0 12 6z" fill="white"/></svg>`;
    }
    
    if (n.includes('maribank')) {
        return `<svg class="account-logo" style="width:${size}px; height:${size}px;" viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="12" fill="#0056C6"/><path d="M7 15V9l5 3 5-3v6" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }
    
    if (n.includes('cash')) {
        return `<svg class="account-logo" style="width:${size}px; height:${size}px;" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="12" fill="#34C759"/><path d="M12 6v12M15 9H10.5a2.5 2.5 0 0 0 0 5h3a2.5 2.5 0 0 1 0 5H9" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>`;
    }
    
    return `<svg class="account-logo" style="width:${size}px; height:${size}px;" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="12" fill="#8E8E93"/><path d="M4 8h16v10H4z" stroke="white" stroke-width="2" stroke-linejoin="round"/><path d="M4 12h16" stroke="white" stroke-width="2"/></svg>`;
}

function getChartColors() {
    const isDark = document.body.classList.contains('dark-theme');
    return {
        income:  isDark ? '#30D158' : '#34C759',
        expense: isDark ? '#FF453A' : '#FF3B30',
        accent:  isDark ? '#0A84FF' : '#007AFF',
        purple:  isDark ? '#BF5AF2' : '#AF52DE',
        orange:  isDark ? '#FF9F0A' : '#FF9500',
        teal:    isDark ? '#40C8E0' : '#30B0C7',
        pink:    isDark ? '#FF375F' : '#FF2D55',
        gray:    isDark ? '#98989D' : '#8E8E93',
        label:        isDark ? 'rgba(235, 235, 245, 0.6)' : 'rgba(60, 60, 67, 0.6)',
        labelPrimary: isDark ? '#FFFFFF' : '#000000',
        grid:         isDark ? 'rgba(84, 84, 88, 0.5)' : 'rgba(60, 60, 67, 0.29)',
        cellBg:       isDark ? '#1C1C1E' : '#FFFFFF'
    };
}

function withAlpha(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getMonthKey() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getMonthKeyFromDate(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function getSavingsTotalForAccount(accountId) {
    return savings
        .filter(s => s.accountId === accountId)
        .reduce((sum, s) => sum + (s.current || 0), 0);
}

function getDayKeyFromDate(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function safeFormatDate(dateString) {
    const d = new Date(dateString);
    return isNaN(d.getTime()) ? '' : d.toLocaleDateString();
}

function getMonthKeyFromTransaction(t) {
    if (!t || !t.date) return null;
    const d = new Date(t.date);
    return isNaN(d.getTime()) ? null : getMonthKeyFromDate(d);
}

// ---------- Toast Notifications ----------
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) {
        const div = document.createElement('div');
        div.id = 'toast-container';
        div.className = 'toast-container';
        document.body.appendChild(div);
    }
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.getElementById('toast-container').appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
}

function applyTheme() {
    if (isDarkMode) {
        document.body.classList.add('dark-theme');
        document.getElementById('theme-toggle').innerHTML = `
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
            </svg>`;
    } else {
        document.body.classList.remove('dark-theme');
        document.getElementById('theme-toggle').innerHTML = `
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
            </svg>`;
    }

    document.body.setAttribute('data-palette', 'forest');
    document.querySelectorAll('.palette-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.palette === currentPalette);
    });

    document.body.setAttribute('data-font-size', fontSize);
    document.body.setAttribute('data-density', density);

    const fontSelect = document.getElementById('font-size-select');
    if (fontSelect) fontSelect.value = fontSize;
    const densitySelect = document.getElementById('density-select');
    if (densitySelect) densitySelect.value = density;
    const notifBtn = document.getElementById('enable-notifications-btn');
    if (notifBtn) notifBtn.textContent = notificationsEnabled ? 'Disable Notifications' : 'Enable Notifications';
    
    const notifStatus = document.getElementById('notification-status');
    if (notifStatus) notifStatus.textContent = notificationsEnabled ? 'Notifications enabled' : 'Notifications disabled';
}

function setPalette(palette) { currentPalette = palette; savePalette(); applyTheme(); }
function setFontSize(size) { if (!['small', 'medium', 'large'].includes(size)) return; fontSize = size; saveFontSize(); applyTheme(); }
function setDensity(densityVal) { if (!['comfortable', 'compact'].includes(densityVal)) return; density = densityVal; saveDensity(); applyTheme(); }

// ---------- Navigation ----------
const tabTitles = {
    home: 'SentiMo', transactions: 'Transactions', charts: 'Charts', more: 'More',
    accounts: 'Accounts', savings: 'Savings', loans: 'Loans', bills: 'Bills', budget: 'Smart Budget', calendar: 'Money Calendar', emergency: 'Emergency Fund', subscriptions: 'Subscriptions', settings: 'Settings'
};
const subPages = ['accounts', 'savings', 'loans', 'bills', 'budget', 'calendar', 'emergency', 'subscriptions', 'settings'];
const addPages = ['accounts', 'savings', 'loans', 'bills', 'budget', 'calendar', 'subscriptions'];

function switchTab(tabId, activeNav = tabId) {
    activeTab = tabId;
    
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    const targetTab = document.getElementById('tab-' + tabId);
    if (targetTab) targetTab.classList.add('active');

    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    const activeNavItem = document.querySelector(`.nav-item[data-tab="${activeNav}"]`);
    if (activeNavItem) activeNavItem.classList.add('active');

    document.getElementById('page-title').textContent = tabTitles[tabId] || 'SentiMo';
    document.getElementById('back-btn').style.display = subPages.includes(tabId) ? 'flex' : 'none';
    document.getElementById('header-add-btn').style.display = addPages.includes(tabId) ? 'flex' : 'none';

    if (tabId === 'charts') setTimeout(() => renderCharts(), 100);
    if (tabId === 'budget') setTimeout(() => { renderBudgetChart(); renderSmartBudgetSuggestions(); }, 100);
    if (tabId === 'calendar') renderCalendar();
    if (tabId === 'emergency') renderEmergencyFund();
    if (tabId === 'subscriptions') renderSubscriptions();
}

// ---------- Generic Form Modal Logic ----------
function openFormModal(type) {
    currentFormType = type;
    const titleEl = document.getElementById('form-modal-title');
    const fieldsEl = document.getElementById('form-fields');
    const form = document.getElementById('generic-form');
    form.reset();

    if (type === 'account') {
        titleEl.textContent = 'Add Account';
        fieldsEl.innerHTML = `<input type="text" id="gf-name" placeholder="Account Name (e.g. GCash, BPI)" required><input type="hidden" id="gf-edit-id">`;
    } 
    else if (type === 'savings') {
        titleEl.textContent = 'Add Savings Goal';
        let accountOptions = accounts.map(a => `<option value="${a.id}">${a.name}</option>`).join('');
        fieldsEl.innerHTML = `
            <input type="text" id="gf-name" placeholder="Goal name" required>
            <input type="number" id="gf-target" placeholder="Target amount" step="0.01" required>
            <input type="number" id="gf-current" placeholder="Already saved" step="0.01" value="0">
            <label class="form-field-label" for="gf-target-date">Target date (optional)</label>
            <input type="date" id="gf-target-date">
            <select id="gf-account">${accountOptions}</select>
        `;
    } 
    else if (type === 'loan') {
        titleEl.textContent = 'Add Loan';
        let accountOptions = accounts.map(a => `<option value="${a.id}">${a.name}</option>`).join('');
        fieldsEl.innerHTML = `
            <input type="text" id="gf-name" placeholder="Loan description" required>
            <input type="number" id="gf-amount" placeholder="Amount" step="0.01" required>
            <select id="gf-type">
                <option value="borrowed">I Owe (Borrowed)</option>
                <option value="lent">Owed to Me (Lent)</option>
            </select>
            <select id="gf-account" required>${accountOptions}</select>
        `;
    } 
    else if (type === 'bill') {
        titleEl.textContent = 'Add Bill';
        fieldsEl.innerHTML = `
            <input type="text" id="gf-name" placeholder="Bill description" required>
            <input type="number" id="gf-amount" placeholder="Amount" step="0.01" required>
            <input type="date" id="gf-due-date" required>
        `;
    } 
    else if (type === 'budget') {
        titleEl.textContent = 'Set Budget';
        const catOptions = getAllCategories().map(c => `<option value="${c}">${c}</option>`).join('');
        fieldsEl.innerHTML = `
            <select id="gf-category">
                ${catOptions}
            </select>
            <input type="number" id="gf-amount" placeholder="Budget limit" step="0.01" required>
        `;
    }

    document.getElementById('form-modal').classList.add('open');
}

function closeFormModal() {
    document.getElementById('form-modal').classList.remove('open');
    currentFormType = null;
}

// ---------- Operations ----------
function addAccount(name) { accounts.push({ id: 'acc' + Date.now(), name, balance: 0 }); saveAccounts(); renderAll(); showToast('Account added', 'success'); }
function deleteAccount(id) { if (accounts.length <= 1) return alert('Cannot delete the last account'); accounts = accounts.filter(acc => acc.id !== id); saveAccounts(); renderAll(); }
function addSavingsGoal(name, target, current, accountId, targetDate = '') { const today=getDayKeyFromDate(new Date()); savings.push({ id:'sav'+Date.now(), name, target, current, accountId, targetDate, createdAt:new Date().toISOString(), initialAmount:current||0, savingDates:current>0?[today]:[] }); saveSavings(); renderAll(); showToast('Savings goal added','success'); }
function updateSavings(id,newCurrent){const goal=savings.find(s=>s.id===id);if(goal){const next=Math.max(0,Number(newCurrent)||0);if(next>(Number(goal.current)||0)){goal.savingDates=[...new Set([...(goal.savingDates||[]),getDayKeyFromDate(new Date())])];}goal.current=next;saveSavings();renderAll();}}
function deleteSavingsGoal(id) { savings = savings.filter(s => s.id !== id); saveSavings(); renderAll(); }
function addLoan(name, amount, type, accountId) { loans.push({ id: 'loan' + Date.now(), name, amount, type, accountId, paid: 0, history: [{ id: 'h' + Date.now(), type: 'start', amount, date: getDayKeyFromDate(new Date()) }] }); saveLoans(); renderAll(); showToast('Loan added', 'success'); }
function deleteLoan(id) { loans = loans.filter(l => l.id !== id); saveLoans(); renderAll(); }
const openLoanHistory = new Set();
const roundMoney = n => Math.round(n * 100) / 100;

// Balance effect of a payment: paying what I owe takes money out, being paid puts money in.
function applyLoanPayment(loan, change) {
    const account = accounts.find(a => a.id === loan.accountId);
    if (!account) { showToast('Select a wallet for this loan first.', 'warning'); return false; }
    account.balance = roundMoney(account.balance + (loan.type === 'borrowed' ? -change : change));
    loan.paid = roundMoney((loan.paid || 0) + change);
    saveAccounts();
    return true;
}

function recordLoanEntry(id, type) {
    const loan = loans.find(l => l.id === id);
    if (!loan) return;
    const amount = roundMoney(parseFloat(document.getElementById(`loan-amt-${id}`).value));
    const date = document.getElementById(`loan-date-${id}`).value || getDayKeyFromDate(new Date());
    if (!(amount > 0)) return showToast('Enter an amount first.', 'warning');
    if (type === 'payment') {
        const remaining = roundMoney(loan.amount - (loan.paid || 0));
        if (amount > remaining) return showToast(`Only ${formatCurrency(Math.max(0, remaining))} is remaining.`, 'warning');
        if (!applyLoanPayment(loan, amount)) return;
    } else {
        loan.amount = roundMoney(loan.amount + amount);
    }
    loan.history = [...(loan.history || []), { id: 'h' + Date.now(), type, amount, date }];
    openLoanHistory.add(id);
    saveLoans();
    renderAll();
    showToast(type === 'payment' ? 'Payment recorded' : 'Loan amount increased', 'success');
}

function removeLoanEntry(id, entryId) {
    const loan = loans.find(l => l.id === id);
    const entry = loan?.history?.find(h => h.id === entryId);
    if (!entry || !confirm('Remove this history entry? Totals will be adjusted.')) return;
    if (entry.type === 'payment') {
        if (!applyLoanPayment(loan, -entry.amount)) return;
    } else {
        const next = roundMoney(loan.amount - entry.amount);
        if (next < (loan.paid || 0)) return showToast('Remove some payments first. Paid would exceed the loan.', 'warning');
        loan.amount = next;
    }
    loan.history = loan.history.filter(h => h.id !== entryId);
    saveLoans();
    renderAll();
}

function toggleLoanHistory(id, isOpen) {
    if (isOpen) openLoanHistory.add(id); else openLoanHistory.delete(id);
}

function renderLoanHistory(loan) {
    const history = loan.history || [];
    const labels = { start: 'Loan created', increase: 'Added to loan', payment: loan.type === 'borrowed' ? 'I paid' : 'They paid me' };
    const niceDate = d => new Date(d + 'T00:00:00').toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
    let balance = 0;
    // Payments saved before history existed have no date
    const undated = roundMoney((loan.paid || 0) - history.filter(h => h.type === 'payment').reduce((s, h) => s + h.amount, 0));
    const original = roundMoney(loan.amount - history.filter(h => h.type !== 'payment').reduce((s, h) => s + h.amount, 0));
    balance = roundMoney(original - Math.max(0, undated));
    const older = [];
    if (undated > 0) older.push(`<li><div><strong>${labels.payment} ${formatCurrency(undated)}</strong><span>Earlier payments, date not recorded</span></div></li>`);
    // Oldest date first so the running balance is correct, then show newest on top
    const order = { start: 0, increase: 1, payment: 2 };
    const rows = [...history].sort((a, b) => a.date.localeCompare(b.date) || order[a.type] - order[b.type]).map(h => {
        balance = roundMoney(balance + (h.type === 'payment' ? -h.amount : h.amount));
        const status = h.type !== 'payment' ? '' : (balance <= 0 ? ' · Fully paid' : ' · Partial');
        const remove = h.type === 'start' ? '' : `<button type="button" onclick="removeLoanEntry('${loan.id}','${h.id}')" aria-label="Remove entry">✕</button>`;
        return `<li><div><strong class="${h.type === 'payment' ? 'positive' : ''}">${labels[h.type]} ${formatCurrency(h.amount)}</strong><span>${niceDate(h.date)}${status} · Balance ${formatCurrency(Math.max(0, balance))}</span></div>${remove}</li>`;
    }).reverse();
    const all = [...rows, ...older];
    return `<details class="loan-history" ${openLoanHistory.has(loan.id) ? 'open' : ''} ontoggle="toggleLoanHistory('${loan.id}', this.open)">
        <summary>History (${all.length})</summary>
        <ul>${all.join('') || '<li><span>No payments yet.</span></li>'}</ul>
    </details>`;
}

function updateLoanAccount(id, accountId) {
    const loan = loans.find(l => l.id === id);
    if (!loan || !accountId || loan.accountId === accountId) return;
    const oldAccount = accounts.find(a => a.id === loan.accountId);
    const newAccount = accounts.find(a => a.id === accountId);
    if (!newAccount) return;
    const direction = loan.type === 'borrowed' ? -1 : 1;
    const paid = loan.paid || 0;
    if (oldAccount) oldAccount.balance -= paid * direction;
    newAccount.balance += paid * direction;
    loan.accountId = accountId;
    saveLoans();
    saveAccounts();
    renderAll();
}
function addBill(name, amount, dueDate) { bills.push({ id: 'bill' + Date.now(), name, amount, dueDate, paid: false }); saveBills(); renderAll(); showToast('Bill added', 'success'); }
function deleteBill(id) { bills = bills.filter(b => b.id !== id); saveBills(); renderAll(); }

function toggleBillPaid(id) { 
    const bill = bills.find(b => b.id === id); 
    if (!bill) return; 
    
    if (!bill.paid) {
        const defaultAccount = accounts[0];
        if (!defaultAccount) return alert('Please create an account first.');
        // Create the expense transaction and deduct from balance
        addTransaction(`Paid bill: ${bill.name}`, bill.amount, 'expense', 'Bills', defaultAccount.id);
        bill.paid = true;
    } else {
        bill.paid = false;
    }
    saveBills(); 
    renderAll(); 
}
// ---------- Financial Health Score ----------
function calculateHealthScore() {
    const { income, expense } = getMonthlyIncomeExpense();
    const hasFinancialData = income > 0 || expense > 0 || transactions.length > 0 || loans.length > 0 || accounts.some(account => account.balance !== 0);
    if (!hasFinancialData) {
        return { score: 0, color: 'var(--accent)', tip: 'Add income and expenses to start building your financial health score.' };
    }

    let score = 0; // Start from 0, build up to 100
    let tip = "Track your income and expenses to improve your score.";

    // 1. Savings Rate (Max 60 points)
    if (income > 0) {
        const savingsRate = (income - expense) / income;
        if (savingsRate >= 0.2) { score += 60; tip = "Excellent! You are saving over 20% of your income."; }
        else if (savingsRate >= 0.1) { score += 40; tip = "Good job saving. Aim for 20% to max out your score."; }
        else if (savingsRate > 0) { score += 20; tip = "Your savings rate is low. Try to save more next month."; }
        else { tip = "Warning: You are spending more than you earn."; }
    } else if (expense > 0) {
        tip = "Add your income to get an accurate health score.";
    }

    // 2. Debt Ratio (Max 40 points)
    const activeDebt = loans.filter(l => l.type === 'borrowed' && (l.amount - (l.paid || 0)) > 0).reduce((sum, l) => sum + (l.amount - (l.paid || 0)), 0);
    if (activeDebt === 0) {
        score += 40;
    } else if (income > 0) {
        const debtBurden = activeDebt / income;
        if (debtBurden <= 0.1) {
            score += 40;
            tip += " Your outstanding debt is low compared with your monthly income.";
        } else if (debtBurden < 0.3) {
            score += 20;
            tip += " You have some debt, but it's manageable.";
        } else {
            tip += " Your outstanding debt is high compared with your monthly income.";
        }
    } else {
        tip += " Add income to measure whether your debt is manageable.";
    }

    score = Math.max(0, Math.min(100, Math.round(score)));

    let color = 'var(--expense-color)'; // Red
    if (score >= 75) color = 'var(--income-color)'; // Green
    else if (score >= 50) color = 'var(--warning-color)'; // Orange

    return { score, color, tip };
}
function setBudget(category, limit) { const monthKey = getMonthKey(); if (!budgets[monthKey]) budgets[monthKey] = {}; budgets[monthKey][category] = limit; saveBudgets(); renderAll(); showToast('Budget set', 'success'); }

function processRecurringTransactions() {
    const today = new Date();
    today.setHours(0,0,0,0);
    let processed = false;

    recurringTx.forEach(rt => {
        const nextDate = new Date(rt.nextDate);
        if (today >= nextDate) {
            const signedAmount = rt.type === 'income' ? Math.abs(rt.amount) : -Math.abs(rt.amount);
            transactions.push({ 
                id: Date.now() + Math.random(), 
                type: rt.type, description: rt.description, 
                amount: signedAmount, category: rt.category, 
                accountId: rt.accountId, date: new Date().toISOString() 
            });
            const account = accounts.find(acc => acc.id === rt.accountId);
            if (account) account.balance += signedAmount;

            nextDate.setMonth(nextDate.getMonth() + 1);
            rt.nextDate = nextDate.toISOString();
            processed = true;
        }
    });

    if (processed) {
        saveTransactions(); saveAccounts(); saveRecurring(); renderAll();
        showToast('Recurring transactions processed.', 'success');
    }
}

function addTransaction(description, amount, type, category, accountId, transferToAccountId = null) {
    if (type === 'transfer') {
        const fromAccount = accounts.find(acc => acc.id === accountId);
        const toAccount = accounts.find(acc => acc.id === transferToAccountId);
        if (!fromAccount || !toAccount || fromAccount.id === toAccount.id) return alert('Invalid transfer accounts.');

        const transferAmount = Math.abs(amount);
        const groupId = 'trf-' + Date.now();

        transactions.push({
            id: Date.now(), transferGroupId: groupId, type: 'transfer',
            description: `Transfer to ${toAccount.name}`, amount: -transferAmount,
            category: 'Transfer', accountId: fromAccount.id, date: new Date().toISOString()
        });
        transactions.push({
            id: Date.now() + 1, transferGroupId: groupId, type: 'transfer',
            description: `Transfer from ${fromAccount.name}`, amount: transferAmount,
            category: 'Transfer', accountId: toAccount.id, date: new Date().toISOString()
        });

        fromAccount.balance -= transferAmount;
        toAccount.balance += transferAmount;

        saveTransactions(); saveAccounts(); renderAll();
        showToast('Transfer completed', 'success');
    } else {
        const signedAmount = type === 'income' ? Math.abs(amount) : -Math.abs(amount);
        transactions.push({ id: Date.now(), type, description, amount: signedAmount, category, accountId, date: new Date().toISOString() });
        const account = accounts.find(acc => acc.id === accountId);
        if (account) account.balance += signedAmount;
        saveTransactions(); saveAccounts(); renderAll();
        showToast('Transaction added', 'success');
        if (type === 'expense') checkBudgetAlerts(category);
    }
}

function syncSavingsChallengeTransactionRemoval(transaction) {
    if (!transaction?.savingsChallengeGoalId || !Number.isInteger(Number(transaction.savingsChallengeDay))) return;
    const goal = savings.find(item => item.id === transaction.savingsChallengeGoalId);
    const challenge = getSavingsChallengeForGoal(transaction.savingsChallengeGoalId);
    if (!goal || !challenge) return;
    const day = Number(transaction.savingsChallengeDay);
    const deposit = challenge.deposits?.[String(day)];
    const amount = typeof deposit === 'object' ? Number(deposit.amount) || 0 : Number(deposit) || 0;
    if (amount > 0) goal.current = Math.max(0, (Number(goal.current) || 0) - amount);
    challenge.completedDays = (challenge.completedDays || []).filter(value => Number(value) !== day);
    if (challenge.deposits) delete challenge.deposits[String(day)];
    saveSavings(); saveSavingsChallenge();
}

function deleteTransaction(id) {
    const t = transactions.find(tx => tx.id === id);
    if (!t) return;
    syncSavingsChallengeTransactionRemoval(t);
    if (t.transferGroupId) {
        transactions.filter(tx => tx.transferGroupId === t.transferGroupId).forEach(tx => {
            const acc = accounts.find(a => a.id === tx.accountId);
            if (acc) acc.balance -= tx.amount;
        });
        transactions = transactions.filter(tx => tx.transferGroupId !== t.transferGroupId);
    } else {
        const acc = accounts.find(a => a.id === t.accountId);
        if (acc) acc.balance -= t.amount;
        transactions = transactions.filter(tx => tx.id !== id);
    }
    saveTransactions(); saveAccounts(); renderAll();
}

function getMonthlyIncomeExpense() {
    const monthKey = getMonthKey();
    let income = 0, expense = 0;
    transactions.forEach(t => {
        if (getMonthKeyFromTransaction(t) !== monthKey) return;
        if (t.type === 'income') income += t.amount;
        else if (t.type === 'expense') expense += Math.abs(t.amount);
    });
    return { income, expense };
}

function getCategorySpending(monthKey) {
    const spending = {};
    transactions.forEach(t => {
        if (getMonthKeyFromTransaction(t) !== monthKey || t.type !== 'expense') return;
        spending[t.category || 'Other'] = (spending[t.category || 'Other'] || 0) + Math.abs(t.amount);
    });
    return spending;
}

function checkBudgetAlerts(category) {
    const monthKey = getMonthKey(), monthBudgets = budgets[monthKey] || {};
    if (!monthBudgets[category]) return;
    const limit = getEffectiveBudgetLimit(category, monthKey);
    const spent = getCategorySpending(monthKey)[category] || 0;
    const pct = spent / limit, level = pct >= 1 ? 100 : pct >= .8 ? 80 : pct >= .5 ? 50 : 0;
    if (!level) return;
    const key = `${monthKey}:${category}:${level}`;
    if (budgetAlertLog[key]) return;
    budgetAlertLog[key] = true; saveBudgetAlertLog();
    if (level === 100) showToast(`100% budget alert: ${category} has reached its limit.`, 'warning');
    else if (level === 80) showToast(`80% budget alert: ${category} is nearing its limit.`, 'warning');
    else showToast(`50% budget update: ${category} has used half its budget.`, 'info');
}

function getNetWorth() {
    const accountTotal = accounts.reduce((sum, acc) => sum + acc.balance + getSavingsTotalForAccount(acc.id), 0);
    const lent = loans.filter(l => l.type === 'lent').reduce((sum, l) => sum + Math.max(0, l.amount - (l.paid || 0)), 0);
    const borrowed = loans.filter(l => l.type === 'borrowed').reduce((sum, l) => sum + Math.max(0, l.amount - (l.paid || 0)), 0);
    return accountTotal + lent - borrowed;
}

function recordNetWorthSnapshot() {
    const now = new Date();
    const val = getNetWorth();
    const last = netWorthHistory[netWorthHistory.length - 1];
    if (last && now.getTime() - new Date(last.date).getTime() < 60000) {
        last.value = val; saveNetWorthHistory(); return;
    }
    netWorthHistory.push({ date: now.toISOString(), value: val });
    if (netWorthHistory.length > 100) netWorthHistory = netWorthHistory.slice(-100);
    saveNetWorthHistory();
}

// ---------- Render Functions ----------
function renderAccounts() {
    const container = document.getElementById('accounts-list');
    container.innerHTML = '';
    if (!accounts.length) { container.innerHTML = `<div class="empty-state">No accounts yet. Tap + to add.</div>`; return; }
    accounts.forEach(acc => {
        const effBal = acc.balance + getSavingsTotalForAccount(acc.id);
        const savText = getSavingsTotalForAccount(acc.id) > 0 ? ` (Savings: ${formatCurrency(getSavingsTotalForAccount(acc.id))})` : '';
        const div = document.createElement('div');
        div.className = 'account-item';
        div.innerHTML = `
            <div>
                ${getAccountLogo(acc.name, 36)}
                <div style="min-width: 0;">
                    <span class="account-name">${acc.name}</span>
                    ${savText ? `<div class="transaction-meta">${savText}</div>` : ''}
                </div>
            </div>
            <span class="account-balance ${getAmountClass(effBal)}">${formatCurrency(effBal)}</span>
            <button class="edit-btn" onclick="editAccount('${acc.id}')" style="background:none; border:none; color:var(--accent); padding:8px;"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
            <button class="delete-btn" onclick="deleteAccount('${acc.id}')"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
        `;
        container.appendChild(div);
    });
    const optHtml = accounts.map(a => `<option value="${a.id}">${a.name}</option>`).join('');
    if(document.getElementById('modal-account')) document.getElementById('modal-account').innerHTML = optHtml;
    if(document.getElementById('transfer-from-account')) document.getElementById('transfer-from-account').innerHTML = optHtml;
    if(document.getElementById('transfer-to-account')) document.getElementById('transfer-to-account').innerHTML = optHtml;
}

function renderAccountBalances() {
    const container = document.getElementById('account-balances-list');
    if (!container) return;
    container.innerHTML = '';
    if (!accounts.length) { container.innerHTML = '<div class="empty-state">No accounts yet.</div>'; return; }
    accounts.forEach(acc => {
        const effBal = acc.balance + getSavingsTotalForAccount(acc.id);
        const div = document.createElement('div');
        div.className = 'account-summary-item';
        div.innerHTML = `
            <div>
                ${getAccountLogo(acc.name, 28)}
                <span class="account-summary-name">${acc.name}</span>
            </div>
            <span class="account-summary-balance ${getAmountClass(effBal)}">${formatCurrency(effBal)}</span>
        `;
        container.appendChild(div);
    });
}

function getSavingsDays(goal) {
    const start = new Date(goal.createdAt || Date.now()), today = new Date();
    start.setHours(0,0,0,0); today.setHours(0,0,0,0);
    return Math.max(1, Math.floor((today-start)/86400000)+1);
}
function getSavingsStreak() {
    const dates=[...new Set(savings.flatMap(g=>g.savingDates||[]))].sort();
    if(!dates.length) return 0;
    let cursor=new Date(); cursor.setHours(0,0,0,0); let streak=0;
    if(!dates.includes(getDayKeyFromDate(cursor))) cursor.setDate(cursor.getDate()-1);
    while(dates.includes(getDayKeyFromDate(cursor))){streak++;cursor.setDate(cursor.getDate()-1);}
    return streak;
}
function getChallengePlan(goal) {
    const remaining = Math.max(0, (Number(goal?.target) || 0) - (Number(goal?.current) || 0));
    // Suggest a manageable daily deposit: 1% of the target, bounded between ₱50 and ₱500.
    const dailyAmount = Math.max(50, Math.min(500, Math.ceil((Number(goal?.target) || 0) * 0.01)));
    return { remaining, dailyAmount, duration: Math.max(1, Math.ceil(remaining / dailyAmount)) };
}
function getSelectedChallengeGoal() {
    const select = document.getElementById('challenge-goal-select');
    const id = select?.value || savingsChallenge?.goalId;
    return savings.find(goal => goal.id === id) || savings[0] || null;
}
function getSavingsChallengeForGoal(goalId) {
    if (!savingsChallenge) return null;
    if (!savingsChallenge.challenges || Array.isArray(savingsChallenge.completedDays)) {
        const legacy = savingsChallenge;
        savingsChallenge = {
            version: 2,
            challenges: legacy.goalId ? { [legacy.goalId]: {
                ...legacy,
                deposits: legacy.deposits || {},
                duration: Number(legacy.duration) || 0
            }} : {}
        };
        saveSavingsChallenge();
    }
    return savingsChallenge.challenges?.[goalId] || null;
}

function startSavingsChallenge() {
    const goal = getSelectedChallengeGoal();
    if (!goal) { showToast('Create a savings goal first to start a challenge.', 'error'); return; }
    const plan = getChallengePlan(goal);
    if (plan.remaining <= 0) { showToast('This savings goal is already complete.', 'success'); return; }
    const existingChallenge = getSavingsChallengeForGoal(goal.id);
    if (existingChallenge && Object.keys(existingChallenge.deposits || {}).length) {
        showToast('Undo this challenge’s saved days before restarting so every deposit stays linked to its record.', 'warning');
        return;
    }
    if (!savingsChallenge || !savingsChallenge.challenges || Array.isArray(savingsChallenge.completedDays)) {
        const legacy = savingsChallenge && savingsChallenge.goalId ? { [savingsChallenge.goalId]: savingsChallenge } : {};
        savingsChallenge = { version: 2, challenges: legacy };
    }
    // Freeze the plan at start so deposits do not shorten the challenge unexpectedly.
    savingsChallenge.challenges[goal.id] = {
        goalId: goal.id,
        startDate: getDayKeyFromDate(new Date()),
        duration: plan.duration,
        dailyAmount: plan.dailyAmount,
        targetAtStart: Number(goal.target) || 0,
        startingAmount: Number(goal.current) || 0,
        completedDays: [],
        deposits: {}
    };
    saveSavingsChallenge();
    renderSavingsChallenge();
    showToast('Your personalized savings challenge has started!', 'success');
}

function toggleSavingsChallengeDay(day) {
    const goal = getSelectedChallengeGoal();
    const challenge = goal ? getSavingsChallengeForGoal(goal.id) : null;
    if (!goal || !challenge || !challenge.startDate) return;
    const duration = Math.max(1, Number(challenge.duration) || getChallengePlan(goal).duration);
    const start = new Date(challenge.startDate + 'T00:00:00');
    const today = new Date(); today.setHours(0,0,0,0);
    const elapsed = Math.max(1, Math.floor((today - start) / 86400000) + 1);
    if (!Number.isInteger(day) || day < 1 || day > Math.min(duration, elapsed)) return;

    challenge.completedDays = Array.isArray(challenge.completedDays) ? challenge.completedDays : [];
    challenge.deposits = challenge.deposits && typeof challenge.deposits === 'object' ? challenge.deposits : {};
    const completed = new Set(challenge.completedDays);
    const depositKey = String(day);

    if (completed.has(day)) {
        // Reverse only deposits created by this challenge; legacy checkmarks have no financial effect.
        const prior = challenge.deposits[depositKey];
        const priorDeposit = typeof prior === 'object' ? Number(prior.amount) || 0 : Number(prior) || 0;
        if (priorDeposit > 0) {
            goal.current = Math.max(0, (Number(goal.current) || 0) - priorDeposit);
            const linkedTransaction = typeof prior === 'object' ? transactions.find(tx => tx.id === prior.transactionId) : null;
            if (linkedTransaction) {
                const account = accounts.find(item => item.id === linkedTransaction.accountId);
                if (account) account.balance -= Number(linkedTransaction.amount) || 0;
                transactions = transactions.filter(tx => tx.id !== linkedTransaction.id);
                saveAccounts(); saveTransactions();
            }
            delete challenge.deposits[depositKey];
            if ((Number(goal.current) || 0) === 0) goal.savingDates = [];
        }
        completed.delete(day);
    } else {
        const remaining = Math.max(0, (Number(goal.target) || 0) - (Number(goal.current) || 0));
        if (remaining <= 0) {
            showToast('Your savings goal is already complete.', 'success');
            return;
        }
        const deposit = Math.min(Math.max(0, Number(challenge.dailyAmount) || 0), remaining);
        if (deposit <= 0) return;
        const account = accounts.find(item => item.id === goal.accountId);
        if (!account) {
            showToast('The wallet linked to this savings goal could not be found.', 'error');
            return;
        }
        if ((Number(account.balance) || 0) < deposit) {
            showToast('Insufficient wallet balance for this savings deposit.', 'error');
            return;
        }
        const transactionId = Date.now() + Math.random();
        const depositTransaction = {
            id: transactionId,
            type: 'transfer',
            description: `Savings challenge deposit · ${goal.name} · Day ${day}`,
            amount: -deposit,
            category: 'Savings',
            accountId: account.id,
            date: new Date().toISOString(),
            savingsChallengeGoalId: goal.id,
            savingsChallengeDay: day
        };
        transactions.push(depositTransaction);
        account.balance -= deposit;
        goal.current = (Number(goal.current) || 0) + deposit;
        goal.savingDates = [...new Set([...(goal.savingDates || []), getDayKeyFromDate(new Date())])];
        challenge.deposits[depositKey] = { amount: deposit, transactionId };
        completed.add(day);
        saveTransactions();
        saveAccounts();
    }

    challenge.completedDays = [...completed].sort((a,b)=>a-b);
    saveSavings();
    saveSavingsChallenge();
    renderSavingsChallenge();
    renderSavings();
    renderAll();
    showToast(completed.has(day) ? 'Savings deposit added to your goal!' : 'Challenge deposit reversed.', 'success');
}

function renderSavingsChallenge() {
    const grid = document.getElementById('challenge-days');
    if (!grid) return;
    const countEl = document.getElementById('challenge-count');
    const statusEl = document.getElementById('challenge-status');
    const startBtn = document.getElementById('challenge-start');
    const description = document.getElementById('challenge-description');
    const goalSelect = document.getElementById('challenge-goal-select');
    if (goalSelect) {
        const previous = goalSelect.value || savingsChallenge?.goalId || '';
        goalSelect.innerHTML = savings.map(goal => `<option value="${goal.id}">${goal.name} · ${formatCurrency(goal.target || 0)}</option>`).join('');
        if (savings.length) goalSelect.value = savings.some(g => g.id === previous) ? previous : savings[0].id;
        goalSelect.disabled = !savings.length;
    }
    const goal = getSelectedChallengeGoal();
    const challenge = goal ? getSavingsChallengeForGoal(goal.id) : null;
    const started = !!(challenge && challenge.startDate);
    if (!goal) {
        if (countEl) countEl.textContent = '0 / 0';
        if (description) description.textContent = 'Create a savings goal first. Your challenge length will be calculated automatically from your target.';
        if (statusEl) statusEl.textContent = 'No savings goals yet.';
        if (startBtn) startBtn.textContent = 'Create a goal first';
        grid.innerHTML = '<div class="challenge-empty">Create a savings goal to generate your personal challenge.</div>';
        return;
    }
    const plan = getChallengePlan(goal);
    const duration = started ? Math.max(1, Number(challenge.duration) || plan.duration) : plan.duration;
    const completed = new Set(started ? (challenge.completedDays || []) : []);
    const startDate = started ? new Date(challenge.startDate + 'T00:00:00') : null;
    const today = new Date(); today.setHours(0,0,0,0);
    const elapsed = started ? Math.max(1, Math.min(duration, Math.floor((today - startDate) / 86400000) + 1)) : 0;
    const count = completed.size;
    if (countEl) countEl.textContent = `${count} / ${duration}`;
    if (description) description.textContent = `Save about ${formatCurrency(started ? (Number(challenge.dailyAmount) || plan.dailyAmount) : plan.dailyAmount)} per day toward ${goal.name}. ${started ? `Your challenge was planned for ${duration} days.` : `Your ${formatCurrency(plan.remaining)} remaining target creates a ${duration}-day challenge.`}`;
    if (statusEl) statusEl.textContent = !started ? `Ready to begin · ${duration} days planned.` : count >= duration ? 'Amazing! You completed this savings challenge.' : `${Math.max(0,duration-count)} challenge days remaining · ${Math.max(0,duration-elapsed)} calendar days ahead.`;
    if (startBtn) { startBtn.textContent = !started ? 'Start challenge' : count >= duration ? 'Start again' : 'Restart'; startBtn.classList.toggle('challenge-restart', started); }
    grid.innerHTML = Array.from({length:duration}, (_,index) => {
        const day = index + 1, isSaved = completed.has(day), isUnlocked = started && day <= elapsed;
        return `<button type="button" class="challenge-day ${isSaved?'is-saved':''} ${!isUnlocked?'is-locked':''}" data-challenge-day="${day}" ${!isUnlocked?'disabled':''} aria-pressed="${isSaved}" aria-label="Day ${day}${isSaved?', saved':isUnlocked?', available':' , not available yet'}"><span>DAY ${day}</span><i>${isSaved?'✓':'·'}</i></button>`;
    }).join('');
}

function renderSavings() {
    renderSavingsChallenge();
    const container=document.getElementById('savings-list'); if(!container)return;
    const total=savings.reduce((sum,g)=>sum+(Number(g.current)||0),0);
    const days=savings.reduce((max,g)=>Math.max(max,getSavingsDays(g)),0);
    const set=(id,v)=>{const el=document.getElementById(id);if(el)el.textContent=v;};
    set('savings-total-saved',formatCurrency(total));set('savings-total-goals',savings.length);set('savings-total-days',days);
    const badges=[];
    if(savings.length)badges.push(`${iconSvg('star')} First goal created`);
    if(total>=1000)badges.push(`${iconSvg('diamond')} ₱1,000 saved`);
    if(savings.some(g=>g.target>0&&g.current>=g.target))badges.push(`${iconSvg('trophy')} Goal completed`);
    if(getSavingsStreak()>=3)badges.push(`${iconSvg('flame')} 3-day streak`);
    const achievements=document.getElementById('savings-achievements');
    if(achievements)achievements.innerHTML=(badges.length?badges:[`${iconSvg('sprout')} Create your first goal to unlock badges`]).map(x=>`<span class="achievement-chip">${x}</span>`).join('');
    container.innerHTML='';
    if(!savings.length){container.innerHTML=`<div class="savings-empty"><span>${iconSvg('target')}</span><strong>Your first goal starts here</strong><p>Choose something meaningful and turn it into a savings challenge.</p><button class="btn" type="button" onclick="openFormModal('savings')">Create your first goal</button></div>`;return;}
    savings.forEach(goal=>{
        const pct=goal.target>0?Math.min(100,(goal.current/goal.target)*100):0, acc=accounts.find(a=>a.id===goal.accountId);
        const age=getSavingsDays(goal), remaining=Math.max(0,(Number(goal.target)||0)-(Number(goal.current)||0));
        const date=goal.targetDate?new Date(goal.targetDate+'T00:00:00'):null;
        const left=date?Math.ceil((date-new Date(new Date().setHours(0,0,0,0)))/86400000):null;
        const milestone=pct>=100?`${iconSvg('trophy')} Goal completed!`:pct>=75?`${iconSvg('flame')} Almost there!`:pct>=50?`${iconSvg('zap')} Halfway hero`:pct>=25?`${iconSvg('sprout')} Great momentum`:`${iconSvg('sprout')} Just getting started`;
        const div=document.createElement('article');div.className='savings-goal-card';
        div.innerHTML=`<div class="savings-goal-heading"><div><span class="savings-goal-icon">${iconSvg('target')}</span><div><h3>${goal.name}</h3><p>${acc?acc.name:'Unknown account'} · ${age} days in progress</p></div></div><button class="delete-btn" aria-label="Delete ${goal.name}" onclick="deleteSavingsGoal('${goal.id}')">×</button></div>
        <div class="savings-goal-amounts"><strong>${formatCurrency(goal.current||0)}</strong><span>of ${formatCurrency(goal.target||0)}</span><b>${Math.round(pct)}%</b></div>
        <div class="savings-progress-track"><div class="savings-progress-value ${pct>=100?'complete':''}" style="width:${pct}%"></div></div>
        <div class="savings-goal-footer"><span>${milestone}</span><span>${remaining>0?formatCurrency(remaining)+' to go':'You did it!'}</span></div>
        <div class="savings-goal-meta">${date?(left>=0?`${left} days until target`:`${Math.abs(left)} days past target`):'No target date set'} · ${(goal.savingDates||[]).length} deposit days</div>
        <div class="savings-goal-actions"><input type="number" class="savings-update" aria-label="Update saved amount for ${goal.name}" value="${goal.current||0}" min="0" step="0.01" onchange="updateSavings('${goal.id}',parseFloat(this.value))"><span>Update saved amount</span></div>`;
        container.appendChild(div);
    });
}
function renderHomeSavings(){
    const total=savings.reduce((sum,g)=>sum+(Number(g.current)||0),0),target=savings.reduce((sum,g)=>sum+(Number(g.target)||0),0);
    const pct=target>0?Math.min(100,total/target*100):0;
    const set=(id,v)=>{const el=document.getElementById(id);if(el)el.textContent=v;};
    set('home-savings-total',formatCurrency(total));set('home-savings-goals',savings.length);set('home-savings-streak',`${getSavingsStreak()} days`);
    set('home-savings-progress',`${Math.round(pct)}%`);set('home-savings-summary',savings.length?`${Math.round(pct)}% of your combined savings targets reached. Keep going!`:'Create your first goal and start building momentum.');
    const bar=document.querySelector('#home-savings-spotlight .savings-mini-progress span');if(bar)bar.style.width=`${pct}%`;
}

function renderCustomCategories() {
    const list = document.getElementById('custom-categories-list');
    if (!list) return;
    list.innerHTML = customCategories.map(c => `
        <span style="background: var(--fill-3); padding: 4px 10px; border-radius: 12px; font-size: 13px; display:flex; align-items:center; gap:6px;">
            ${c} <button onclick="deleteCategory('${c}')" style="background:none; border:none; color:var(--expense-color); font-weight:bold; cursor:pointer;">&times;</button>
        </span>
    `).join('');
}

function deleteCategory(cat) {
    customCategories = customCategories.filter(c => c !== cat);
    saveCustomCategories();
    renderCustomCategories();
    showToast('Category removed', 'success');
}

function calculateDebtPayoff() {
    const extra = parseFloat(document.getElementById('extra-payment-input').value) || 0;
    const activeLoans = loans.filter(l => l.type === 'borrowed' && (l.amount - (l.paid || 0)) > 0);
    
    if (!activeLoans.length) {
        document.getElementById('debt-result').textContent = "You have no active debts!";
        return;
    }

    // Sort by remaining balance (Snowball method)
    activeLoans.sort((a, b) => (a.amount - (a.paid||0)) - (b.amount - (b.paid||0)));
    
    let totalDebt = activeLoans.reduce((sum, l) => sum + (l.amount - (l.paid||0)), 0);
    let months = 0;
    let simulatedBalance = totalDebt;

    // Assume a minimum payment of 1000/mo per loan + extra (Simplified)
    const monthlyPayment = (activeLoans.length * 1000) + extra;

    while (simulatedBalance > 0 && months < 600) {
        simulatedBalance -= monthlyPayment;
        months++;
    }

    if (months >= 600) {
        document.getElementById('debt-result').textContent = "Payment is too low to ever pay off the debt.";
        document.getElementById('debt-result').style.color = "var(--expense-color)";
    } else {
        document.getElementById('debt-result').innerHTML = `You will be debt-free in <span style="font-size:20px;">${months} months</span>!`;
        document.getElementById('debt-result').style.color = "var(--income-color)";
    }
}

function renderLoans() {
    const container = document.getElementById('loans-list');
    container.innerHTML = '';
    if (!loans.length) { container.innerHTML = `<div class="empty-state">No loans recorded. Tap + to add.</div>`; return; }
    loans.forEach(loan => {
        const lbl = loan.type === 'borrowed' ? 'I Owe' : 'Owed to Me';
        const account = accounts.find(a => a.id === loan.accountId);
        const accountOptions = accounts.map(a => `<option value="${a.id}" ${a.id === loan.accountId ? 'selected' : ''}>${a.name}</option>`).join('');
        const paid = loan.paid || 0;
        const remaining = Math.max(0, loan.amount - paid);
        const pct = loan.amount > 0 ? Math.min(100, (paid / loan.amount) * 100) : 0;
        const isComplete = loan.amount > 0 && paid >= loan.amount;
        const div = document.createElement('div');
        div.className = 'loan-item';
        div.innerHTML = `
            <div style="flex:1;">
                <div class="loan-name">${loan.name} <small>(${lbl})</small></div>
                <div class="savings-progress"><span class="positive">${formatCurrency(paid)}</span> / ${formatCurrency(loan.amount)} ${isComplete ? '✓ Settled' : 'paid'}</div>
                <div class="progress-bar"><div class="progress-fill" style="width: ${pct}%; ${isComplete ? 'background: var(--income-color);' : ''}"></div></div>
                <div class="transaction-meta">Remaining: ${formatCurrency(remaining)}${account ? ' · Wallet: ' + account.name : ''}</div>
            </div>
            <div class="loan-actions">
                <input type="number" id="loan-amt-${loan.id}" placeholder="Amount (₱)" step="0.01" min="0" inputmode="decimal" aria-label="Amount">
                <input type="date" id="loan-date-${loan.id}" value="${getDayKeyFromDate(new Date())}" aria-label="Date">
                <button type="button" class="btn" onclick="recordLoanEntry('${loan.id}','payment')" ${isComplete ? 'disabled' : ''}>${loan.type === 'borrowed' ? 'I paid' : 'They paid'}</button>
                <button type="button" class="btn loan-add-btn" onclick="recordLoanEntry('${loan.id}','increase')">Add to loan</button>
            </div>
            ${renderLoanHistory(loan)}
            <select class="loan-account-select" aria-label="Wallet for ${loan.name}" onchange="updateLoanAccount('${loan.id}', this.value)">
                <option value="">Select wallet</option>
                ${accountOptions}
            </select>
            <button class="delete-btn" onclick="deleteLoan('${loan.id}')"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
        `;
        container.appendChild(div);
    });
}

function renderBills() {
    const container = document.getElementById('bills-list');
    container.innerHTML = '';
    if (!bills.length) { container.innerHTML = `<div class="empty-state">No upcoming bills. Tap + to add.</div>`; return; }
    [...bills].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)).forEach(bill => {
        const due = new Date(bill.dueDate + 'T00:00:00');
        const isPast = due < new Date() && !bill.paid;
        const div = document.createElement('div');
        div.className = 'bill-item';
        div.innerHTML = `
            <div style="flex:1;">
                <div class="bill-name">${bill.name} ${isPast ? '<span class="dot over"></span>' : ''}</div>
                <div class="bill-due">Due: ${due.toLocaleDateString()}</div>
            </div>
            <span class="bill-amount negative">-${formatCurrency(bill.amount)}</span>
            <button class="paid-btn" onclick="toggleBillPaid('${bill.id}')">
                ${bill.paid ? '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>' : '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>'}
            </button>
            <button class="delete-btn" onclick="deleteBill('${bill.id}')"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
        `;
        container.appendChild(div);
    });
}

// ---------- Home summary cards ----------
let hideAmounts = false;
try { hideAmounts = localStorage.getItem('mb_hide_amounts') === 'true'; } catch (e) { /* storage unavailable */ }
const MASKED_AMOUNT = '₱ ••••••';

function renderSummaryCards(totalBal, income, expense) {
    const signed = (v) => (v < 0 ? '-' : '') + formatCurrency(v);
    const net = income - expense;
    const monthName = new Date().toLocaleString('en-PH', { month: 'long' });

    document.getElementById('balance').textContent = hideAmounts ? MASKED_AMOUNT : signed(totalBal);
    document.getElementById('total-income').textContent = hideAmounts ? MASKED_AMOUNT : formatCurrency(income);
    document.getElementById('total-expense').textContent = hideAmounts ? MASKED_AMOUNT : formatCurrency(expense);

    // Net this month chip (sits on the dark card, so it uses its own light-on-dark states)
    const chip = document.getElementById('net-chip');
    const arrow = net > 0 ? '▲ ' : net < 0 ? '▼ ' : '';
    document.getElementById('net-chip-label').textContent = `Net in ${monthName}`;

    const mk = getMonthKey();
    const countIn = transactions.filter(t => t.type === 'income' && getMonthKeyFromTransaction(t) === mk).length;
    const countOut = transactions.filter(t => t.type === 'expense' && getMonthKeyFromTransaction(t) === mk).length;
    const monthShort = new Date().toLocaleString('en-PH', { month: 'short' });
    const plural = (n) => `${n} ${n === 1 ? 'entry' : 'entries'} · ${monthShort}`;
    document.getElementById('income-count').textContent = plural(countIn);
    document.getElementById('expense-count').textContent = plural(countOut);
    document.getElementById('net-chip-value').textContent = hideAmounts ? MASKED_AMOUNT : `${arrow}${net > 0 ? '+' : net < 0 ? '-' : ''}${formatCurrency(net)}`;
    chip.classList.toggle('is-up', net > 0);
    chip.classList.toggle('is-down', net < 0);

    // Expense vs income progress
    const pct = income > 0 ? Math.min(100, Math.round((expense / income) * 100)) : (expense > 0 ? 100 : 0);
    const fill = document.getElementById('expense-bar-fill');
    const bar = document.getElementById('expense-bar');
    fill.style.width = pct + '%';
    bar.classList.toggle('is-over', income > 0 ? expense > income : expense > 0);
    bar.classList.toggle('is-warn', pct > 70 && pct <= 90);
    bar.classList.toggle('is-high', pct > 90);
    bar.setAttribute('aria-label', `Spent ${pct}% of income`);
    const sub = document.getElementById('expense-sub');
    if (income <= 0) sub.textContent = expense > 0 ? 'No income recorded yet' : 'Nothing spent yet';
    else if (expense > income) sub.textContent = hideAmounts ? 'Spending is over income' : `Over income by ${formatCurrency(expense - income)}`;
    else sub.textContent = `${pct}% of income spent`;

    const btn = document.getElementById('balance-visibility-btn');
    if (btn) {
        btn.setAttribute('aria-pressed', String(hideAmounts));
        btn.setAttribute('aria-label', hideAmounts ? 'Show amounts' : 'Hide amounts');
        btn.classList.toggle('is-hidden', hideAmounts);
    }
}

function setSummaryFilter(filter) {
    switchTab('transactions');
    const btn = document.querySelector(`.filter-btn[data-filter="${filter}"]`);
    if (btn) btn.click();
}

document.getElementById('balance-visibility-btn')?.addEventListener('click', () => {
    hideAmounts = !hideAmounts;
    try { localStorage.setItem('mb_hide_amounts', String(hideAmounts)); } catch (e) { /* ignore */ }
    renderSummary();
});
document.getElementById('summary-income-card')?.addEventListener('click', () => setSummaryFilter('income'));
document.getElementById('summary-expense-card')?.addEventListener('click', () => setSummaryFilter('expense'));

function renderSummary() {
    const totalBal = accounts.reduce((sum, acc) => sum + acc.balance + getSavingsTotalForAccount(acc.id), 0);
    const { income, expense } = getMonthlyIncomeExpense();
    renderSummaryCards(totalBal, income, expense);
    const nw = getNetWorth();
    document.getElementById('net-worth').innerHTML = formatCurrencyWithColor(nw);
    const lent = loans.filter(l => l.type === 'lent').reduce((s, l) => s + Math.max(0, l.amount - (l.paid || 0)), 0);
    const borrowed = loans.filter(l => l.type === 'borrowed').reduce((s, l) => s + Math.max(0, l.amount - (l.paid || 0)), 0);
    document.getElementById('net-worth-breakdown').textContent = `Accounts: ${formatCurrency(totalBal)} + Lent: ${formatCurrency(lent)} - Borrowed: ${formatCurrency(borrowed)}`;
}

function renderTransactionList() {
    const list = document.getElementById('transaction-list');
    list.innerHTML = '';
    const filtered = transactions.filter(t => {
        const matchF = currentFilter === 'all' || (currentFilter === 'income' && t.type === 'income') || (currentFilter === 'expense' && t.type === 'expense');
        const q = searchQuery.toLowerCase();
        const matchS = t.description.toLowerCase().includes(q) || (t.category && t.category.toLowerCase().includes(q));
        
        let matchAdv = true;
        if (advFilters.start && t.date.slice(0,10) < advFilters.start) matchAdv = false;
        if (advFilters.end && t.date.slice(0,10) > advFilters.end) matchAdv = false;
        if (advFilters.category !== 'all' && t.category !== advFilters.category) matchAdv = false;
        if (advFilters.account !== 'all' && t.accountId !== advFilters.account) matchAdv = false;

        return matchF && matchS && matchAdv;
    });
    if (!filtered.length) { list.innerHTML = `<li><div class="empty-state">No transactions found.</div></li>`; return; }
    filtered.forEach(t => {
        const li = document.createElement('li');
        li.className = t.type;
        li.style.padding = '0'; // Override default padding for swipe
        li.style.overflow = 'hidden';
        li.style.position = 'relative';
        li.style.touchAction = 'pan-y'; // Ensures vertical scroll works, horizontal is captured by JS
        
        const acc = accounts.find(a => a.id === t.accountId);
        const accName = acc ? acc.name : 'Unknown';
        
        li.innerHTML = `
            <!-- Background Swipe Actions -->
            <div style="position: absolute; right: 0; top: 0; bottom: 0; display: flex; z-index: 1;">
                <button onclick="openTransactionModal(${t.id})" style="background: var(--accent); color: white; border: none; width: 75px; font-weight: 600; font-size: 14px; cursor: pointer;">Edit</button>
                <button onclick="deleteTransaction(${t.id})" style="background: var(--expense-color); color: white; border: none; width: 75px; font-weight: 600; font-size: 14px; cursor: pointer;">Delete</button>
            </div>
            
            <!-- Foreground Content -->
            <div class="swipe-content" style="position: relative; z-index: 2; background: var(--card-bg); display: flex; justify-content: space-between; align-items: center; padding: 11px 16px; min-height: var(--touch-target); transition: transform 0.2s ease; width: 100%; box-sizing: border-box;">
                <div class="transaction-info">
                    <div class="transaction-desc">${t.description}</div>
                    <div class="transaction-meta">
                        ${t.category} • 
                        <span class="logo-wrap">${getAccountLogo(accName, 14)} ${accName}</span> • 
                        ${safeFormatDate(t.date)}
                    </div>
                </div>
                <span class="transaction-amount ${getAmountClass(t.amount)}">${formatCurrencyWithColor(t.amount)}</span>
            </div>
        `;
        
        // Add Touch Swipe Logic
        const content = li.querySelector('.swipe-content');
        let startX = 0, currentX = 0, isSwiping = false;
        
        li.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
            isSwiping = true;
            content.style.transition = 'none';
        }, { passive: true });
        
        li.addEventListener('touchmove', (e) => {
            if (!isSwiping) return;
            currentX = e.touches[0].clientX;
            let diff = currentX - startX;
            if (diff > 0) diff = 0; // Only left swipe
            if (diff < -150) diff = -150; // Limit swipe width
            content.style.transform = `translateX(${diff}px)`;
        }, { passive: true });
        
        li.addEventListener('touchend', () => {
            isSwiping = false;
            content.style.transition = 'transform 0.2s ease';
            let diff = currentX - startX;
            if (diff < -75) {
                content.style.transform = 'translateX(-150px)'; // Snap open
            } else {
                content.style.transform = 'translateX(0px)'; // Snap closed
            }
        });
        
        list.appendChild(li);
    });
}

function renderTransactionPreview() {
    const list = document.getElementById('transaction-list-preview');
    list.innerHTML = '';
    const recent = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
    if (!recent.length) { list.innerHTML = `<li><div class="empty-state">No transactions yet.</div></li>`; return; }
    recent.forEach(t => {
        const li = document.createElement('li');
        li.className = t.type;
        const acc = accounts.find(a => a.id === t.accountId);
        const accName = acc ? acc.name : 'Unknown';
        li.innerHTML = `
            <div class="transaction-info">
                <div class="transaction-desc">${t.description}</div>
                <div class="transaction-meta">
                    ${t.category} • 
                    <span class="logo-wrap">${getAccountLogo(accName, 14)} ${accName}</span> • 
                    ${safeFormatDate(t.date)}
                </div>
            </div>
            <span class="transaction-amount ${getAmountClass(t.amount)}">${formatCurrencyWithColor(t.amount)}</span>
        `;
        list.appendChild(li);
    });
}

function getBudgetSpentForView(category) {
    if (budgetView === 'month') return getCategorySpending(getMonthKey())[category] || 0;
    const now = new Date(), start = new Date(now); start.setDate(now.getDate() - ((now.getDay() + 6) % 7)); start.setHours(0,0,0,0);
    return transactions.filter(t => t.type === 'expense' && (t.category || 'Other') === category && new Date(t.date) >= start && new Date(t.date) <= now).reduce((sum,t)=>sum+Math.abs(Number(t.amount)||0),0);
}
function getEffectiveBudgetLimit(category, monthKey = getMonthKey()) {
    const current = Number((budgets[monthKey] || {})[category]) || 0;
    if (!budgetRollover || !current) return current;
    const [year, month] = monthKey.split('-').map(Number); const previous = new Date(year, month - 2, 1);
    const previousKey = `${previous.getFullYear()}-${String(previous.getMonth()+1).padStart(2,'0')}`;
    const priorLimit = Number((budgets[previousKey] || {})[category]) || 0;
    const priorSpent = getCategorySpending(previousKey)[category] || 0;
    return current + Math.max(0, priorLimit - priorSpent);
}
function renderBudgets() {
    const mk = getMonthKey(), container = document.getElementById('budget-progress');
    if (!container) return;
    container.innerHTML = '';
    const b = budgets[mk] || {};
    if (!Object.keys(b).length) { container.innerHTML = `<div class="empty-state">No budgets set for this month. Add a category limit or apply smart suggestions.</div>`; }
    Object.keys(b).forEach(cat => {
        const monthlyLimit = getEffectiveBudgetLimit(cat);
        const now = new Date(), daysInMonth = new Date(now.getFullYear(), now.getMonth()+1, 0).getDate();
        const lim = budgetView === 'week' ? monthlyLimit * 7 / daysInMonth : monthlyLimit;
        const sp = getBudgetSpentForView(cat), pct = lim > 0 ? (sp / lim) * 100 : 0;
        const over = pct >= 100, warn = pct >= 80 && pct < 100, half = pct >= 50 && pct < 80;
        const [yy,mm]=mk.split('-').map(Number), prevDate=new Date(yy,mm-2,1), prevKey=`${prevDate.getFullYear()}-${String(prevDate.getMonth()+1).padStart(2,'0')}`;
        const previousSpent=getCategorySpending(prevKey)[cat]||0;
        const div = document.createElement('div'); div.className = 'budget-item';
        div.innerHTML = `<div class="budget-header"><span>${cat} ${over ? '<span class="dot over"></span>' : warn ? '<span class="dot warning"></span>' : half ? '<span class="dot info"></span>' : ''}</span><span>${formatCurrency(sp)} / ${formatCurrency(lim)} (${Math.round(pct)}%)</span></div><div class="progress-bar"><div class="progress-fill ${over ? 'over' : warn ? 'warning' : ''}" style="width:${Math.min(100,pct)}%"></div></div><small class="transaction-meta">${over ? 'Over budget' : warn ? 'Near limit — slow down' : half ? 'Halfway through your limit' : `${formatCurrency(Math.max(0,lim-sp))} remaining`} · Last month: ${formatCurrency(previousSpent)}</small>`;
        container.appendChild(div);
    });
    const insight = document.getElementById('budget-insight');
    if (insight) insight.textContent = budgetView === 'week' ? 'Weekly view: spending since Monday compared with your monthly category limits.' : (budgetRollover ? 'Monthly view with unused budget carried forward from last month.' : 'Monthly view. Alerts appear at 50%, 80%, and 100% of each category limit.');
    const toggle = document.getElementById('budget-rollover-toggle'); if (toggle) toggle.checked = budgetRollover;
}
function getSmartBudgetRecommendations() {
    const result = {};
    const now = new Date();
    for (const cat of getAllCategories()) {
        const monthly = [];
        for (let offset=1; offset<=3; offset++) { const d=new Date(now.getFullYear(),now.getMonth()-offset,1); const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; monthly.push(getCategorySpending(key)[cat]||0); }
        const values = monthly.filter(v=>v>0); if (values.length) result[cat] = Math.ceil((values.reduce((a,b)=>a+b,0)/values.length)*1.1/100)*100;
    }
    return result;
}
function renderSmartBudgetSuggestions() {
    const node=document.getElementById('smart-budget-suggestions'); if(!node)return;
    const rec=getSmartBudgetRecommendations(); const entries=Object.entries(rec).sort((a,b)=>b[1]-a[1]).slice(0,6);
    node.innerHTML=entries.length?entries.map(([cat,amount])=>`<div class="insight-row"><span>${cat}</span><strong>${formatCurrency(amount)} / mo</strong></div>`).join(''):'<p class="transaction-meta">Add a few months of expenses to receive personalized budget suggestions.</p>';
}


// ---------- Complete Finance App: Phases 3–6 ----------
function renderHomeFinanceInsights() {
    const node=document.getElementById('home-finance-insights'); if(!node)return;
    const rec=getSmartBudgetRecommendations(), top=Object.entries(getCategorySpending(getMonthKey())).sort((a,b)=>b[1]-a[1])[0];
    const due=bills.filter(b=>!b.paid && b.dueDate && new Date(b.dueDate+'T00:00:00')>=new Date(new Date().toDateString())).length;
    const monthlyIncome=getMonthlyIncomeExpense().income||0, target=Number(emergencyFund.monthlyExpense)||0;
    const messages=[];
    if(top) messages.push(`Top spending category: ${top[0]} at ${formatCurrency(top[1])} this month.`);
    if(due) messages.push(`${due} unpaid bill${due===1?'':'s'} upcoming.`);
    if(target && emergencyFund.current/target<3) messages.push(`Emergency fund: ${(emergencyFund.current/target).toFixed(1)} months of essential expenses saved.`);
    if(!top && !due) messages.push(monthlyIncome>0?'Your spending is under observation. Keep recording transactions to unlock deeper insights.':'Add transactions to start receiving personalized money insights.');
    node.innerHTML=messages.slice(0,3).map(m=>`<div class="insight-row"><span>${iconSvg('lightbulb')} ${m}</span></div>`).join('');
}
function addCalendarEvent() {
    const title=prompt('Event name (e.g. Salary, rent, insurance):'); if(!title)return;
    const date=prompt('Date (YYYY-MM-DD):',new Date().toISOString().slice(0,10)); if(!date || !/^\d{4}-\d{2}-\d{2}$/.test(date))return showToast('Enter a valid date.','warning');
    const amount=Number(prompt('Amount in pesos (enter 0 if not applicable):','0'))||0;
    calendarEvents.push({id:'cal'+Date.now(),title:title.trim(),date,amount,kind:'event'}); saveCalendarEvents(); renderCalendar(); showToast('Calendar event added.','success');
}
function renderCalendar() {
    const list=document.getElementById('calendar-events'); if(!list)return;
    const picker=document.getElementById('calendar-month'); if(picker&&!picker.value)picker.value=new Date().toISOString().slice(0,7);
    const month=picker?.value||new Date().toISOString().slice(0,7);
    const rows=[];
    bills.filter(b=>!b.paid && b.dueDate?.startsWith(month)).forEach(b=>rows.push({date:b.dueDate,title:b.name,amount:b.amount,kind:'Bill',status:'Due'}));
    recurringTx.filter(r=>r.nextDate?.slice(0,7)===month).forEach(r=>rows.push({date:r.nextDate.slice(0,10),title:r.description,amount:Math.abs(r.amount),kind:'Recurring',status:r.type}));
    calendarEvents.filter(e=>e.date?.startsWith(month)).forEach(e=>rows.push({date:e.date,title:e.title,amount:e.amount,kind:'Event',status:''}));
    savings.forEach(g=>(g.savingDates||[]).filter(d=>d.startsWith(month)).forEach(d=>rows.push({date:d,title:`Savings: ${g.name}`,amount:0,kind:'Savings',status:'Saved'})));
    rows.sort((a,b)=>a.date.localeCompare(b.date));
    const total=rows.reduce((sum,r)=>sum+(r.kind==='Bill'||r.kind==='Recurring'?Number(r.amount)||0:0),0);
    const summary=document.getElementById('calendar-summary'); if(summary)summary.innerHTML=`<div><strong>${rows.length}</strong><span>Scheduled items</span></div><div><strong>${formatCurrency(total)}</strong><span>Upcoming payments</span></div>`;
    list.innerHTML=rows.length?rows.map(r=>`<div class="calendar-event"><div class="calendar-date"><b>${new Date(r.date+'T00:00:00').getDate()}</b><small>${new Date(r.date+'T00:00:00').toLocaleDateString(undefined,{month:'short'})}</small></div><div class="calendar-event-main"><strong>${r.title}</strong><small>${r.kind}${r.status?' · '+r.status:''}</small></div><b>${r.amount?formatCurrency(r.amount):'—'}</b></div>`).join(''):'<div class="empty-state">No scheduled items for this month. Add an event or create a bill.</div>';
}
function renderEmergencyFund() {
    const months=Number(emergencyFund.months)||3, expense=Number(emergencyFund.monthlyExpense)||0, current=Number(emergencyFund.current)||0, target=expense*months, coverage=expense>0?current/expense:0;
    const coverageNode=document.getElementById('emergency-coverage'); if(!coverageNode)return;
    coverageNode.textContent=`${coverage.toFixed(1)} months`;
    document.getElementById('emergency-progress').style.width=`${target?Math.min(100,current/target*100):0}%`;
    document.getElementById('emergency-summary').textContent=expense?`${formatCurrency(current)} saved of ${formatCurrency(target)} target (${months} months). ${formatCurrency(Math.max(0,target-current))} remaining.`:'Set your essential monthly expenses to calculate a target.';
    document.getElementById('emergency-months').value=String(months); document.getElementById('emergency-monthly-expense').value=expense||''; document.getElementById('emergency-current').value=current||'';
}
function saveEmergencyFundFromForm() {
    emergencyFund={months:Number(document.getElementById('emergency-months').value)||3,monthlyExpense:Math.max(0,Number(document.getElementById('emergency-monthly-expense').value)||0),current:Math.max(0,Number(document.getElementById('emergency-current').value)||0)};
    saveEmergencyFund(); renderEmergencyFund(); renderHomeFinanceInsights(); showToast('Emergency fund updated.','success');
}
function addSubscription() {
    const name=prompt('Subscription name (e.g. music, cloud storage):'); if(!name)return;
    const amount=Number(prompt('Renewal amount in pesos:','0')); if(!(amount>0))return showToast('Enter a valid amount.','warning');
    const cycle=(prompt('Billing cycle: monthly or yearly','monthly')||'monthly').toLowerCase()==='yearly'?'yearly':'monthly';
    const renewal=prompt('Next renewal date (YYYY-MM-DD):',new Date().toISOString().slice(0,10)); if(!renewal||!/^\d{4}-\d{2}-\d{2}$/.test(renewal))return showToast('Enter a valid renewal date.','warning');
    subscriptions.push({id:'sub'+Date.now(),name:name.trim(),amount,cycle,renewal,active:true}); saveSubscriptions(); renderSubscriptions(); showToast('Subscription added.','success');
}
function renderSubscriptions() {
    const list=document.getElementById('subscriptions-list'); if(!list)return;
    const active=subscriptions.filter(s=>s.active!==false), monthly=active.reduce((sum,s)=>sum+(Number(s.amount)||0)/(s.cycle==='yearly'?12:1),0);
    document.getElementById('subscription-totals').innerHTML=`<div><strong>${formatCurrency(monthly)}</strong><span>Monthly equivalent</span></div><div><strong>${formatCurrency(monthly*12)}</strong><span>Annual cost</span></div><div><strong>${active.length}</strong><span>Active</span></div>`;
    list.innerHTML=subscriptions.length?subscriptions.map(s=>`<div class="subscription-row"><div><strong>${s.name}</strong><small>${s.cycle==='yearly'?'Yearly':'Monthly'} · Renews ${s.renewal||'Not set'}${s.active===false?' · Paused':''}</small></div><strong>${formatCurrency(s.amount)}</strong><div class="subscription-actions"><button class="btn btn-small" data-sub-toggle="${s.id}">${s.active===false?'Resume':'Pause'}</button><button class="btn btn-small btn-danger" data-sub-delete="${s.id}">Delete</button></div></div>`).join(''):'<div class="empty-state">No subscriptions yet. Add services to track monthly and annual costs.</div>';
}
function runSmartBudgetGenerator() {
    const rec=getSmartBudgetRecommendations(), month=getMonthKey(); if(!Object.keys(rec).length)return showToast('Not enough expense history yet. Add transactions from previous months.','info');
    if(!budgets[month])budgets[month]={}; Object.entries(rec).forEach(([cat,amount])=>{if(!budgets[month][cat])budgets[month][cat]=amount;});
    saveBudgets(); renderBudgets(); renderBudgetChart(); renderSmartBudgetSuggestions(); showToast('Smart budget suggestions applied.','success');
}
async function generateAIBudget() {
    const button=document.getElementById('generate-ai-budget'); if(button){button.disabled=true;button.textContent='Thinking…';}
    try {
        const context=generateFinancialContext();
        const categories=getAllCategories();
        const response=await askBudgetQuestion(`Create a realistic monthly budget using ONLY my supplied financial records. Use only these categories: ${categories.join(', ')}. Base limits on my actual spending history and income; do not invent expenses. Return ONLY valid JSON in this shape: {"budgets":{"Food":2500,"Transport":1000}}. Include only categories supported by my records.`,context);
        const raw=String(response.text||'').replace(/```json/gi,'').replace(/```/g,'').trim();
        const match=raw.match(/\{[\s\S]*\}/); if(!match)throw new Error('The AI did not return a valid budget.');
        const parsed=JSON.parse(match[0]), proposed=parsed.budgets;
        if(!proposed||typeof proposed!=='object'||Array.isArray(proposed))throw new Error('The AI budget format was invalid.');
        const valid={}; Object.entries(proposed).forEach(([cat,value])=>{const amount=Number(value);if(categories.includes(cat)&&Number.isFinite(amount)&&amount>0)valid[cat]=Math.round(amount*100)/100;});
        if(!Object.keys(valid).length)throw new Error('No usable budget limits were returned.');
        const month=getMonthKey(); if(!budgets[month])budgets[month]={}; Object.assign(budgets[month],valid); saveBudgets(); renderBudgets(); renderBudgetChart(); renderSmartBudgetSuggestions(); showToast('AI budget generated and applied.','success');
    } catch(error) { showToast('AI budget failed: '+error.message,'warning'); }
    finally { if(button){button.disabled=false;button.innerHTML=`${iconSvg('sparkles')} AI budget`;} }
}
async function openFinanceCoach() {
    const context=generateFinancialContext();
    try {
        const response=await askBudgetQuestion('Act as my spending coach. Review my recent spending, identify unusual or high categories, suggest realistic savings actions, and summarize my monthly cash flow. Use only the supplied data.',context);
        document.getElementById('chat-modal').classList.add('open');
        const messages=document.getElementById('chat-messages'); messages.innerHTML+=`<div class="ai-report-message">${formatAIText(response.text)}</div>`; messages.scrollTop=messages.scrollHeight;
    } catch(error) { showToast('Finance coach unavailable: '+error.message,'warning'); }
}
function checkUpcomingReminders() {
    const now=new Date(); now.setHours(0,0,0,0); const horizon=new Date(now); horizon.setDate(horizon.getDate()+3);
    const due=bills.filter(b=>!b.paid&&b.dueDate).filter(b=>{const d=new Date(b.dueDate+'T00:00:00');return d>=now&&d<=horizon;});
    const renew=subscriptions.filter(s=>s.active!==false&&s.renewal).filter(s=>{const d=new Date(s.renewal+'T00:00:00');return d>=now&&d<=horizon;});
    if(due.length||renew.length) showToast(`${due.length+renew.length} bill or subscription renewal(s) due within 3 days.`,'info');
    if(notificationsEnabled && 'Notification' in window && Notification.permission==='granted') [...due.map(b=>({title:b.name,date:b.dueDate})),...renew.map(s=>({title:s.name,date:s.renewal}))].forEach(item=>new Notification('MyBudget reminder',{body:`${item.title} is due on ${item.date}.`}));
}

// ---------- Charts ----------
function renderCharts() {
    if (dailyIncomeExpenseChartInstance) dailyIncomeExpenseChartInstance.destroy();
    if (incomeExpenseChartInstance) incomeExpenseChartInstance.destroy();
    if (categoryPieChartInstance) categoryPieChartInstance.destroy();
    if (netWorthChartInstance) netWorthChartInstance.destroy();
    if (accountsDoughnutChartInstance) accountsDoughnutChartInstance.destroy();

    const c = getChartColors();
    const months = [], incData = [], expData = [];
    const today = new Date();

    for (let i = 5; i >= 0; i--) {
        const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const mk = getMonthKeyFromDate(d);
        months.push(d.toLocaleString('default', { month: 'short', year: '2-digit' }));
        let inc = 0, exp = 0;
        transactions.forEach(t => {
            if (t.date.slice(0, 7) === mk) {
                if (t.amount > 0) inc += t.amount; else exp += Math.abs(t.amount);
            }
        });
        incData.push(inc); expData.push(exp);
    }

    const ctx1 = document.getElementById('incomeExpenseChart').getContext('2d');
    incomeExpenseChartInstance = new Chart(ctx1, {
        type: 'bar',
        data: { labels: months, datasets: [
            { label: 'Income', data: incData, backgroundColor: withAlpha(c.income, 0.7), borderColor: c.income, borderWidth: 1, borderRadius: 6 },
            { label: 'Expense', data: expData, backgroundColor: withAlpha(c.expense, 0.7), borderColor: c.expense, borderWidth: 1, borderRadius: 6 }
        ]},
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: c.labelPrimary } } }, scales: { y: { beginAtZero: true, ticks: { callback: v => '₱' + v, color: c.label }, grid: { color: c.grid } }, x: { ticks: { color: c.label }, grid: { display: false } } } }
    });

    const days = [], dInc = [], dExp = [];
    const td = new Date();
    for (let i = 6; i >= 0; i--) {
        const d = new Date(td); d.setDate(td.getDate() - i);
        days.push(d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
        let inc = 0, exp = 0;
        transactions.forEach(t => {
            if (t.date.slice(0, 10) === getDayKeyFromDate(d)) { if (t.amount > 0) inc += t.amount; else exp += Math.abs(t.amount); }
        });
        dInc.push(inc); dExp.push(exp);
    }

    const ctxD = document.getElementById('dailyIncomeExpenseChart').getContext('2d');
    dailyIncomeExpenseChartInstance = new Chart(ctxD, {
        type: 'bar',
        data: { labels: days, datasets: [
            { label: 'Income', data: dInc, backgroundColor: withAlpha(c.income, 0.7), borderColor: c.income, borderWidth: 1, borderRadius: 6 },
            { label: 'Expense', data: dExp, backgroundColor: withAlpha(c.expense, 0.7), borderColor: c.expense, borderWidth: 1, borderRadius: 6 }
        ]},
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: c.labelPrimary } } }, scales: { y: { beginAtZero: true, ticks: { callback: v => '₱' + v, color: c.label }, grid: { color: c.grid } }, x: { ticks: { color: c.label }, grid: { display: false } } } }
    });

    const catSp = getCategorySpending(getMonthKey());
    const ctx2 = document.getElementById('categoryPieChart').getContext('2d');
    categoryPieChartInstance = new Chart(ctx2, {
        type: 'doughnut',
        data: { labels: Object.keys(catSp), datasets: [{ data: Object.values(catSp), backgroundColor: [withAlpha(c.expense, .75), withAlpha(c.accent, .75), withAlpha(c.income, .75), withAlpha(c.orange, .75), withAlpha(c.purple, .75), withAlpha(c.pink, .75), withAlpha(c.gray, .75)], borderColor: c.cellBg, borderWidth: 2 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: c.labelPrimary } } } }
    });

    const ctx3 = document.getElementById('accountsDoughnutChart').getContext('2d');
    accountsDoughnutChartInstance = new Chart(ctx3, {
        type: 'doughnut',
        data: { labels: accounts.map(a => a.name), datasets: [{ data: accounts.map(a => a.balance + getSavingsTotalForAccount(a.id)), backgroundColor: [withAlpha(c.accent, .75), withAlpha(c.income, .75), withAlpha(c.orange, .75), withAlpha(c.purple, .75), withAlpha(c.pink, .75), withAlpha(c.teal, .75)], borderColor: c.cellBg, borderWidth: 2 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: c.labelPrimary } } } }
    });

    if (netWorthHistory.length > 0) {
        const ctx4 = document.getElementById('netWorthChart').getContext('2d');
        netWorthChartInstance = new Chart(ctx4, {
            type: 'line',
            data: { labels: netWorthHistory.map(e => new Date(e.date).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })), datasets: [{ label: 'Net Worth', data: netWorthHistory.map(e => e.value), borderColor: c.accent, backgroundColor: withAlpha(c.accent, 0.15), fill: true, tension: 0.3, pointRadius: 3, pointBackgroundColor: c.accent }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: c.labelPrimary } } }, scales: { y: { beginAtZero: false, ticks: { callback: v => '₱' + v, color: c.label }, grid: { color: c.grid } }, x: { ticks: { color: c.label, maxRotation: 45, autoSkip: true, maxTicksLimit: 10 }, grid: { display: false } } } }
        });
    }
}

function renderBudgetChart() {
    if (budgetChartInstance) budgetChartInstance.destroy();
    const canvas = document.getElementById('budgetChart');
    if (!canvas) return;
    const b = budgets[getMonthKey()] || {};
    if (!Object.keys(b).length) return;
    const sp = getCategorySpending(getMonthKey());
    const c = getChartColors();
    budgetChartInstance = new Chart(canvas.getContext('2d'), {
        type: 'bar',
        data: { labels: Object.keys(b), datasets: [
            { label: budgetView === 'week' ? 'Weekly allowance' : 'Budget', data: Object.keys(b).map(k => budgetView === 'week' ? getEffectiveBudgetLimit(k) * 7 / new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate() : getEffectiveBudgetLimit(k)), backgroundColor: withAlpha(c.accent, 0.7), borderColor: c.accent, borderWidth: 1, borderRadius: 6 },
            { label: budgetView === 'week' ? 'This week' : 'Actual', data: Object.keys(b).map(k => budgetView === 'week' ? getBudgetSpentForView(k) : sp[k] || 0), backgroundColor: withAlpha(c.expense, 0.7), borderColor: c.expense, borderWidth: 1, borderRadius: 6 }
        ]},
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: c.labelPrimary } } }, scales: { y: { beginAtZero: true, ticks: { callback: v => '₱' + v, color: c.label }, grid: { color: c.grid } }, x: { ticks: { color: c.label }, grid: { display: false } } } }
    });
}

// (Function is defined earlier in the file)

function renderHealthScore() {
    const { score, color, tip } = calculateHealthScore();
    const ring = document.getElementById('health-score-ring');
    const val = document.getElementById('health-score-value');
    const tipEl = document.getElementById('health-score-tip');

    if (ring && val && tipEl) {
        ring.style.setProperty('--score', score);
        ring.style.setProperty('--ring-color', color);
        val.textContent = `${score}%`;
        val.style.color = color;
        tipEl.textContent = tip;
    }
}

// ---------- Recurring Transactions ----------
function renderRecurring() {
    const container = document.getElementById('recurring-list');
    if (!container) return;
    if (recurringTx.length === 0) {
        container.innerHTML = '<p class="transaction-meta">No recurring transactions active.</p>';
        return;
    }
    container.innerHTML = recurringTx.map(rt => `
        <div style="display:flex; justify-content:space-between; align-items:center; background:var(--fill-4); padding:10px 12px; border-radius:8px;">
            <div>
                <div style="font-size:14px; font-weight:600; color:var(--text-primary);">${rt.description}</div>
                <div style="font-size:12px; color:var(--text-secondary);">₱${rt.amount} • Next: ${new Date(rt.nextDate).toLocaleDateString()}</div>
            </div>
            <button class="delete-btn" onclick="deleteRecurring('${rt.id}')"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
        </div>
    `).join('');
}

function deleteRecurring(id) {
    if(confirm('Cancel this recurring transaction?')) {
        recurringTx = recurringTx.filter(rt => rt.id !== id);
        saveRecurring();
        renderRecurring();
        showToast('Recurring transaction cancelled', 'success');
    }
}

// ---------- Quick Add Templates ----------
function renderQuickAdds() {
    const section = document.getElementById('quick-add-section');
    const list = document.getElementById('quick-add-list');
    if (!section || !list) return;

    if (quickTemplates.length === 0) {
        section.style.display = 'none';
        return;
    }

    section.style.display = 'block';
    list.innerHTML = quickTemplates.map(t => `
        <div style="position: relative;">
            <button onclick="executeTemplate('${t.id}')" style="background: var(--fill-3); border: none; padding: 10px 14px; border-radius: 12px; white-space: nowrap; cursor: pointer; display: flex; flex-direction: column; align-items: flex-start; min-width: 100px;">
                <span style="font-size: 13px; font-weight: 600; color: var(--text-primary);">${t.description}</span>
                <span style="font-size: 12px; color: var(--text-secondary);">₱${t.amount}</span>
            </button>
            <button onclick="deleteTemplate('${t.id}')" style="position: absolute; top: -6px; right: -6px; background: var(--expense-color); color: white; border: none; border-radius: 50%; width: 20px; height: 20px; font-size: 12px; font-weight: bold; cursor: pointer; display: flex; align-items: center; justify-content: center;">&times;</button>
        </div>
    `).join('');
}

function executeTemplate(id) {
    const t = quickTemplates.find(x => x.id === id);
    if (t) {
        addTransaction(t.description, t.amount, t.type, t.category, t.accountId);
    }
}

function deleteTemplate(id) {
    quickTemplates = quickTemplates.filter(t => t.id !== id);
    saveTemplates();
    renderQuickAdds();
}

function renderAll() {
    renderAccounts();
    renderAccountBalances();
    renderSavings();
    renderHomeSavings();
    renderLoans();
    renderBills();
    renderSummary();
    renderTransactionList();
    renderTransactionPreview();
    renderBudgets();
    renderHealthScore();
    renderQuickAdds();
    renderRecurring();
    renderHomeFinanceInsights();
    if (document.getElementById('tab-calendar')?.classList.contains('active')) renderCalendar();
    if (document.getElementById('tab-emergency')?.classList.contains('active')) renderEmergencyFund();
    if (document.getElementById('tab-subscriptions')?.classList.contains('active')) renderSubscriptions();
    recordNetWorthSnapshot();
    updateBillBadge();
    if (document.getElementById('tab-charts').classList.contains('active')) renderCharts();
    if (document.getElementById('tab-budget').classList.contains('active')) renderBudgetChart();
}

function updateBillBadge() {
    const today = new Date(), future = new Date(today);
    future.setDate(today.getDate() + 3);
    const upcoming = bills.filter(b => !b.paid && new Date(b.dueDate + 'T00:00:00') >= today && new Date(b.dueDate + 'T00:00:00') <= future);
    const badge = document.getElementById('more-badge');
    if (badge) {
        if (upcoming.length > 0) {
            badge.textContent = upcoming.length;
            badge.style.display = 'flex';
            if (notificationsEnabled && Notification.permission === 'granted') {
                new Notification('SentiMo Reminder', { body: `You have ${upcoming.length} bill(s) due within 3 days.` });
            }
        } else {
            badge.style.display = 'none';
        }
    }
}

// ---------- Backup & Restore ----------
function getBackupPayload() {
    return {
        backupVersion: 3,
        app: 'MyBudget Finance',
        exportedAt: new Date().toISOString(),
        accounts, transactions, budgets, savings, savingsChallenge,
        loans, bills, netWorthHistory, recurringTx, customCategories, quickTemplates,
        calendarEvents, subscriptions, emergencyFund, budgetRollover,
        settings: {
            isDarkMode, transparency, currentPalette, fontSize, density, notificationsEnabled
        }
    };
}

function backupData() {
    try {
        const data = getBackupPayload();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sentimo-backup-v${data.backupVersion}-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('Complete backup downloaded!', 'success');
    } catch (error) {
        console.error('Backup failed:', error);
        showToast('Backup failed. Check available device storage.', 'error');
    }
}

function validateBackupData(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid backup file.');
    if (!Array.isArray(data.accounts) || !Array.isArray(data.transactions)) {
        throw new Error('Backup must contain valid accounts and transactions.');
    }
    const arrayKeys = ['savings', 'loans', 'bills', 'netWorthHistory', 'recurringTx', 'customCategories', 'quickTemplates', 'calendarEvents', 'subscriptions'];
    for (const key of arrayKeys) {
        if (data[key] !== undefined && !Array.isArray(data[key])) throw new Error(`Invalid ${key} data in backup.`);
    }
    if (data.budgets !== undefined && (!data.budgets || typeof data.budgets !== 'object' || Array.isArray(data.budgets))) {
        throw new Error('Invalid budgets data in backup.');
    }
    if (data.savingsChallenge !== undefined && data.savingsChallenge !== null &&
        (typeof data.savingsChallenge !== 'object' || Array.isArray(data.savingsChallenge))) {
        throw new Error('Invalid savings challenge data in backup.');
    }
    if (data.emergencyFund !== undefined && (!data.emergencyFund || typeof data.emergencyFund !== 'object' || Array.isArray(data.emergencyFund))) throw new Error('Invalid emergency fund data in backup.');
    if (data.budgetRollover !== undefined && typeof data.budgetRollover !== 'boolean') throw new Error('Invalid budget rollover setting in backup.');
    if (data.settings !== undefined && (!data.settings || typeof data.settings !== 'object' || Array.isArray(data.settings))) {
        throw new Error('Invalid settings in backup.');
    }
    return true;
}

function createPreRestoreRecoverySnapshot() {
    try {
        const snapshot = getBackupPayload();
        localStorage.setItem('mb_pre_restore_recovery', JSON.stringify(snapshot));
        return true;
    } catch (error) {
        console.warn('Could not create pre-restore recovery snapshot:', error);
        return false;
    }
}

function exportCSV() {
    if (!transactions.length) return showToast('No transactions to export.', 'warning');
    
    const headers = ['Date', 'Description', 'Type', 'Category', 'Amount', 'Account'];
    const rows = transactions.map(t => {
        const acc = accounts.find(a => a.id === t.accountId);
        return [
            new Date(t.date).toLocaleDateString(),
            `"${t.description.replace(/"/g, '""')}"`,
            t.type,
            t.category,
            t.amount,
            `"${acc ? acc.name : 'Unknown'}"`
        ].join(',');
    });
    
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `sentimo-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    showToast('CSV exported successfully!', 'success');
}

function clearAllData() {
    const confirm1 = confirm("Are you sure you want to delete ALL data? This cannot be undone.");
    if (confirm1) {
        const confirm2 = confirm("FINAL WARNING: This will permanently delete all your accounts, transactions, and settings. Are you absolutely sure?");
        if (confirm2) {
            localStorage.clear();
            location.reload();
        }
    }
}

function restoreData(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            validateBackupData(data);
            if (!confirm('Restore this backup and replace the matching SentiMo records? A recovery snapshot of your current data will be saved first.')) return;

            createPreRestoreRecoverySnapshot();

            // Required records come from the backup. Optional records absent in older backups
            // remain untouched, preventing legacy restores from erasing newer app data.
            accounts = data.accounts;
            transactions = data.transactions;
            if (data.budgets !== undefined) budgets = data.budgets;
            if (data.savings !== undefined) savings = data.savings;
            if (data.savingsChallenge !== undefined) savingsChallenge = data.savingsChallenge;
            if (data.loans !== undefined) loans = data.loans;
            if (data.bills !== undefined) bills = data.bills;
            if (data.netWorthHistory !== undefined) netWorthHistory = data.netWorthHistory;
            if (data.recurringTx !== undefined) recurringTx = data.recurringTx;
            if (data.customCategories !== undefined) customCategories = data.customCategories;
            if (data.quickTemplates !== undefined) quickTemplates = data.quickTemplates;
            if (data.calendarEvents !== undefined) calendarEvents = data.calendarEvents;
            if (data.subscriptions !== undefined) subscriptions = data.subscriptions;
            if (data.emergencyFund !== undefined && data.emergencyFund && typeof data.emergencyFund === 'object' && !Array.isArray(data.emergencyFund)) emergencyFund = data.emergencyFund;
            if (typeof data.budgetRollover === 'boolean') budgetRollover = data.budgetRollover;

            const settings = data.settings || {};
            if (typeof settings.isDarkMode === 'boolean') isDarkMode = settings.isDarkMode;
            if (Number.isFinite(Number(settings.transparency))) transparency = Number(settings.transparency);
            if (typeof settings.currentPalette === 'string' && settings.currentPalette) currentPalette = settings.currentPalette;
            if (typeof settings.fontSize === 'string') fontSize = settings.fontSize;
            if (typeof settings.density === 'string') density = settings.density;
            if (typeof settings.notificationsEnabled === 'boolean') notificationsEnabled = settings.notificationsEnabled;

            // The app PIN is deliberately not exported or imported in plaintext.
            saveAccounts(); saveTransactions(); saveBudgets(); saveSavings(); saveSavingsChallenge();
            saveLoans(); saveBills(); saveNetWorthHistory(); saveRecurring(); saveCustomCategories(); saveTemplates(); saveCalendarEvents(); saveSubscriptions(); saveEmergencyFund(); saveBudgetRollover();
            saveTheme(); saveTransparency(); savePalette(); saveFontSize(); saveDensity(); saveNotifications();
            applyTheme(); renderAll();
            showToast('Backup restored successfully. Your app PIN was preserved.', 'success');
        } catch (err) {
            console.error('Restore failed:', err);
            alert('Error restoring backup: ' + err.message);
        }
    };
    reader.onerror = () => alert('Unable to read the selected backup file.');
    reader.readAsText(file);
}

// ---------- Modal Handlers ----------
function openTransactionModal(editId = null) {
    document.getElementById('transaction-modal').classList.add('open');
    const descInput = document.getElementById('modal-description');
    descInput.focus();
    document.getElementById('modal-type').value = 'expense';
    toggleTransferFields();

    // Populate dynamic categories
    const catOptions = getAllCategories().map(c => `<option value="${c}">${c}</option>`).join('');
    document.getElementById('modal-category').innerHTML = catOptions;

    // Remove old listener if it exists to avoid duplicates
    descInput.removeEventListener('input', handleAICategorization);
    // Add the new AI listener
    descInput.addEventListener('input', handleAICategorization);

    // SMART ADD Listener
    const smartInput = document.getElementById('smart-add-input');
    smartInput.value = ''; // clear it
    smartInput.onchange = async (e) => {
        const text = e.target.value.trim();
        if (!text) return;
        smartInput.style.opacity = '0.5';
        try {
            const parsed = await parseNaturalLanguage(text, accounts, getAllCategories());
            
            if (parsed.amount) document.getElementById('modal-amount').value = parsed.amount;
            if (parsed.description) document.getElementById('modal-description').value = parsed.description;
            if (parsed.type) {
                document.getElementById('modal-type').value = parsed.type;
                toggleTransferFields();
            }
            if (parsed.category) {
                addAutoCategory(parsed.category); 
                document.getElementById('modal-category').value = parsed.category;
            }
            
            if (parsed.accountName) {
                const acc = accounts.find(a => a.name.toLowerCase() === parsed.accountName.toLowerCase());
                if (acc) document.getElementById('modal-account').value = acc.id;
            }
        } catch (err) {
            console.warn('Smart Add failed:', err);
        } finally {
            smartInput.style.opacity = '1';
        }
    };
        // Pre-fill if editing
    if (editId) {
        const tx = transactions.find(t => t.id === editId);
        if (tx) {
            document.getElementById('edit-tx-id').value = tx.id;
            document.querySelector('#transaction-modal .modal-header h2').textContent = 'Edit Transaction';
            document.querySelector('#transaction-form button[type="submit"]').textContent = 'Save Changes';
            document.getElementById('modal-description').value = tx.description;
            document.getElementById('modal-amount').value = Math.abs(tx.amount);
            document.getElementById('modal-type').value = tx.type;
            document.getElementById('modal-account').value = tx.accountId;
            document.getElementById('modal-category').value = tx.category;
            toggleTransferFields();
        }
    } else {
        document.getElementById('edit-tx-id').value = '';
        document.querySelector('#transaction-modal .modal-header h2').textContent = 'Add Transaction';
        document.querySelector('#transaction-form button[type="submit"]').textContent = 'Add Transaction';
    }
}
function editAccount(id) {
    const acc = accounts.find(a => a.id === id);
    if (!acc) return;
    openFormModal('account');
    document.getElementById('form-modal-title').textContent = 'Edit Account';
    document.getElementById('gf-name').value = acc.name;
    document.getElementById('gf-edit-id').value = acc.id;
}
// The AI Debounce Function
function handleAICategorization(e) {
    const desc = e.target.value.trim();
    if (desc.length < 3) return; // Wait until there are at least 3 characters

    clearTimeout(window._aiTimer);
    window._aiTimer = setTimeout(async () => {
        const catSelect = document.getElementById('modal-category');
        if (!catSelect) return;
        
        try {
            // Optional: You could change the select visually to show loading here
            const aiCategory = await categorizeTransaction(desc, getAllCategories());
            if (aiCategory) {
                addAutoCategory(aiCategory); 
                catSelect.value = aiCategory;
                console.log(`AI categorized "${desc}" as: ${aiCategory}`);
            }
        } catch (err) {
            console.warn('AI categorization skipped:', err.message);
        }
    }, 800); // Wait 800ms after user stops typing
}

function closeTransactionModal() {
    document.getElementById('transaction-modal').classList.remove('open');
    document.getElementById('transaction-form').reset();
}

function toggleTransferFields() {
    const isTransfer = document.getElementById('modal-type').value === 'transfer';
    document.getElementById('transfer-fields').style.display = isTransfer ? 'block' : 'none';
    document.getElementById('modal-account').style.display = isTransfer ? 'none' : 'block';
}

// ---------- Settings Logic ----------
const PALETTES = [
    { id: 'default',  name: 'Default',  swatch: '#007AFF' },
    { id: 'rose',     name: 'Rose',     swatch: '#FF2D55' },
    { id: 'lavender', name: 'Lavender', swatch: '#AF52DE' },
    { id: 'ocean',    name: 'Ocean',    swatch: '#30B0C7' },
    { id: 'forest',   name: 'Forest',   swatch: '#34C759' },
    { id: 'sunset',   name: 'Sunset',   swatch: '#FF9500' },
    { id: 'cherry',   name: 'Cherry',   swatch: '#FF3B30' },
    { id: 'slate',    name: 'Slate',    swatch: '#8E8E93' }
];

function generatePaletteButtons() {
    const container = document.getElementById('palette-grid');
    if (!container) return;
    container.innerHTML = PALETTES.map(p => `<button class="palette-btn" data-palette="${p.id}"><span class="palette-swatch" style="background: ${p.swatch};"></span>${p.name}</button>`).join('');
    container.querySelectorAll('.palette-btn').forEach(btn => {
        btn.addEventListener('click', () => setPalette(btn.dataset.palette));
    });
}

// ---------- Event Listeners ----------
// New finance tools

document.getElementById('theme-toggle').addEventListener('click', () => {
    isDarkMode = !isDarkMode; saveTheme(); applyTheme();
    if (activeTab === 'charts') setTimeout(renderCharts, 50);
    if (activeTab === 'budget') setTimeout(renderBudgetChart, 50);
});

document.querySelectorAll('.nav-item').forEach(item => { item.addEventListener('click', () => switchTab(item.dataset.tab, item.dataset.tab)); });
document.querySelectorAll('.more-item').forEach(item => { item.addEventListener('click', () => switchTab(item.dataset.tabTarget, 'more')); });
document.querySelectorAll('.feature-shortcut').forEach(item=>item.addEventListener('click',()=>switchTab(item.dataset.tabTarget,'more')));
document.getElementById('open-finance-coach')?.addEventListener('click',openFinanceCoach);
document.getElementById('calendar-add-event')?.addEventListener('click',addCalendarEvent);
document.getElementById('calendar-month')?.addEventListener('change',renderCalendar);
document.getElementById('save-emergency-settings')?.addEventListener('click',saveEmergencyFundFromForm);
document.getElementById('subscription-add')?.addEventListener('click',addSubscription);
document.getElementById('subscriptions-list')?.addEventListener('click',e=>{const toggle=e.target.closest('[data-sub-toggle]'), del=e.target.closest('[data-sub-delete]');if(toggle){const item=subscriptions.find(s=>s.id===toggle.dataset.subToggle);if(item){item.active=item.active===false;saveSubscriptions();renderSubscriptions();}}if(del){subscriptions=subscriptions.filter(s=>s.id!==del.dataset.subDelete);saveSubscriptions();renderSubscriptions();}});
document.getElementById('budget-rollover-toggle')?.addEventListener('change',e=>{budgetRollover=e.target.checked;saveBudgetRollover();renderBudgets();});
document.querySelectorAll('[data-budget-view]').forEach(btn=>btn.addEventListener('click',()=>{budgetView=btn.dataset.budgetView;document.querySelectorAll('[data-budget-view]').forEach(b=>b.classList.toggle('active',b===btn));renderBudgets();renderBudgetChart();}));
document.getElementById('apply-smart-budgets')?.addEventListener('click',runSmartBudgetGenerator);
document.getElementById('generate-ai-budget')?.addEventListener('click',generateAIBudget);

document.getElementById('back-btn').addEventListener('click', () => switchTab('more', 'more'));
document.getElementById('home-savings-open')?.addEventListener('click',()=>switchTab('savings','savings'));
document.getElementById('savings-add-goal')?.addEventListener('click',()=>openFormModal('savings'));
document.getElementById('challenge-start')?.addEventListener('click',startSavingsChallenge);
document.getElementById('challenge-goal-select')?.addEventListener('change',renderSavingsChallenge);
document.getElementById('challenge-days')?.addEventListener('click',event=>{const dayButton=event.target.closest('[data-challenge-day]');if(dayButton&&!dayButton.disabled)toggleSavingsChallengeDay(Number(dayButton.dataset.challengeDay));});

document.getElementById('header-add-btn').addEventListener('click', () => {
    if (activeTab === 'transactions') openTransactionModal();
    else if (activeTab === 'accounts') openFormModal('account');
    else if (activeTab === 'savings') openFormModal('savings');
    else if (activeTab === 'loans') openFormModal('loan');
    else if (activeTab === 'bills') openFormModal('bill');
    else if (activeTab === 'budget') openFormModal('budget');
    else if (activeTab === 'calendar') addCalendarEvent();
    else if (activeTab === 'subscriptions') addSubscription();
});

document.getElementById('fab-add-transaction').addEventListener('click', openTransactionModal);
document.getElementById('open-modal-btn').addEventListener('click', openTransactionModal);
document.getElementById('close-modal').addEventListener('click', closeTransactionModal);

document.getElementById('save-template-btn').addEventListener('click', (e) => {
    e.preventDefault();
    const desc = document.getElementById('modal-description').value.trim();
    const amount = parseFloat(document.getElementById('modal-amount').value);
    const type = document.getElementById('modal-type').value;
    const cat = document.getElementById('modal-category').value;
    const accId = document.getElementById('modal-account').value;

    if (!desc || isNaN(amount)) return showToast('Enter a description and amount first', 'warning');

    quickTemplates.push({ id: 'temp' + Date.now(), description: desc, amount, type, category: cat, accountId: accId });
    saveTemplates();
    renderQuickAdds();
    showToast('Template saved!', 'success');
    document.getElementById('transaction-modal').classList.remove('open');
});
document.getElementById('modal-type').addEventListener('change', toggleTransferFields);
document.getElementById('transaction-modal').addEventListener('click', (e) => { if (e.target === document.getElementById('transaction-modal')) closeTransactionModal(); });

document.getElementById('transaction-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const desc = document.getElementById('modal-description').value.trim();
    const amount = parseFloat(document.getElementById('modal-amount').value);
    const type = document.getElementById('modal-type').value;
    if (!desc || isNaN(amount) || amount <= 0) return alert('Valid description and amount required.');
    
    if (type === 'transfer') {
        const from = document.getElementById('transfer-from-account').value;
        const to = document.getElementById('transfer-to-account').value;
        if (from === to) return alert('Accounts must be different.');
        addTransaction(desc, amount, type, 'Transfer', from, to);
    } else {
        const cat = document.getElementById('modal-category').value;
        const accId = document.getElementById('modal-account').value;
        
        const editId = document.getElementById('edit-tx-id')?.value;
        if (editId) {
            const oldTx = transactions.find(t => t.id == editId);
            if (oldTx) {
                // Revert old balance
                const oldAcc = accounts.find(a => a.id === oldTx.accountId);
                if (oldAcc) oldAcc.balance -= oldTx.amount;
                
                // Apply new details
                oldTx.description = desc;
                oldTx.amount = type === 'income' ? Math.abs(amount) : -Math.abs(amount);
                oldTx.type = type;
                oldTx.category = cat;
                oldTx.accountId = accId;
                
                // Apply new balance
                const newAcc = accounts.find(a => a.id === accId);
                if (newAcc) newAcc.balance += oldTx.amount;
                
                saveTransactions(); saveAccounts(); renderAll();
                showToast('Transaction updated!', 'success');
            }
        } else {
            addTransaction(desc, amount, type, cat, accId);

            if (document.getElementById('modal-recurring').checked) {
                const nextM = new Date();
                nextM.setMonth(nextM.getMonth() + 1);
                recurringTx.push({ 
                    id: 'rec' + Date.now(), description: desc, amount, type, 
                    category: cat, accountId: accId, nextDate: nextM.toISOString() 
                });
                saveRecurring();
                showToast('Recurring transaction saved!', 'success');
            }
        }
    }
    closeTransactionModal();
});

document.getElementById('close-form-modal').addEventListener('click', closeFormModal);
document.getElementById('form-modal').addEventListener('click', (e) => { if (e.target === document.getElementById('form-modal')) closeFormModal(); });
document.getElementById('generic-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (currentFormType === 'account') {
        const editId = document.getElementById('gf-edit-id')?.value;
        const name = document.getElementById('gf-name').value.trim();
        if (editId) {
            const acc = accounts.find(a => a.id === editId);
            if (acc) acc.name = name;
            saveAccounts(); renderAll(); showToast('Account updated', 'success');
        } else {
            addAccount(name);
        }
    }
    else if (currentFormType === 'savings') addSavingsGoal(document.getElementById('gf-name').value.trim(),parseFloat(document.getElementById('gf-target').value),parseFloat(document.getElementById('gf-current').value)||0,document.getElementById('gf-account').value,document.getElementById('gf-target-date')?.value||'');
    else if (currentFormType === 'loan') addLoan(document.getElementById('gf-name').value.trim(), parseFloat(document.getElementById('gf-amount').value), document.getElementById('gf-type').value, document.getElementById('gf-account').value);
    else if (currentFormType === 'bill') addBill(document.getElementById('gf-name').value.trim(), parseFloat(document.getElementById('gf-amount').value), document.getElementById('gf-due-date').value);
    else if (currentFormType === 'budget') setBudget(document.getElementById('gf-category').value, parseFloat(document.getElementById('gf-amount').value));
    closeFormModal();
});

document.getElementById('search-transactions').addEventListener('input', (e) => { searchQuery = e.target.value; renderTransactionList(); });
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active'); currentFilter = btn.dataset.filter; renderTransactionList();
    });
});

document.getElementById('font-size-select').addEventListener('change', (e) => setFontSize(e.target.value));
document.getElementById('density-select').addEventListener('change', (e) => setDensity(e.target.value));
document.getElementById('enable-notifications-btn').addEventListener('click', async () => {
    if (!('Notification' in window)) return alert('Notifications unsupported.');
    if (Notification.permission === 'granted') {
        notificationsEnabled = !notificationsEnabled; saveNotifications(); applyTheme();
    } else {
        const perm = await Notification.requestPermission();
        if (perm === 'granted') { notificationsEnabled = true; saveNotifications(); applyTheme(); }
    }
});

document.getElementById('backup-data-btn').addEventListener('click', backupData);
document.getElementById('export-csv-btn').addEventListener('click', exportCSV);
document.getElementById('restore-data-btn').addEventListener('click', () => document.getElementById('restore-file-input').click());
document.getElementById('restore-file-input').addEventListener('change', (e) => { if (e.target.files[0]) restoreData(e.target.files[0]); e.target.value = ''; });
document.getElementById('clear-data-btn').addEventListener('click', clearAllData);

// Custom Categories
document.getElementById('add-category-btn').addEventListener('click', () => {
    const input = document.getElementById('new-category-input');
    const val = input.value.trim();
    if (val && !getAllCategories().includes(val)) {
        customCategories.push(val);
        saveCustomCategories();
        renderCustomCategories();
        input.value = '';
        showToast('Category added', 'success');
    }
});

// Debt Calculator
document.getElementById('calc-debt-btn').addEventListener('click', calculateDebtPayoff);

// AI Cleanup
document.getElementById('ai-cleanup-btn').addEventListener('click', async function() {
    const btn = this;
    const statusEl = document.getElementById('cleanup-status');
    
    // Find transactions with 'Other' or missing category
    const uncategorized = transactions.filter(t => !t.category || t.category === 'Other');
    
    if (uncategorized.length === 0) {
        statusEl.textContent = "All transactions are already neatly categorized!";
        return;
    }

    btn.disabled = true;
    btn.innerHTML = '⏳ Processing...';
    let updated = 0;

    for (let i = 0; i < uncategorized.length; i++) {
        const tx = uncategorized[i];
        statusEl.textContent = `Analyzing ${i + 1} of ${uncategorized.length}...`;
        try {
            const newCat = await categorizeTransaction(tx.description, getAllCategories());
            if (newCat && newCat !== 'Other') {
                addAutoCategory(newCat); 
                tx.category = newCat;
                updated++;
            }
        } catch (err) {
            console.warn("Failed to categorize:", tx.description);
        }
        // 500ms delay to avoid spamming the AI API
        await new Promise(r => setTimeout(r, 500)); 
    }

    saveTransactions();
    renderAll();
    
    btn.innerHTML = `${iconSvg('sparkles')} AI Cleanup: Auto-categorize transactions`;
    btn.disabled = false;
    statusEl.textContent = `Successfully categorized ${updated} transactions!`;
    showToast(`AI Cleanup complete: ${updated} updated`, 'success');
});

// Receipt Scanning
document.getElementById('scan-receipt-btn').addEventListener('click', () => document.getElementById('receipt-file-input').click());
document.getElementById('receipt-file-input').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = async (ev) => {
        const base64String = ev.target.result.split(',')[1];
        const btn = document.getElementById('scan-receipt-btn');
        btn.textContent = '⏳ Scanning...';
        
        try {
            const parsed = await parseReceiptImage(base64String);
            if (parsed.amount) document.getElementById('modal-amount').value = parsed.amount;
            if (parsed.description) document.getElementById('modal-description').value = parsed.description;
            if (parsed.category) document.getElementById('modal-category').value = parsed.category;
            document.getElementById('modal-type').value = 'expense';
            toggleTransferFields();
            showToast('Receipt scanned!', 'success');
        } catch (err) {
            showToast('Failed to read receipt', 'warning');
        } finally {
            btn.innerHTML = `${iconSvg('camera')} Scan Receipt`;
            e.target.value = '';
        }
    };
    reader.readAsDataURL(file);
});

setInterval(() => { const now = new Date().toDateString(); if (now !== lastKnownDate) { lastKnownDate = now; renderAll(); } }, 60000);

// ---------- Offline/Online Listeners ----------
window.addEventListener('online', () => showToast('You are back online', 'success'));
window.addEventListener('offline', () => showToast('You are offline. App will continue to work.', 'warning'));

// ---------- AI Chat Assistant ----------
// 1. JS does the math for predictions
function calculateCashFlowForecast() {
    const totalBal = accounts.reduce((sum, acc) => sum + acc.balance + getSavingsTotalForAccount(acc.id), 0);
    
    // Get unpaid bills for the rest of this month
    const today = new Date();
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    const upcomingBillsTotal = bills
        .filter(b => !b.paid && new Date(b.dueDate) >= today && new Date(b.dueDate) <= endOfMonth)
        .reduce((sum, b) => sum + b.amount, 0);

    // Calculate average daily spending this month
    const { expense } = getMonthlyIncomeExpense();
    const daysPassed = today.getDate();
    const avgDailySpend = daysPassed > 0 ? (expense / daysPassed) : 0;

    // Days left in month
    const daysLeft = endOfMonth.getDate() - today.getDate();
    
    // Projected low point: Balance - Bills - (Daily Spend * Days Left)
    const projectedLow = totalBal - upcomingBillsTotal - (avgDailySpend * daysLeft);
    
    // Safe to spend per day
    const safeToSpendDaily = daysLeft > 0 ? Math.max(0, (totalBal - upcomingBillsTotal) / daysLeft) : 0;

    return {
        projectedLowBalance: projectedLow,
        safeToSpendPerDay: safeToSpendDaily,
        upcomingBillsTotal: upcomingBillsTotal,
        avgDailySpend: avgDailySpend
    };
}

// Format AI text with colors, bold, and line breaks
function formatAIText(text) {
    if (!text) return '';
    let formatted = text;
    
    // Convert Bold
    formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong style="color: var(--text-primary); font-weight: 600;">$1</strong>');
    
    // Convert [green]text[/green]
    formatted = formatted.replace(/\[green\](.*?)\[\/green\]/g, '<span style="color: var(--income-color); font-weight: 600;">$1</span>');
    
    // Convert [red]text[/red]
    formatted = formatted.replace(/\[red\](.*?)\[\/red\]/g, '<span style="color: var(--expense-color); font-weight: 600;">$1</span>');
    
    // Convert [blue]text[/blue] (in case the AI uses it)
    formatted = formatted.replace(/\[blue\](.*?)\[\/blue\]/g, '<span style="color: var(--accent); font-weight: 600;">$1</span>');
    
    // Convert Line Breaks
    formatted = formatted.replace(/\n/g, '<br>');
    
    return formatted;
}

// 2. Feed the math to the AI Chat
function generateFinancialContext() {
    const totalBal = accounts.reduce((sum, acc) => sum + acc.balance + getSavingsTotalForAccount(acc.id), 0);
    const { income, expense } = getMonthlyIncomeExpense();
    const spending = getCategorySpending(getMonthKey());
    
    return {
        totalBalance: totalBal,
        netWorth: getNetWorth(),
        currentMonth: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        monthlyHistory: getMonthlyHistory(),
        monthlyIncome: income,
        monthlyExpense: expense,
        spendingByCategory: spending,
        activeBills: bills.filter(b => !b.paid).map(b => ({ name: b.name, amount: b.amount })),
        // ADD THE PREDICTIONS HERE
        forecast: calculateCashFlowForecast() 
    };
}

// Income and expense totals for every month that has transactions
function getMonthlyHistory() {
    const months = {};
    transactions.forEach(t => {
        const key = getMonthKeyFromTransaction(t);
        if (!key || (t.type !== 'income' && t.type !== 'expense')) return;
        const name = new Date(t.date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        months[key] = months[key] || { month: name, income: 0, expense: 0 };
        months[key][t.type] = Math.round((months[key][t.type] + Math.abs(t.amount)) * 100) / 100;
    });
    return Object.keys(months).sort().map(k => months[k]);
}

function setupChat() {
    const chatModal = document.getElementById('chat-modal');
    const chatInput = document.getElementById('chat-input');
    const chatMessages = document.getElementById('chat-messages');
    
    document.getElementById('chat-toggle-btn').onclick = () => chatModal.classList.add('open');
    document.getElementById('close-chat-modal').onclick = () => chatModal.classList.remove('open');

    const sendMessage = async () => {
        const text = chatInput.value.trim();
        if (!text) return;
        chatInput.value = '';
        
        chatMessages.innerHTML += `<div style="background: var(--accent); color: white; padding: 10px 14px; border-radius: 12px; border-bottom-right-radius: 2px; align-self: flex-end; max-width: 85%; font-size: 15px;">${text}</div>`;
        chatMessages.scrollTop = chatMessages.scrollHeight;

        const loadingId = 'loading-' + Date.now();
        chatMessages.innerHTML += `<div id="${loadingId}" class="chat-typing" aria-label="Thinking"><span></span><span></span><span></span></div>`;
        chatMessages.scrollTop = chatMessages.scrollHeight;

        try {
            const lowerText = text.toLowerCase();
            // Check if user is trying to add a transaction via chat
            if (lowerText.startsWith('add ') || lowerText.includes('spent ') || lowerText.includes('bought ') || lowerText.includes('paid ') || lowerText.includes('received ')) {
                const parsed = await parseNaturalLanguage(text, accounts, getAllCategories());
                if (parsed && parsed.amount && parsed.description) {
                    let accId = accounts[0]?.id;
                    if (parsed.accountName) {
                        const found = accounts.find(a => a.name.toLowerCase() === parsed.accountName.toLowerCase());
                        if (found) accId = found.id;
                    }
                    if (accId) {
                        if (parsed.category) addAutoCategory(parsed.category); // <-- ADD THIS LINE
                        addTransaction(parsed.description, parsed.amount, parsed.type || 'expense', parsed.category || 'Other', accId);
                        document.getElementById(loadingId).remove();
                        chatMessages.innerHTML += `<div style="background: var(--income-bg); color: var(--text-primary); padding: 12px 16px; border-radius: 16px; border-bottom-left-radius: 2px; align-self: flex-start; max-width: 85%; font-size: 15px; line-height: 1.5; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">${iconSvg('check')} Transaction added: <strong>${parsed.description}</strong> for ₱${parsed.amount} (${parsed.category || 'Other'}).</div>`;
                        chatMessages.scrollTop = chatMessages.scrollHeight;
                        return;
                    }
                }
            }

            const context = generateFinancialContext();
            const response = await askBudgetQuestion(text, context);
            document.getElementById(loadingId).remove();
            const formattedResponse = formatAIText(response.text);
            chatMessages.innerHTML += `<div style="background: var(--fill-3); padding: 12px 16px; border-radius: 16px; border-bottom-left-radius: 2px; align-self: flex-start; max-width: 85%; font-size: 15px; line-height: 1.5; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">${formattedResponse}</div>`;
            chatMessages.scrollTop = chatMessages.scrollHeight;
        } catch (err) {
            document.getElementById(loadingId)?.remove();
            chatMessages.innerHTML += `<div style="color: var(--expense-color); font-size: 13px; align-self: flex-start; padding: 4px;">Error: ${err.message}</div>`;
        }
    };

    document.getElementById('chat-send-btn').onclick = sendMessage;
    chatInput.onkeypress = (e) => { if (e.key === 'Enter') sendMessage(); };
}

// ---------- Security, Filters & Lock ----------
function checkLockScreen() {
    if (appPin) {
        document.getElementById('lock-screen').style.display = 'flex';
        document.getElementById('unlock-pin-input').focus();
    }
}

function setupSecurity() {
    const setupInput = document.getElementById('setup-pin-input');
    const unlockInput = document.getElementById('unlock-pin-input');
    const pinError = document.getElementById('pin-error');

    document.getElementById('save-pin-btn').onclick = () => {
        const pin = setupInput.value.trim();
        if (pin.length === 4 && !isNaN(pin)) {
            appPin = pin;
            localStorage.setItem('mb_pin', appPin);
            showToast('PIN successfully set!', 'success');
            setupInput.value = '';
        } else {
            alert('Please enter exactly 4 numbers.');
        }
    };

    document.getElementById('remove-pin-btn').onclick = () => {
        if (confirm('Are you sure you want to remove the PIN lock?')) {
            appPin = null;
            localStorage.removeItem('mb_pin');
            showToast('PIN removed', 'success');
        }
    };

    document.getElementById('unlock-btn').onclick = () => {
        if (unlockInput.value === appPin) {
            document.getElementById('lock-screen').style.display = 'none';
            unlockInput.value = '';
            pinError.style.display = 'none';
        } else {
            pinError.style.display = 'block';
            unlockInput.value = '';
        }
    };
}

function setupFilters() {
    const modal = document.getElementById('filter-modal');
    document.getElementById('open-filter-btn').onclick = () => {
        const cats = getAllCategories();
        document.getElementById('filter-category').innerHTML = '<option value="all">All Categories</option>' + cats.map(c => `<option value="${c}">${c}</option>`).join('');
        document.getElementById('filter-account').innerHTML = '<option value="all">All Accounts</option>' + accounts.map(a => `<option value="${a.id}">${a.name}</option>`).join('');
        
        document.getElementById('filter-start-date').value = advFilters.start;
        document.getElementById('filter-end-date').value = advFilters.end;
        document.getElementById('filter-category').value = advFilters.category;
        document.getElementById('filter-account').value = advFilters.account;
        
        modal.classList.add('open');
    };

    document.getElementById('close-filter-modal').onclick = () => modal.classList.remove('open');
    
    document.getElementById('apply-filter-btn').onclick = () => {
        advFilters.start = document.getElementById('filter-start-date').value;
        advFilters.end = document.getElementById('filter-end-date').value;
        advFilters.category = document.getElementById('filter-category').value;
        advFilters.account = document.getElementById('filter-account').value;
        modal.classList.remove('open');
        renderTransactionList();
    };

    document.getElementById('clear-filter-btn').onclick = () => {
        advFilters = { start: '', end: '', category: 'all', account: 'all' };
        document.getElementById('filter-start-date').value = '';
        document.getElementById('filter-end-date').value = '';
        document.getElementById('filter-category').value = 'all';
        document.getElementById('filter-account').value = 'all';
        renderTransactionList();
        modal.classList.remove('open');
    };
}

// ---------- Initialize & Service Worker ----------
function initialize() {
    renderCustomCategories();
    
    // --- PWA INSTALL LOGIC ---
    let deferredPrompt;
    const pwaBanner = document.getElementById('pwa-install-banner');
    const installBtn = document.getElementById('install-pwa-btn');
    const pwaInstructions = document.getElementById('pwa-instructions');

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        installBtn.style.display = 'block';
        if (!localStorage.getItem('mb_pwa_dismissed')) pwaBanner.style.display = 'block';
    });

    if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone) {
        // Already installed, do nothing
    } else if (!localStorage.getItem('mb_pwa_dismissed')) {
        // Detect iOS
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        if (isIOS) {
            pwaInstructions.style.display = 'block';
            setTimeout(() => { pwaBanner.style.display = 'block'; }, 3000);
        }
    }

    document.getElementById('close-pwa-banner').addEventListener('click', () => {
        pwaBanner.style.display = 'none';
        localStorage.setItem('mb_pwa_dismissed', 'true');
    });

    installBtn.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') pwaBanner.style.display = 'none';
        deferredPrompt = null;
    });
    // -------------------------
    
    const digestBtn = document.getElementById('generate-digest-btn');
    if (digestBtn) {
        digestBtn.addEventListener('click', async (e) => {
            const btn = e.target;
            const origText = btn.innerHTML;
            btn.innerHTML = '⏳ Generating...';
            btn.disabled = true;
            
            try {
                const context = generateFinancialContext();
                const prompt = `Provide a short, motivating monthly financial digest based on this data. Highlight the biggest expense category, how much was saved, and give one actionable tip. Use the same formatting rules (₱, bold, [green], [red]).`;
                const response = await askBudgetQuestion(prompt, context);
                
                document.getElementById('chat-modal').classList.add('open');
                const chatMessages = document.getElementById('chat-messages');
                chatMessages.innerHTML += `<div style="background: var(--fill-3); padding: 12px 16px; border-radius: 16px; border-bottom-left-radius: 2px; align-self: flex-start; max-width: 85%; font-size: 15px; line-height: 1.5; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">${formatAIText(response.text)}</div>`;
                chatMessages.scrollTop = chatMessages.scrollHeight;
            } catch (err) {
                showToast('Failed to generate digest: ' + err.message, 'warning');
            } finally {
                btn.innerHTML = origText;
                btn.disabled = false;
            }
        });
    }
    
    // Show Debt Calculator if there are borrowed loans
    if (loans.some(l => l.type === 'borrowed' && (l.amount - (l.paid||0)) > 0)) {
        document.getElementById('debt-calculator-section').style.display = 'block';
    }
    generatePaletteButtons();
    applyTheme();
    renderAll();
    switchTab('home', 'home');
    
    if (document.getElementById('tab-charts').classList.contains('active')) renderCharts();
    if (document.getElementById('tab-budget').classList.contains('active')) renderBudgetChart();
    updateBillBadge();
    renderHomeFinanceInsights();
    checkUpcomingReminders();

    // ADD THIS LINE TO INITIALIZE CHAT
    setupChat();
    
    setupSecurity();
    checkLockScreen();
    processRecurringTransactions();
    setupFilters();

    // Auto-lock on 2 minutes of inactivity
    let inactivityTimer;
    window.resetInactivityTimer = function() {
        clearTimeout(inactivityTimer);
        if (appPin && document.getElementById('lock-screen').style.display !== 'flex') {
            inactivityTimer = setTimeout(() => {
                checkLockScreen();
            }, 120000); // 2 minutes
        }
    };
    ['mousemove', 'keydown', 'touchstart', 'click'].forEach(evt => document.addEventListener(evt, window.resetInactivityTimer));
    window.resetInactivityTimer();

    // Anomaly Detection Logic
    function checkForAnomalies() {
        const banner = document.getElementById('anomaly-banner');
        if (!banner || localStorage.getItem('mb_anomaly_dismissed') === new Date().toDateString()) return;

        const today = new Date();
        const last7Days = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        
        // Calculate avg daily spend this month (excluding last 7 days)
        const monthKey = getMonthKey();
        let monthlyExpense = 0;
        let daysPassed = Math.max(1, today.getDate() - 7); 

        transactions.forEach(t => {
            const d = new Date(t.date);
            if (t.type === 'expense' && getMonthKeyFromTransaction(t) === monthKey && d < last7Days) {
                monthlyExpense += Math.abs(t.amount);
            }
        });

        const avgDaily = monthlyExpense / daysPassed;
        const avgWeekly = avgDaily * 7;

        // Calculate last 7 days spending
        let recentExpense = 0;
        const catSpend = {};
        transactions.forEach(t => {
            const d = new Date(t.date);
            if (t.type === 'expense' && d >= last7Days && d <= today) {
                const amt = Math.abs(t.amount);
                recentExpense += amt;
                catSpend[t.category || 'Other'] = (catSpend[t.category || 'Other'] || 0) + amt;
            }
        });

        // Only trigger if the baseline is significant (> ₱500) and recent is 40% higher
        if (avgWeekly > 500 && recentExpense > avgWeekly * 1.4) {
            let topCat = 'Overall';
            let topCatAmt = 0;
            Object.entries(catSpend).forEach(([k, v]) => {
                if (v > topCatAmt) { topCatAmt = v; topCat = k; }
            });

            const pctHigher = Math.round(((recentExpense - avgWeekly) / avgWeekly) * 100);
            const text = document.getElementById('anomaly-text');
            text.innerHTML = `<strong>${formatCurrency(recentExpense)}</strong> this week, <strong>${pctHigher}%</strong> above average.`;
            const view = document.createElement('button');
            view.type = 'button';
            view.className = 'anomaly-view';
            view.textContent = `View ${topCat}`;
            view.onclick = () => {
                const search = document.getElementById('search-transactions');
                search.value = topCat;
                search.dispatchEvent(new Event('input'));
                switchTab('transactions');
            };
            text.append(document.createElement('br'), view);
            banner.style.display = 'flex';
        }
    }
    
    checkForAnomalies();
    document.getElementById('close-anomaly-btn').addEventListener('click', () => {
        document.getElementById('anomaly-banner').style.display = 'none';
        localStorage.setItem('mb_anomaly_dismissed', new Date().toDateString());
    });

    // Haptic Feedback for all clicks
    document.body.addEventListener('click', (e) => {
        if (e.target.closest('button, .btn, .nav-item, .nav-fab, .more-item, .account-item, .palette-btn, .filter-btn, .paid-btn, .delete-btn')) {
            if (navigator.vibrate) navigator.vibrate(10);
        }
    });

    // Register Service Worker for offline caching
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('service-worker.js')
                .then(reg => console.log('Service Worker registered'))
                .catch(err => console.log('Service Worker error:', err));
        });
    }
}

initialize();
// Hide the assistant button while the page is scrolling
let chatScrollTimer;
document.addEventListener('scroll', (e) => {
    if (e.target.closest && e.target.closest('.modal')) return;
    const bubble = document.getElementById('chat-toggle-btn');
    if (!bubble) return;
    bubble.classList.add('is-scrolling');
    clearTimeout(chatScrollTimer);
    chatScrollTimer = setTimeout(() => bubble.classList.remove('is-scrolling'), 700);
}, { capture: true, passive: true });
