export const calculateFinancialHealth = (profile, incomes = [], expenses = [], portfolio = [], loans = [], reminders = []) => {
    // ---------------------------------------------------------
    // FINANCIAL HEALTH ALGORITHM (0 - 100)
    // ---------------------------------------------------------

    const safeIncomes = Array.isArray(incomes) ? incomes : [];
    const safeExpenses = Array.isArray(expenses) ? expenses : [];
    const safePortfolio = Array.isArray(portfolio) ? portfolio : [];
    const safeLoans = Array.isArray(loans) ? loans : [];
    const safeReminders = Array.isArray(reminders) ? reminders : [];

    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const getYearMonth = (dateVal) => {
        if (!dateVal) return null;
        const str = String(dateVal).trim();
        const match = str.match(/^(\d{4})-(\d{2})/);
        if (match) return `${match[1]}-${match[2]}`;
        const d = new Date(str);
        if (Number.isNaN(d.getTime())) return null;
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    };

    const parseLocalDate = (dateVal) => {
        if (!dateVal) return null;
        const str = String(dateVal).trim();
        const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (match) {
            return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
        }
        const d = new Date(str);
        if (Number.isNaN(d.getTime())) return null;
        return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    };

    const allTimeIncome = safeIncomes.reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
    const allTimeExpenses = safeExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const totalDebt = safeLoans.reduce((sum, l) => sum + (Number(l.outstanding_amount || l.principal) || 0), 0);
    const totalInvested = safePortfolio.reduce(
        (sum, p) => sum + ((Number(p.quantity) || 0) * (Number(p.current_price || p.buy_price) || 0)),
        0
    );

    // 0. Check if data exists
    if (allTimeIncome === 0 && allTimeExpenses === 0 && totalInvested === 0 && totalDebt === 0) {
        return {
            score: 0,
            details: ["No financial data available. Add income, expenses, or assets to see your health score."]
        };
    }

    const details = [];
    const wantsCategories = ['Shopping', 'Entertainment', 'Travel', 'Dining Out', 'Hobby'];

    const currentMonthIncomes = safeIncomes.filter(i => getYearMonth(i.date) === currentMonthKey);
    const currentMonthExpenses = safeExpenses.filter(e => getYearMonth(e.date) === currentMonthKey);

    const currentIncomeTotal = currentMonthIncomes.reduce((s, i) => s + (Number(i.amount) || 0), 0);
    const currentExpenseTotal = currentMonthExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);

    const distinctIncomeMonths = new Set(safeIncomes.map(i => getYearMonth(i.date)).filter(Boolean));
    const distinctExpenseMonths = new Set(safeExpenses.map(e => getYearMonth(e.date)).filter(Boolean));
    const distinctAllMonths = new Set([...distinctIncomeMonths, ...distinctExpenseMonths]);
    const monthDivisor = Math.max(1, distinctAllMonths.size);

    const useCurrentMonth = currentIncomeTotal > 0 || currentExpenseTotal > 0;
    const periodIncomes = useCurrentMonth ? currentIncomeTotal : allTimeIncome / monthDivisor;
    const periodExpensesList = useCurrentMonth ? currentMonthExpenses : safeExpenses;
    const periodDivisor = useCurrentMonth ? 1 : monthDivisor;

    const monthlyExpenses = periodExpensesList.reduce((s, e) => s + (Number(e.amount) || 0), 0) / periodDivisor;
    const needsExp = periodExpensesList
        .filter(e => !wantsCategories.includes(e.category))
        .reduce((s, e) => s + (Number(e.amount) || 0), 0) / periodDivisor;
    const wantsExp = periodExpensesList
        .filter(e => wantsCategories.includes(e.category))
        .reduce((s, e) => s + (Number(e.amount) || 0), 0) / periodDivisor;

    // --- 1. 50/30/20 RULE ANALYSIS (Max 30 points) ---
    let budgetPts = 0;
    if (periodIncomes > 0) {
        const needsPct = (needsExp / periodIncomes) * 100;
        const wantsPct = (wantsExp / periodIncomes) * 100;
        const savingsPct = ((periodIncomes - monthlyExpenses) / periodIncomes) * 100;

        if (needsPct <= 50) budgetPts += 10;
        else if (needsPct <= 60) budgetPts += 5;

        if (wantsPct <= 30) budgetPts += 10;

        if (savingsPct >= 20) budgetPts += 10;
        else if (savingsPct >= 10) budgetPts += 5;
        else if (savingsPct <= 0) budgetPts -= 5;

        budgetPts = Math.max(0, budgetPts);
        details.push(
            `Budget & Savings (${budgetPts}/30): Needs ${needsPct.toFixed(0)}%, Wants ${wantsPct.toFixed(0)}%, Savings ${savingsPct.toFixed(0)}%`
        );
    } else if (monthlyExpenses > 0) {
        details.push("Budget & Savings (0/30): Tracking expenses with no income logged for this period");
    } else {
        details.push("Budget & Savings (0/30): No monthly cashflow logged yet");
    }

    // --- 2. DEBT MANAGEMENT (Max 20 points) ---
    let debtPts = 0;
    if (totalDebt === 0) {
        debtPts = 20;
        details.push("Debt Health (20/20): Debt-free balance sheet");
    } else {
        const assets = totalInvested + (periodIncomes * 3);
        const ratio = assets > 0 ? totalDebt / assets : 100;

        if (ratio < 0.3) {
            debtPts = 15;
            details.push(`Debt Health (15/20): Manageable debt load (${(ratio * 100).toFixed(0)}% debt-to-asset)`);
        } else if (ratio < 0.6) {
            debtPts = 10;
            details.push(`Debt Health (10/20): Moderate debt load (${(ratio * 100).toFixed(0)}% debt-to-asset)`);
        } else {
            debtPts = 5;
            details.push("Debt Health (5/20): High debt relative to assets");
        }
    }

    // --- 3. LIQUIDITY & EMERGENCY FUND (Max 20 points) ---
    const avgMonthlyExpense = distinctExpenseMonths.size > 0
        ? allTimeExpenses / Math.max(1, distinctExpenseMonths.size)
        : 0;
    const monthlyBurn = currentExpenseTotal > 0
        ? currentExpenseTotal
        : (avgMonthlyExpense > 0 ? avgMonthlyExpense : 20000);

    const liquidAssets = safePortfolio
        .filter(p => !['Real Estate', 'Land'].includes(p.asset_type))
        .reduce((s, p) => s + ((Number(p.quantity) || 0) * (Number(p.current_price || p.buy_price) || 0)), 0);

    const coverageMonths = monthlyBurn > 0 ? liquidAssets / monthlyBurn : 0;
    let liqPts = 0;
    if (coverageMonths >= 6) liqPts = 20;
    else if (coverageMonths >= 3) liqPts = 15;
    else if (coverageMonths >= 1) liqPts = 10;

    details.push(`Emergency Runway (${liqPts}/20): ${coverageMonths.toFixed(1)} mo liquid`);

    // --- 4. INVESTMENT & GROWTH (Max 20 points) ---
    let invPts = 0;
    if (totalInvested > 0) {
        invPts += 10;
        const assetTypes = new Set(safePortfolio.map(p => p.asset_type).filter(Boolean));
        if (assetTypes.size >= 3) {
            invPts += 10;
            details.push(`Investments (${invPts}/20): Well diversified across ${assetTypes.size} asset classes`);
        } else {
            invPts += 5;
            details.push(`Investments (${invPts}/20): Active in ${Math.max(1, assetTypes.size)} asset class${assetTypes.size > 1 ? 'es' : ''} (diversify further)`);
        }
    } else {
        details.push("Investments (0/20): No investments recorded yet");
    }

    // --- 5. BILL HISTORY (Max 10 points) ---
    const overdueBills = safeReminders.filter(r => {
        if (r.is_completed) return false;
        const dueDate = parseLocalDate(r.due_date);
        return dueDate !== null && dueDate < todayMidnight;
    }).length;

    const billPts = overdueBills === 0 ? 10 : Math.max(0, 10 - (overdueBills * 5));
    if (overdueBills === 0) {
        details.push("Bill Discipline (10/10): All bills current, 0 overdue");
    } else {
        details.push(`Bill Discipline (${billPts}/10): ${overdueBills} overdue bill${overdueBills > 1 ? 's' : ''} affecting score`);
    }

    const score = Math.max(0, Math.min(100, Math.round(budgetPts + debtPts + liqPts + invPts + billPts)));
    return { score, details };
};
