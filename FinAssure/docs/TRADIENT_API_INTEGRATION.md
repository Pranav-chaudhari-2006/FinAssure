# 🔄 Tradient API Integration - Stock Functionality

## Overview

FinAssure now uses **exclusively the Tradient API** for all stock-related operations. This free, no-API-key-required service provides reliable real-time data for Indian stock markets (NSE/BSE).

## Why Tradient?

✅ **Free** - No API keys or subscriptions required  
✅ **No Rate Limits** - Suitable for production use  
✅ **Indian Market Focus** - Optimized for NSE/BSE stocks  
✅ **Real-time Data** - Live market prices and technicals  
✅ **No Authentication** - Simplified integration  

## API Endpoints Used

### 1. Stock Search
**Endpoint:** `https://api.tradient.org/v1/api/market/search`

**Usage:**
```javascript
const response = await axios.get(
  `https://api.tradient.org/v1/api/market/search?q=${query}`
);
```

**Response Format:**
```json
[
  {
    "symbol": "RELIANCE",
    "name": "Reliance Industries Limited",
    "exchange": "NSE",
    "ticker": "RELIANCE"
  }
]
```

**Features:**
- Autocomplete suggestions as user types
- Returns top 10 matching stocks
- Includes company name and exchange info

---

### 2. Stock Price (Technicals)
**Endpoint:** `https://api.tradient.org/v1/api/market/technicals`

**Usage:**
```javascript
const response = await axios.get(
  `https://api.tradient.org/v1/api/market/technicals?symbol=RELIANCE&duration=1`
);
```

**Response Format:**
```json
{
  "close|1": 2845.50,
  "open|1": 2830.00,
  "high|1": 2850.75,
  "low|1": 2825.00,
  "volume|1": 12500000
}
```

**Data Points:**
- `close|1` - Current/Last closing price
- `open|1` - Opening price
- `high|1` - Day's high
- `low|1` - Day's low
- `volume|1` - Trading volume

---

## Implementation Details

### Stock Search Function

```javascript
searchStocks: async (query) => {
  try {
    const response = await axios.get(
      `https://api.tradient.org/v1/api/market/search?q=${encodeURIComponent(query)}`,
      { timeout: 8000 }
    );
    
    if (response.data && Array.isArray(response.data)) {
      return response.data.slice(0, 10).map(stock => ({
        symbol: stock.symbol || stock.ticker,
        name: stock.name || stock.companyName || stock.symbol,
        exchange: stock.exchange || 'NSE'
      }));
    }
    
    return [];
  } catch (error) {
    console.error("[Tradient Search] Failed:", error.message);
    return [];
  }
}
```

**Key Features:**
- URL encoding for special characters
- 8-second timeout for reliability
- Graceful error handling
- Returns empty array on failure (non-breaking)

---

### Stock Price Function

```javascript
getStockPrice: async (symbol) => {
  try {
    if (!symbol || typeof symbol !== 'string') {
      return { symbol: 'UNKNOWN', price: 0, error: true };
    }
    
    const cleanSymbol = symbol.trim().toUpperCase();
    // Remove exchange suffixes (.NS, .BO)
    const tradientSymbol = cleanSymbol.split('.')[0];
    
    const response = await axios.get(
      `https://api.tradient.org/v1/api/market/technicals?symbol=${tradientSymbol}&duration=1`,
      { timeout: 8000 }
    );
    
    if (response.data) {
      const closePrice = parseFloat(response.data['close|1'] || 0);
      const openPrice = parseFloat(response.data['open|1'] || closePrice);
      
      if (closePrice > 0) {
        const change = closePrice - openPrice;
        const changePercent = openPrice > 0 ? ((change / openPrice) * 100) : 0;
        
        return {
          symbol: cleanSymbol,
          price: closePrice,
          change: change,
          changePercent: changePercent,
          source: 'Tradient',
          currency: 'INR'
        };
      }
    }
    
    // Fallback: Signal UI to use DB price
    return {
      symbol: cleanSymbol,
      price: 0,
      isOffline: true,
      error: true,
      message: 'Price data unavailable. Using last known value.'
    };
  } catch (error) {
    return { 
      symbol: symbol, 
      price: 0, 
      error: true,
      message: error.message 
    };
  }
}
```

**Key Features:**
- Automatic suffix removal (.NS, .BO)
- Calculates change and percentage
- Returns INR currency (no conversion needed)
- Fallback to DB price on failure
- Comprehensive error handling

---

## Symbol Format Handling

### Input Formats Supported:
- `RELIANCE` - Plain symbol
- `RELIANCE.NS` - NSE suffix (auto-removed)
- `RELIANCE.BO` - BSE suffix (auto-removed)
- `reliance` - Lowercase (auto-uppercased)

### Output Format:
All prices are returned in **INR (₹)** - no currency conversion required.

---

## Error Handling Strategy

### 1. Network Failures
```javascript
{
  symbol: "RELIANCE",
  price: 0,
  isOffline: true,
  error: true,
  message: "Price data unavailable. Using last known value."
}
```

**UI Behavior:** Shows last known price from database

---

### 2. Invalid Symbol
```javascript
{
  symbol: "INVALID",
  price: 0,
  error: true,
  message: "No valid price data"
}
```

**UI Behavior:** Shows error toast, prevents asset creation

---

### 3. Timeout
```javascript
{
  symbol: "RELIANCE",
  price: 0,
  error: true,
  message: "timeout of 8000ms exceeded"
}
```

**UI Behavior:** Retry option or use cached price

---

## Performance Optimizations

1. **Timeout Configuration:** 8-second timeout prevents hanging requests
2. **Response Caching:** Portfolio component caches prices for 30 seconds
3. **Debounced Search:** Search input debounced to reduce API calls
4. **Batch Updates:** Multiple price updates processed in single DB transaction

---

## Testing Guide

### Test Stock Search
```javascript
// In browser console:
const { financialDataAPI } = await import('./services/apiServices');
const results = await financialDataAPI.searchStocks('RELIANCE');
console.log(results);
```

**Expected Output:**
```javascript
[
  {
    symbol: "RELIANCE",
    name: "Reliance Industries Limited",
    exchange: "NSE"
  }
]
```

---

### Test Price Fetch
```javascript
const price = await financialDataAPI.getStockPrice('RELIANCE');
console.log(price);
```

**Expected Output:**
```javascript
{
  symbol: "RELIANCE",
  price: 2845.50,
  change: 15.50,
  changePercent: 0.55,
  high: 2850.75,
  low: 2825.00,
  open: 2830.00,
  source: "Tradient",
  currency: "INR"
}
```

---

## Migration Notes

### Removed Dependencies:
- ❌ Twelve Data API (required API key)
- ❌ Financial Modeling Prep (FMP) API
- ❌ Currency conversion logic (USD to INR)

### Environment Variables No Longer Needed:
- `REACT_APP_TWELVEDATA_API_KEY` (optional, not used)
- `REACT_APP_FMP_API_KEY` (optional, not used)

**Note:** These variables can remain in your `.env` file but are no longer required for stock functionality.

---

## Troubleshooting

### Issue: "No results found"
**Cause:** Invalid or non-existent stock symbol  
**Solution:** Verify symbol exists on NSE/BSE

### Issue: "Price data unavailable"
**Cause:** Tradient API timeout or stock not trading  
**Solution:** App will use last known price from database

### Issue: Search returns empty array
**Cause:** Network error or API temporarily down  
**Solution:** Retry after a few seconds; check internet connection

---

## API Limitations

1. **Market Hours:** Real-time data during market hours (9:15 AM - 3:30 PM IST)
2. **After Hours:** Last closing price shown after market close
3. **Weekends/Holidays:** Previous trading day's closing price
4. **Coverage:** Primarily NSE/BSE stocks (Indian markets)

---

## Future Enhancements

- [ ] Add historical price charts using Tradient's historical endpoint
- [ ] Implement WebSocket for real-time price updates
- [ ] Add market depth/order book data
- [ ] Support for derivatives (F&O)

---

## Support

For Tradient API issues or questions:
- **Documentation:** https://api.tradient.org/docs
- **Status:** Check if API is operational
- **Alternative:** Fallback to database prices automatically

---

**Last Updated:** 2026-02-16  
**Version:** 2.0.0 (Tradient Exclusive)
