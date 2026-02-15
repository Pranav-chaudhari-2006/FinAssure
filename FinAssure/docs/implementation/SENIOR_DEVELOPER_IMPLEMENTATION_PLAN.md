# Senior Developer Implementation Plan

## Phase 1: Income Management (Current Month Only)
### Changes Required:
- [ ] Update Income table schema to include `month` and `year` columns
- [ ] Modify Income page to:
  - Display only current month income
  - Show validation popup if no current month income
  - Add tooltip/message beside income input
- [ ] Update Dashboard to use only current month income for health calculations
- [ ] SQL: Add month/year columns to income table

**SQL to Execute:**
```sql
ALTER TABLE public.incomes 
ADD COLUMN IF NOT EXISTS month INTEGER,
ADD COLUMN IF NOT EXISTS year INTEGER;

-- Backfill existing data with current month/year if needed
UPDATE public.incomes 
SET month = EXTRACT(MONTH FROM created_at)::INTEGER,
    year = EXTRACT(YEAR FROM created_at)::INTEGER
WHERE month IS NULL OR year IS NULL;
```

---

## Phase 2: Expenses Management (Monthly Reset + History)
### Changes Required:
- [ ] Update Expenses table schema to include `month` and `year`
- [ ] Modify Expenses page to:
  - Show only current month expenses in main view
  - Add month/date selector for historical view
  - Reset total when month changes
- [ ] SQL: Add month/year columns to expenses table

**SQL to Execute:**
```sql
ALTER TABLE public.expenses 
ADD COLUMN IF NOT EXISTS month INTEGER,
ADD COLUMN IF NOT EXISTS year INTEGER;

UPDATE public.expenses 
SET month = EXTRACT(MONTH FROM date)::INTEGER,
    year = EXTRACT(YEAR FROM date)::INTEGER
WHERE month IS NULL OR year IS NULL;
```

---

## Phase 3: Investments UI & Portfolio Integration
### Changes Required:
- [ ] **Mutual Funds**: Change purple to light orange (#FFF7ED border, #FDBA74 accents)
- [ ] **Fixed Deposits**: Light green (#F0FDF4 border, #4ADE80 accents)
- [ ] **SIP Calculator**: Light yellow (#FEFCE8 border, #FDE047 accents)
- [ ] Add "Add to Portfolio" button for each MF card
- [ ] Create modal to capture:
  - Quantity
  - Buy Price
  - Buy Date
  - Notes (optional)
- [ ] Integrate with portfolioAPI.addAsset()

---

## Phase 4: SIP Calculator Enhancement
### Changes Required:
- [ ] Replace plain inputs with Range Sliders + Text Input combo
- [ ] Fields to enhance:
  - Monthly Investment (₹500 - ₹1,00,000)
  - Expected Return (5% - 30%)
  - Time Period (1 - 40 years)
  - Step Up (0% - 20%)
- [ ] Real-time calculation on slider change
- [ ] Smooth animations

---

## Phase 5: Loans Enhancement
### Changes Required:
- [ ] Fetch all loan rates from API Ninjas:
  - Home Loan
  - Personal Loan
  - Car Loan
  - Education Loan
  - Gold Loan
  - Business Loan
- [ ] Display as flashcards with existing UI
- [ ] EMI Calculator: Add sliders for:
  - Loan Amount (₹10,000 - ₹1,00,00,000)
  - Interest Rate (6% - 20%)
  - Tenure (1 - 30 years)
- [ ] Real-time EMI calculation

---

## Phase 6: Title Normalization
### Current Titles to Fix:
- **Reminders**: "Reminders & Alerts" → "Reminders"
- **Portfolio**: "Portfolio Tracking" → "Portfolio"
- Make consistent with gradient style used in Dashboard/Investments

**Target Style:**
```jsx
<h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">
  Page Title
</h1>
```

---

## API Integration Notes

### API Ninjas Endpoints Available:
- `/v1/interestrate` - Get current interest rates by country
- `/v1/mortgagecalculator` - Already integrated
- Limited to 100 calls/month

### Twelve Data (Stock API):
- Already integrated for stocks
- Reliable for real-time data

### MFAPI:
- Unlimited free calls
- Already integrated

---

## Database Schema Updates Summary

### Tables to Modify:
1. **incomes** - Add `month`, `year`
2. **expenses** - Add `month`, `year`
3. **portfolio_assets** - Already has all required fields

---

## Implementation Priority:
1. ✅ Income Management (CRITICAL for health calculation)
2. ✅ Expenses Monthly Reset (USER EXPERIENCE)
3. ✅ Investments UI Colors
4. ✅ Add to Portfolio functionality
5. ✅ SIP Calculator sliders
6. ✅ EMI Calculator sliders
7. ✅ Loan rates integration
8. ✅ Title normalization

**Estimated Complexity:** 7/10
**Estimated Time:** 2-3 hours for full implementation
