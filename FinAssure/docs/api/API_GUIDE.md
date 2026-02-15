# API Requirements for Portfolio Tracker

To enable real-time tracking for Stocks, Mutual Funds, and Crypto, you will need to integrate with external financial data providers. Below is a list of recommended APIs:

## 1. Stock Market Data (Global & Indian - NSE/BSE)
For real-time or delayed stock prices.

*   **Alpha Vantage**: Good free tier (500 calls/day). Supports global markets.
    *   *Usage*: Real-time prices, historical data.
    *   *Website*: https://www.alphavantage.co/
*   **Yahoo Finance API (via RapidAPI)**: Excellent for Indian Stocks (e.g., `RELIANCE.NS`).
    *   *Usage*: Robust, supports almost all tickers including Indian NSE/BSE.
    *   *Website*: https://rapidapi.com/apidojo/api/yahoo-finance1
*   **Finnhub**: Professional grade, requires API key.
    *   *Website*: https://finnhub.io/
*   **Twelve Data**: Supports NSE/BSE symbols.
    *   *Website*: https://twelvedata.com/

## 2. Mutual Funds (India)
*   **MFAPI.in**: Free API for Indian Mutual Fund NAVs.
    *   *Usage*: Get latest NAV by ISIN or Scheme Code.
    *   *Website*: https://www.mfapi.in/ (No key required)

## 3. Cryptocurrency
*   **CoinGecko**: Excellent free API (no key needed for basic usage).
    *   *Usage*: Live crypto prices.
    *   *Website*: https://www.coingecko.com/en/api

## 4. News
*   **MarketAux** or **NewsAPI**: For financial news.
    *   *Current Status*: implemented in `apiServices.js`.

---

## Current Implementation Note
The current `Portfolio.jsx` uses **simulated data** for demonstration. To go live:
1.  Get an API Key from one of the above providers.
2.  Update `src/services/apiServices.js` `financialDataAPI` functions to call these endpoints.
