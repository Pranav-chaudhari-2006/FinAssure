# 🔧 Tab-Switching Reload Prevention

## ✅ Problem Solved

Your app will no longer reload when:
- Switching between browser tabs
- Switching to other applications
- Returning from sleep/lock screen
- Focusing/unfocusing the browser window

## 🛠️ Changes Made

### 1. **Removed React.StrictMode** (`index.js`)
- **Issue**: StrictMode intentionally double-renders components in development
- **Fix**: Removed `<React.StrictMode>` wrapper
- **Result**: Components only mount once

### 2. **Created Data Cache Manager** (`lib/dataCache.js`)
- **Purpose**: Store API responses to avoid redundant fetches
- **Features**:
  - Time-to-live (TTL) support (default: 5 minutes)
  - Automatic cache expiration
  - Get/Set/Clear operations
  - Cache age tracking

### 3. **Created Custom Hooks** (`hooks/useCachedData.js`)

#### `useCachedData(cacheKey, fetchFunction, dependencies, options)`
Fetches data with automatic caching

**Parameters:**
- `cacheKey`: Unique identifier (e.g., "dashboard_data")
- `fetchFunction`: Async function that returns data
- `dependencies`: Array of values that trigger re-fetch (like useEffect deps)
- `options`: `{ ttl: 300000, skipCache: false }`

**Returns:**
- `data`: The fetched/cached data
- `loading`: Loading state
- `error`: Error object if fetch failed
- `refetch()`: Function to manually refresh data

#### `usePageVisibility()`
Tracks tab visibility without triggering reloads

**Returns:** `isVisible` (boolean)

#### `useOnMount(callback)`
Runs callback only once on mount (not on tab return)

---

## 📖 How to Use in Your Components

### Example 1: Dashboard Page with Caching

```javascript
import React from 'react';
import useCachedData from '../hooks/useCachedData';
import { getExpenses, getIncome, getPortfolio } from '../services/apiServices';

const Dashboard = () => {
  // Fetch expenses with 5-minute cache
  const { data: expenses, loading: expensesLoading, refetch: refetchExpenses } = useCachedData(
    'dashboard_expenses',
    async () => {
      const response = await getExpenses();
      return response;
    },
    [], // No dependencies - only fetches once
    { ttl: 300000 } // Cache for 5 minutes
  );

  // Fetch income with cache
  const { data: income, loading: incomeLoading, refetch: refetchIncome } = useCachedData(
    'dashboard_income',
    async () => {
      const response = await getIncome();
      return response;
    },
    [],
    { ttl: 300000 }
  );

  // Manual refresh button
  const handleRefresh = () => {
    refetchExpenses();
    refetchIncome();
  };

  return (
    <div>
      <button onClick={handleRefresh}>Refresh Data</button>
      {/* Your dashboard content */}
    </div>
  );
};
```

### Example 2: Without Caching (Always Fresh)

```javascript
const { data, loading, refetch } = useCachedData(
  'live_stock_prices',
  fetchStockPrices,
  [],
  { skipCache: true } // Bypass cache
);
```

### Example 3: With Dependencies (Re-fetch when user changes)

```javascript
const { data, loading } = useCachedData(
  `user_${userId}_portfolio`,
  fetchPortfolio,
  [userId], // Re-fetch when userId changes
  { ttl: 600000 } // 10-minute cache
);
```

---

## 🎯 Cache Management

### TTL (Time-to-Live) Guide

| Data Type | Recommended TTL | Reason |
|-----------|----------------|--------|
| Static Data (categories, lists) | 1 hour (3600000ms) | Rarely changes |
| User Data (expenses, income) | 5 min (300000ms) | Changes occasionally |
| Live Prices (stocks, crypto) | 30 sec (30000ms) | Needs to be fresh |
| News Articles | 15 min (900000ms) | Updated periodically |
| User Profile | 10 min (600000ms) | Rarely modified |

### Manual Cache Operations

```javascript
import dataCache from './lib/dataCache';

// Set custom cache
dataCache.set('my_key', myData, 600000); // 10 minutes

// Get cache
const cached = dataCache.get('my_key');

// Clear specific cache
dataCache.clear('my_key');

// Clear all cache
dataCache.clearAll();

// Check cache age
const age = dataCache.getAge('my_key');
console.log(`Cache is ${age}ms old`);
```

---

## 🔍 Debugging Tab Switching

### Check if Cache is Working

```javascript
// In your component
useEffect(() => {
  console.log('Component mounted');
  return () => console.log('Component unmounted');
}, []);
```

**Expected Behavior:**
- ✅ When first loading page: "Component mounted" (once)
- ✅ When switching tabs: Nothing logged
- ✅ When returning to tab: Nothing logged
- ✅ When manually refreshing (F5): "Component unmounted" → "Component mounted"

---

## 🚀 Benefits

### Before (with issues):
- ❌ Data re-fetched every tab switch
- ❌ Annoying loading screens
- ❌ Wasted API calls
- ❌ Poor user experience
- ❌ Potential rate limiting

### After (optimized):
- ✅ Data fetched only once per session
- ✅ Instant return to tab
- ✅ Minimal API usage
- ✅ Smooth experience
- ✅ Manual refresh control

---

## 📝 Best Practices

1. **Use Appropriate TTL**: Don't cache live data for too long
2. **Clear Cache on Logout**: Call `dataCache.clearAll()` in logout function
3. **Manual Refresh Buttons**: Always provide a way for users to refresh
4. **Handle Errors**: The hook returns stale cache data if fresh fetch fails
5. **Unique Cache Keys**: Use descriptive keys like `user_${id}_expenses`

---

## 🧪 Testing

### Test 1: Tab Switching
1. Load dashboard
2. Wait for data to load
3. Switch to another tab
4. Return to app tab
5. **Expected**: No loading screen, instant data display

### Test 2: Manual Refresh
1. Load dashboard
2. Click refresh button
3. **Expected**: Loading spinner, fresh data fetched

### Test 3: Cache Expiration
1. Load dashboard
2. Wait 6 minutes (if TTL is 5 min)
3. Perform any action that uses the data
4. **Expected**: Fresh data fetched automatically

---

## 📦 Files Created

1. **`lib/dataCache.js`** - Cache manager class
2. **`hooks/useCachedData.js`** - React hooks for caching
3. **`index.js`** - Removed StrictMode

---

## 🔄 Migration Guide

To migrate existing components:

### Before:
```javascript
useEffect(() => {
  fetchData(); // Runs every time component mounts
}, []);
```

### After:
```javascript
const { data, loading, refetch } = useCachedData(
  'unique_key',
  fetchData,
  []
);
```

---

## ⚙️ Configuration

### Global Cache Settings

Edit `lib/dataCache.js` to change defaults:

```javascript
// Change default TTL
const DEFAULT_TTL = 300000; // 5 minutes

// Add max cache size limit
const MAX_CACHE_SIZE = 100;
```

---

## 🎉 Summary

Your app now:
- **Persists state** across tab switches
- **Caches data** intelligently with TTL
- **Provides manual refresh** when needed
- **Prevents unnecessary** API calls
- **Delivers smooth** user experience

**No more annoying reloads when switching tabs!** 🚀
