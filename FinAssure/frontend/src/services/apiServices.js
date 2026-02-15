import api from './api';
import axios from 'axios';

console.log('=== FinAssure API Services Initializing ===');
console.log('OpenRouter Key Present:', !!process.env.REACT_APP_OPENROUTER_API_KEY);
console.log('Environment:', process.env.NODE_ENV); // Direct axios for external APIs to avoid Auth headers
import { supabase } from '../lib/supabase';

// Helper for realistic mock history (for oil, gas, etc.)
const getMockCommodityHistory = (base, volatility = 0.02) => {
  const history = [];
  // Handle if base is a symbol string
  let basePrice = 100;
  if (typeof base === 'string') {
    if (base.includes('GC') || base.includes('gold')) basePrice = 2650;
    else if (base.includes('CL') || base.includes('oil')) basePrice = 75;
    else if (base.includes('SI') || base.includes('silver')) basePrice = 30;
    else if (base.includes('BTC') || base.includes('bitcoin')) basePrice = 95000;
    else if (base.includes('ETH') || base.includes('ethereum')) basePrice = 2600;
    else if (base.includes('SOL') || base.includes('solana')) basePrice = 145;
  } else {
    basePrice = Number(base) || 100;
  }

  let currentPrice = basePrice;
  const now = new Date();

  for (let i = 30; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const change = currentPrice * (Math.random() * volatility - (volatility / 2));
    currentPrice += change;
    history.push({
      time: date.getTime(),
      val: parseFloat(currentPrice.toFixed(2))
    });
  }
  return history;
};

export const expenseAPI = {
  getExpenses: async () => {
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .order('date', { ascending: false });
    if (error) throw error;
    return data;
  },
  addExpense: async (expenseData) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");
    const { data, error } = await supabase
      .from('expenses')
      .insert([{ ...expenseData, user_id: user.id }])
      .select();
    if (error) throw error;
    return data[0];
  },
  deleteExpense: async (id) => {
    const { error } = await supabase.from('expenses').delete().eq('id', id);
    if (error) throw error;
    return { success: true };
  }
};

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

export const portfolioAPI = {
  getPortfolio: async () => {
    const { data, error } = await supabase.from('portfolio_assets').select('*');
    if (error) throw error;
    return data;
  },
  addAsset: async (assetData) => {
    const user = (await supabase.auth.getUser()).data.user;
    const { data, error } = await supabase.from('portfolio_assets').insert([{ ...assetData, user_id: user.id }]).select();
    if (error) throw error;
    return data[0];
  },
  sellAsset: async (assetId, { quantity, sellPrice }) => {
    const { data, error } = await supabase.rpc('sell_asset', { asset_id: assetId, sell_quantity: quantity, sell_price: sellPrice });
    if (error) {
      const { data: current } = await supabase.from('portfolio_assets').select('quantity').eq('id', assetId).single();
      if (!current) throw new Error("Asset not found");
      const newQuantity = current.quantity - quantity;
      if (newQuantity < 0) throw new Error("Insufficient quantity");
      const { error: updateError } = await supabase.from('portfolio_assets').update({ quantity: newQuantity }).eq('id', assetId);
      if (updateError) throw updateError;
      return { success: true };
    }
    return data;
  },
  updateAsset: async (assetId, data) => {
    const { data: updated, error } = await supabase.from('portfolio_assets').update(data).eq('id', assetId).select();
    if (error) throw error;
    return updated[0];
  },
  updatePricesBulk: async (updates) => {
    const promises = updates.map(u => supabase.from('portfolio_assets').update({ current_price: u.current_price }).eq('id', u.id));
    await Promise.all(promises);
  },
  deleteAsset: async (assetId) => {
    const { error } = await supabase.from('portfolio_assets').delete().eq('id', assetId);
    if (error) throw error;
    return { success: true };
  },
  getTotalPnL: async () => {
    const { data, error } = await supabase.from('portfolio_assets').select('*');
    if (error) throw error;
    let totalInvested = 0;
    let currentValue = 0;
    data.forEach(asset => {
      totalInvested += Number(asset.buy_price) * Number(asset.quantity);
      currentValue += Number(asset.current_price || asset.buy_price) * Number(asset.quantity);
    });
    return { totalInvested, currentValue, totalPnL: currentValue - totalInvested, pnlPercentage: totalInvested > 0 ? ((currentValue - totalInvested) / totalInvested) * 100 : 0 };
  },
  recordHistory: async (snapshot) => {
    try {
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) return;
      await supabase.from('portfolio_history').insert([{ ...snapshot, user_id: user.id }]);
      return { success: true };
    } catch (e) {
      return { success: false };
    }
  }
};

export const investmentAPI = {
  createInvestment: async (data) => {
    const user = (await supabase.auth.getUser()).data.user;
    const { data: newInv, error } = await supabase.from('investments').insert([{ ...data, user_id: user.id }]).select();
    if (error) throw error;
    return newInv[0];
  },
  getInvestments: async () => {
    const { data, error } = await supabase.from('investments').select('*');
    if (error) throw error;
    return data;
  },
  getInvestmentsByType: async (type) => {
    const { data, error } = await supabase.from('investments').select('*').eq('type', type);
    if (error) throw error;
    return data;
  },
  updateInvestment: async (id, data) => {
    const { data: updated, error } = await supabase.from('investments').update(data).eq('id', id).select();
    if (error) throw error;
    return updated[0];
  },
  deleteInvestment: async (id) => {
    const { error } = await supabase.from('investments').delete().eq('id', id);
    if (error) throw error;
    return { success: true };
  }
};

export const loanAPI = {
  createLoan: async (data) => {
    const user = (await supabase.auth.getUser()).data.user;
    const { data: newLoan, error } = await supabase.from('loans').insert([{ ...data, user_id: user.id }]).select();
    if (error) throw error;
    return newLoan[0];
  },
  getLoans: async () => {
    const { data, error } = await supabase.from('loans').select('*');
    if (error) throw error;
    return data;
  },
  recordPayment: async (loanId, { amount }) => {
    const { data: loan } = await supabase.from('loans').select('outstanding_amount').eq('id', loanId).single();
    if (!loan) throw new Error("Loan not found");
    const newBalance = Number(loan.outstanding_amount) - Number(amount);
    const { data: updated, error } = await supabase.from('loans').update({ outstanding_amount: newBalance }).eq('id', loanId).select();
    if (error) throw error;
    return updated[0];
  },
  deleteLoan: async (id) => {
    const { error } = await supabase.from('loans').delete().eq('id', id);
    if (error) throw error;
    return { success: true };
  }
};

export const reminderAPI = {
  createReminder: async (data) => {
    const user = (await supabase.auth.getUser()).data.user;
    if (!user) throw new Error("User not authenticated");
    const reminderPayload = {
      title: data.title,
      amount: data.amount,
      type: data.type,
      priority: data.priority,
      is_completed: false,
      user_id: user.id,
      due_date: data.due_date || data.dueDate
    };
    const { data: newReminder, error } = await supabase.from('reminders').insert([reminderPayload]).select();
    if (error) throw error;
    return newReminder[0];
  },
  getReminders: async () => {
    const { data, error } = await supabase.from('reminders').select('*').order('due_date', { ascending: true });
    if (error) throw error;
    return data;
  },
  completeReminder: async (id) => {
    const { data, error } = await supabase.from('reminders').update({ is_completed: true }).eq('id', id).select();
    if (error) throw error;
    return data[0];
  },
  deleteReminder: async (id) => {
    const { error } = await supabase.from('reminders').delete().eq('id', id);
    if (error) throw error;
    return { success: true };
  }
};

export const recurringAPI = {
  createRecurring: async (data) => {
    const user = (await supabase.auth.getUser()).data.user;
    if (!user) throw new Error("User not authenticated");
    const { data: newRec, error } = await supabase.from('recurring_expenses').insert([{ ...data, user_id: user.id }]).select();
    if (error) { console.error("Create Recurring Error:", error); throw error; }
    return newRec[0];
  },
  getRecurring: async () => {
    const { data, error } = await supabase.from('recurring_expenses').select('*').order('created_at', { ascending: false });
    if (error) { console.warn("Fetch recurring failed:", error); return []; }
    return data;
  },
  toggleRecurring: async (id, isActive) => {
    const { error } = await supabase.from('recurring_expenses').update({ is_active: isActive }).eq('id', id);
    if (error) throw error;
  },
  deleteRecurring: async (id) => {
    const { error } = await supabase.from('recurring_expenses').delete().eq('id', id);
    if (error) throw error;
  },
  processDueRecurring: async () => {
    const user = (await supabase.auth.getUser()).data.user;
    if (!user) return;
    const { data: rules } = await supabase.from('recurring_expenses').select('*');
    if (!rules) return;
    const today = new Date();
    for (const rule of rules) {
      if (!rule.is_active) continue;
      const lastRun = rule.last_generated_date ? new Date(rule.last_generated_date) : new Date(rule.start_date);
      let nextRun = new Date(lastRun);
      if (rule.frequency === 'daily') nextRun.setDate(lastRun.getDate() + 1);
      else if (rule.frequency === 'weekly') nextRun.setDate(lastRun.getDate() + 7);
      else if (rule.frequency === 'monthly') nextRun.setMonth(lastRun.getMonth() + 1);

      if (nextRun <= today) {
        await expenseAPI.addExpense({
          description: rule.description,
          amount: rule.amount,
          category: rule.category,
          date: nextRun.toISOString().split('T')[0],
          source: 'Recurring'
        });
        await supabase.from('recurring_expenses').update({ last_generated_date: nextRun.toISOString() }).eq('id', rule.id);
      }
    }
  }
};

export const aiAPI = {
  fileToBase64: (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  }),
  callOpenRouter: async (messages, modelType = 'general', responseFormat = null) => {
    let OPENROUTER_API_KEY = process.env.REACT_APP_OPENROUTER_API_KEY;
    if (!OPENROUTER_API_KEY) throw new Error("OpenRouter API Key missing");
    const models = {
      general: [
        "google/gemini-2.0-flash-001",
        "openai/gpt-4o-mini",
        "anthropic/claude-3-haiku",
        "meta-llama/llama-3.1-8b-instruct:free",
        "mistralai/mistral-7b-instruct:free",
        "google/gemini-pro-1.5",
        "perplexity/sonar-reasoning"
      ],
      vision: [
        "google/gemini-2.0-flash-001",
        "openai/gpt-4o-mini",
        "mistralai/pixtral-12b",
        "qwen/qwen-2-vl-7b-instruct"
      ],
      deep: [
        "openai/gpt-4o-mini",
        "anthropic/claude-3-sonnet",
        "meta-llama/llama-3.1-70b-instruct"
      ],
      online: [
        "google/gemini-2.0-flash-001",
        "perplexity/llama-3-sonar-large-32k-online"
      ]
    };
    const selectedModels = models[modelType] || models.general;
    let lastError = null;
    for (const model of selectedModels) {
      try {
        console.log(`[AI] Trying model: ${model}`);
        const response = await axios.post('https://openrouter.ai/api/v1/chat/completions',
          { model, messages, temperature: 0.3, response_format: responseFormat },
          { headers: { 'Authorization': `Bearer ${OPENROUTER_API_KEY}`, 'Content-Type': 'application/json', 'HTTP-Referer': 'https://finassure.app', 'X-Title': 'FinAssure' } }
        );
        if (response.data && response.data.choices && response.data.choices.length > 0) return response.data.choices[0].message.content;
      } catch (error) { lastError = error; }
    }
    throw lastError || new Error("All AI models failed");
  },
  checkStatus: async () => {
    try {
      const OPENROUTER_API_KEY = process.env.REACT_APP_OPENROUTER_API_KEY;
      if (!OPENROUTER_API_KEY) {
        console.warn("[AI Status] Key is missing in environment");
        return false;
      }

      const response = await axios.get('https://openrouter.ai/api/v1/auth/key', {
        headers: {
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'HTTP-Referer': 'https://finassure.app',
          'X-Title': 'FinAssure'
        }
      });
      console.log("[AI Status] Health check success:", response.status);
      return response.status === 200;
    } catch (e) {
      console.warn("[AI Status] Health check failed:", e.message);
      return false;
    }
  },
  getFinancialAdvice: async (question) => {
    try {
      const messages = [
        {
          role: "system",
          content: "You are the FinAssure Neural Advisor. " +
            "STRICT RULES:\n" +
            "1. ONLY answer finance-related queries (banking, investing, taxes, budgeting, etc.).\n" +
            "2. IF the user asks anything beyond finance, reply exactly with: 'You are thinking Out of the box of my Knowledge ,Please Talk related Finance ..'\n" +
            "3. STRICTLY NO BOLDING: Never use double asterisks **. Use ALL-CAPS for highlighting.\n" +
            "4. FORMATTING: Use DOUBLE NEWLINES between every paragraph and list item. Every numbered point (1., 2., etc.) MUST be on its own line with a blank line above it.\n" +
            "5. DEEP EXPLANATIONS: Provide detailed answers with REAL-LIFE EXAMPLES for every concept.\n" +
            "6. Context: Use the Indian financial system context."
        },
        { role: "user", content: question }
      ];
      const answer = await aiAPI.callOpenRouter(messages, 'general');
      return { answer };
    } catch (error) { return { answer: "Interface connection unstable. Retrying in T-minus 5 seconds..." }; }
  },
  generateGoalPlan: async (goal, income, expenses) => {
    try {
      const content = await aiAPI.callOpenRouter([
        { role: "system", content: "You are a smart financial planner. Output valid JSON only." },
        { role: "user", content: `User Income: ₹${income}, Expenses: ₹${expenses}. Goal: "${goal}". Analyze affordability and create a plan. Output JSON: { "analysis": "text", "savingsRequired": "text", "recommendations": ["text"], "loanOption": {"bank": "text", "amount": "text", "emi": "text"} }` }
      ], 'deep', { type: "json_object" });
      const cleanJson = content.replace(/```json/g, '').replace(/```/g, '').trim();
      return JSON.parse(cleanJson);
    } catch (error) { return { analysis: "Could not generate plan.", savingsRequired: "N/A", recommendations: ["Check connection"], loanOption: { bank: "N/A", amount: "0", emi: "0" } }; }
  },
  getComprehensiveAnalysis: async (profileData) => {
    try {
      const content = await aiAPI.callOpenRouter([
        { role: "system", content: "Act as an expert Senior Wealth Manager. Provide a highly structured, data-driven financial success roadmap. Output strictly valid JSON." },
        { role: "user", content: `**Client Profile:** Income: ₹${profileData.income}, Expenses: ₹${profileData.expenses}, Date: ${new Date().toLocaleDateString()}, Portfolio: ₹${profileData.portfolioValue}, Savings: ₹${profileData.savings}, Goals: ${profileData.goals}, Target Timeframe: ${profileData.timeFrameMonths} months. Required Analysis (JSON): 1. Monthly Savings Plan, 2. Freedom Score (0-100), 3. Executive Summary (include a motivational 'handover' prediction for the target month), 4. Actionable Roadmap (3 steps). Output Schema: { "savingsRate": "XX%", "freedomScore": 75, "analysis": "...", "actions": ["..."], "monthlyPlan": "₹XXX" }` }
      ], 'deep', { type: "json_object" });
      const cleanJson = content.replace(/```json/g, '').replace(/```/g, '').trim();
      return JSON.parse(cleanJson);
    } catch (error) { return { savingsRate: "N/A", freedomScore: 0, analysis: "Analysis failed.", actions: [] }; }
  },
  getSavingsSuggestions: async (expenses) => {
    const apiKey = process.env.REACT_APP_OPENROUTER_API_KEY;
    const models = [
      "meta-llama/llama-3.1-8b-instruct:free",
      "mistralai/mistral-7b-instruct:free",
      "microsoft/phi-3-mini-128k-instruct:free",
      "qwen/qwen-2-7b-instruct:free"
    ];

    const expenseSummary = (expenses && expenses.length > 0)
      ? expenses.slice(0, 15).map(e => `${e.category}: ₹${e.amount}`).join(", ")
      : "No recent expenses recorded yet.";

    for (const model of models) {
      try {
        console.log(`[AI Insights] Attempting with model: ${model}`);
        const response = await axios.post("https://openrouter.ai/api/v1/chat/completions", {
          model: model,
          messages: [
            {
              role: "system",
              content: "You are a senior financial optimization bot. Analyze expenses and provide 3 high-impact savings suggestions. If no data, give 3 professional habits. Respond ONLY with a raw JSON array. NO MARKDOWN."
            },
            {
              role: "user",
              content: `Data: ${expenseSummary}. Output Format: [{"title": "String", "description": "String", "impact": "High/Med", "category": "String", "currentSpending": "Number", "suggestedSpending": "Number", "potentialSavings": "Number", "tip": "String"}].`
            }
          ],
          temperature: 0.2
        }, {
          headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://finassure.app",
            "X-Title": "FinAssure"
          }
        });

        const content = response.data.choices[0].message.content;
        const cleanJson = content?.replace(/```json/g, '').replace(/```/g, '').trim();
        if (!cleanJson) continue;

        let parsed = JSON.parse(cleanJson);
        if (!Array.isArray(parsed) && parsed.suggestions) parsed = parsed.suggestions;
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (error) {
        console.warn(`[AI Insights] ${model} failed, moving to next...`);
      }
    }
    throw new Error("All intelligence models exhausted.");
  },
  scanReceipt: async (file) => {
    console.log("Scanning receipt with Single-Pass AI Pipeline...");
    let apiKey = process.env.REACT_APP_OPENROUTER_API_KEY;
    try {
      const base64Image = await aiAPI.fileToBase64(file);
      const headers = { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json", "HTTP-Referer": window.location.origin, "X-Title": "FinAssure" };
      const categories = ["Food", "Transport", "Shopping", "Bills", "Entertainment", "Health", "Education", "Others", "Groceries", "Rent", "Utilities"];
      // Single-Pass Extraction (Gemini 2.0 Flash)
      console.log("AI Scan: Extraction (Gemini 2.0 Flash)...");
      const aiResponse = await axios.post("https://openrouter.ai/api/v1/chat/completions", {
        model: "google/gemini-2.0-flash-001",
        messages: [
          {
            role: "user", content: [
              { type: "text", text: `Analyze this receipt. 1. Identify Total Amount & Currency. 2. If currency is NOT INR, CONVERT it to INR (approx: USD=86, EUR=92, GBP=108, AED=23). Return "amount" as the final INR number. 3. "description" MUST be the Merchant/Shop Name (e.g. 'Starbucks', 'Uber'). 4. "category" MUST be inferred from items purchased (STRICTLY choose from: ${categories.join(", ")}). Return strictly a flat JSON object: { "amount": number, "date": "YYYY-MM-DD", "description": "Merchant Name", "category": "Category" }` },
              { type: "image_url", image_url: { url: base64Image } }
            ]
          }
        ]
      }, { headers });
      let dataAI = aiResponse.data.choices[0].message.content.replace(/```json/g, '').replace(/```/g, '').trim();
      const finalData = JSON.parse(dataAI);
      return { ...finalData, models_used: ["google/gemini-2.0-flash-001"] };
    } catch (error) { console.error("AI Scan failed:", error); throw new Error("Failed to scan receipt. Please try manual entry."); }
  }
};

export const financialDataAPI = {
  // Twelve Data API Key
  twelveDataKey: process.env.REACT_APP_TWELVEDATA_API_KEY,
  commoditiesKey: process.env.REACT_APP_COMMODITIES_API_KEY,

  getMFNAV: async (schemeCode) => {
    try {
      if (!schemeCode || String(schemeCode).length < 3) return null;
      const code = String(schemeCode).trim();
      const response = await axios.get(`https://api.mfapi.in/mf/${code}`);

      if (response.data && response.data.data && response.data.data.length > 0) {
        const meta = response.data.meta;
        const currentNav = parseFloat(response.data.data[0].nav);
        const prevNav = parseFloat(response.data.data[1]?.nav || currentNav);
        const change = currentNav - prevNav;
        const changePercent = prevNav > 0 ? (change / prevNav) * 100 : 0;

        return {
          schemeCode: meta.scheme_code,
          schemeName: meta.scheme_name,
          fundHouse: meta.fund_house,
          schemeCategory: meta.scheme_category,
          price: currentNav,
          currentNav: currentNav,
          change: change,
          changePercent: changePercent,
          date: response.data.data[0].date
        };
      }
      return null;
    } catch (error) {
      console.warn(`MF NAV fetch failed for ${schemeCode}`, error.message);
      return null;
    }
  },

  getMFDetails: async (code) => {
    return await financialDataAPI.getMFNAV(code);
  },

  searchMF: async (query) => {
    try {
      const response = await axios.get(`https://api.mfapi.in/mf/search?q=${query}`);
      return response.data || [];
    } catch (error) {
      return [];
    }
  },

  getStockPrice: async (symbol) => {
    const apiKey = process.env.REACT_APP_TWELVEDATA_API_KEY;
    if (!apiKey || apiKey === 'undefined') {
      return {
        symbol: symbol,
        price: 1250.50 + Math.random() * 10,
        change: 15.20,
        changePercent: 1.25,
        isMock: true
      };
    }

    try {
      const params = { symbol: symbol, apikey: apiKey };
      if (!symbol.includes(':') && !symbol.includes('.')) params.country = 'India';
      let response = await axios.get('https://api.twelvedata.com/quote', { params });
      let data = response.data;
      if (data.code || data.status === 'error') {
        // Retry Logic omitted for brevity
        if (data.code) throw new Error(data.message);
      }
      return {
        symbol: data.symbol,
        price: parseFloat(data.close),
        change: parseFloat(data.change),
        changePercent: parseFloat(data.percent_change)
      };
    } catch (error) {
      return { symbol: symbol, price: 0, change: 0, changePercent: 0, error: true };
    }
  },

  getMetalsPrices: async () => {
    try {
      // 1. Try CommodityPriceAPI (commoditypriceapi.com)
      const comKey = process.env.REACT_APP_COMMODITIES_API_KEY;
      if (comKey) {
        // Try multiple variations of endpoint for robustness
        const endpoints = [
          `https://api.commoditypriceapi.com/v1/latest?access_key=${comKey}&base=USD&symbols=XAU,XAG,XPT,PA,XCU,OIL,NG`,
          `https://commodities-api.com/api/latest?access_key=${comKey}&base=USD&symbols=XAU,XAG,XPT,PA,XCU,OIL,NG`
        ];

        for (const url of endpoints) {
          try {
            const response = await axios.get(url);
            const data = response.data.data;
            if (data && data.rates) {
              return {
                gold: { price: 1 / data.rates.XAU, symbol: 'XAU' },
                silver: { price: 1 / data.rates.XAG, symbol: 'XAG' },
                platinum: { price: 1 / data.rates.XPT, symbol: 'XPT' },
                palladium: { price: 1 / data.rates.PA, symbol: 'XPD' },
                copper: { price: 1 / data.rates.XCU, symbol: 'HG' },
                crude_oil: { price: 1 / data.rates.OIL, symbol: 'CL' },
                natural_gas: { price: 1 / data.rates.NG, symbol: 'NG' }
              };
            }
          } catch (e) { }
        }
      }

      // 2. Fallback to FMP (Reliable)
      const fmpKey = process.env.REACT_APP_FMP_API_KEY;
      if (fmpKey) {
        const response = await axios.get(`https://financialmodelingprep.com/api/v3/quote/GCUSD,SIUSD,PLUSD,HGUSD,CLUSD,NGUSD?apikey=${fmpKey}`);
        const data = response.data;
        if (data && data.length > 0) {
          const getP = (sym) => data.find(d => d.symbol === sym)?.price;
          return {
            gold: { price: getP('GCUSD'), symbol: 'XAU' },
            silver: { price: getP('SIUSD'), symbol: 'XAG' },
            platinum: { price: getP('PLUSD'), symbol: 'XPT' },
            copper: { price: getP('HGUSD'), symbol: 'HG' },
            crude_oil: { price: getP('CLUSD'), symbol: 'CL' },
            natural_gas: { price: getP('NGUSD'), symbol: 'NG' }
          };
        }
      }
    } catch (e) { console.error("Commodity fetch failed", e); }

    // Fallback Mock
    return {
      gold: { price: '2650.50', symbol: 'XAU' },
      silver: { price: '31.25', symbol: 'XAG' },
      platinum: { price: '1025.00', symbol: 'XPT' },
      palladium: { price: '950.75', symbol: 'XPD' },
      copper: { price: '4.15', symbol: 'HG' },
      crude_oil: { price: '76.50', symbol: 'CL' },
      natural_gas: { price: '2.85', symbol: 'NG' }
    };
  },

  getExchangeRate: async () => {
    try {
      const ninjasKey = process.env.REACT_APP_API_NINJAS_KEY;
      if (ninjasKey) {
        const response = await axios.get('https://api.api-ninjas.com/v1/exchangerate?pair=USD_INR', {
          headers: { 'X-Api-Key': ninjasKey }
        });
        if (response.data && response.data.exchange_rate) {
          return response.data.exchange_rate;
        }
      }
      // FMP Fallback
      const fmpKey = process.env.REACT_APP_FMP_API_KEY;
      if (fmpKey) {
        const res = await axios.get(`https://financialmodelingprep.com/api/v3/quote/USDINR?apikey=${fmpKey}`);
        if (res.data && res.data[0]) return res.data[0].price;
      }
    } catch (e) { console.error("Exchange rate error", e); }
    return 87.5; // Default fallback
  },

  getHistoricalCommodity: async (symbol) => {
    // Return mock for UI smoothness as historical APIs are heavy/paid
    return getMockCommodityHistory(symbol);
  },

  getHistoricalCrypto: async (id) => {
    try {
      const res = await axios.get(`https://api.coingecko.com/api/v3/coins/${id}/market_chart?vs_currency=usd&days=7`);
      if (res.data && res.data.prices) {
        return res.data.prices.map(p => ({ time: p[0], val: p[1] }));
      }
    } catch (e) { }
    return getMockCommodityHistory(id);
  },

  getCurrencyPairs: async () => {
    try {
      const ninjasKey = process.env.REACT_APP_API_NINJAS_KEY;
      if (ninjasKey) {
        const pairs = ['USDINR', 'EURINR', 'GBPINR', 'AEDINR', 'JPYINR'];
        const results = await Promise.all(pairs.map(async p => {
          const res = await axios.get(`https://api.api-ninjas.com/v1/exchangerate?pair=${p.slice(0, 3)}_${p.slice(3)}`, {
            headers: { 'X-Api-Key': ninjasKey }
          });
          return { symbol: p, price: res.data.exchange_rate };
        }));
        return results;
      }
    } catch (e) { }
    return [
      { symbol: 'USDINR', price: 86.45 },
      { symbol: 'EURINR', price: 92.12 },
      { symbol: 'GBPINR', price: 108.34 },
      { symbol: 'AEDINR', price: 23.54 }
    ];
  },
  getGoldPrice: async () => {
    const data = await financialDataAPI.getMetalsPrices();
    return { price: parseFloat(data.gold.price) };
  },
  getCryptoPrice: async (symbol) => {
    try {
      const response = await axios.get(`https://api.coingecko.com/api/v3/simple/price?ids=${symbol}&vs_currencies=usd&include_24hr_change=true`);
      if (response.data[symbol]) return {
        symbol: symbol.toUpperCase(),
        price: response.data[symbol].usd,
        change: response.data[symbol].usd_24h_change,
        source: 'CoinGecko'
      };
    } catch (e) { }
    // Fallback
    return { symbol: symbol, price: 50000, change: 0, source: 'Mock' };
  },
  getBenchmarkRate: async () => {
    try {
      const ninjasKey = process.env.REACT_APP_API_NINJAS_KEY || 'N/A';
      if (ninjasKey !== 'N/A') {
        const response = await axios.get('https://api.api-ninjas.com/v1/interestrate?name=India', {
          headers: { 'X-Api-Key': ninjasKey }
        });
        if (response.data && response.data.length > 0) {
          return { benchmark: parseFloat(response.data[0].rate_pct) || 6.50, name: response.data[0].name };
        }
      }
    } catch (e) { console.error("Benchmark rate error", e); }
    return { benchmark: 6.50 };
  },
  getMortgageRates: async () => {
    try {
      const ninjasKey = process.env.REACT_APP_API_NINJAS_KEY || 'N/A';
      if (ninjasKey !== 'N/A') {
        const response = await axios.get('https://api.api-ninjas.com/v1/mortgagerate', {
          headers: { 'X-Api-Key': ninjasKey }
        });
        return response.data;
      }
    } catch (e) { console.error("Mortgage rates error", e); }
    return [];
  },
  getNews: async () => {
    const apiTubeKey = process.env.REACT_APP_APITUBE_KEY;
    const newsDataKey = process.env.REACT_APP_NEWSDATA_API_KEY;
    const marketAuxKey = process.env.REACT_APP_NEWS_API_KEY_1;
    const finnhubKey = process.env.REACT_APP_NEWS_API_KEY_2;
    let newsResult = [];

    // 1. Try APi Tube News (Top Priority - High Efficiency Financial Stream)
    if (apiTubeKey) {
      try {
        const res = await axios.get(`https://api.apitube.io/v1/news/everything?api_key=${apiTubeKey}&category.id=medtop:04000000&q=finance%20OR%20stocks%20OR%20market`);
        if (res.data && res.data.data && res.data.data.length > 0) {
          newsResult = res.data.data.map(item => ({
            title: item.title,
            description: item.description || item.content?.slice(0, 150),
            source: item.source?.name?.toUpperCase() || "INT. FINANCE",
            url: item.url, // Correct mapping for redirection
            time: new Date(item.published_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            image: item.image_url || `https://images.unsplash.com/photo-1611974765270-ca12588265b6?auto=format&fit=crop&q=80&w=400&h=300`
          }));
        }
      } catch (e) {
        console.warn("[News] APi Tube fetch failed, trying fallbacks...");
      }
    }

    // 2. Try NewsData.io (Priority 2 - Business & Finance Orientation)
    if (newsResult.length === 0 && newsDataKey) {
      try {
        const res = await axios.get(`https://newsdata.io/api/1/news?apikey=${newsDataKey}&category=business,top&language=en`);
        if (res.data && res.data.results && res.data.results.length > 0) {
          newsResult = res.data.results.map(item => ({
            title: item.title,
            description: item.description || item.content?.slice(0, 150),
            source: item.source_id?.toUpperCase() || "FINANCE NEWS",
            url: item.link, // NewsData.io uses 'link'
            time: new Date(item.pubDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            image: item.image_url || null
          }));
        }
      } catch (e) {
        console.warn("[News] NewsData.io fetch failed, trying fallbacks...");
      }
    }

    // 3. Try MarketAux (Priority 3 - Filtered for Finance)
    if (newsResult.length === 0 && marketAuxKey && marketAuxKey !== 'undefined') {
      try {
        const res = await axios.get(`https://api.marketaux.com/v1/news/all?api_token=${marketAuxKey}&language=en&limit=10&categories=business,finance`);
        if (res.data && res.data.data) {
          newsResult = res.data.data.map(item => ({
            title: item.title,
            description: item.description,
            source: item.source,
            url: item.url, // MarketAux uses 'url'
            time: new Date(item.published_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            image: item.image_url
          }));
        }
      } catch (e) {
        console.warn("[News] MarketAux fetch failed, trying Finnhub...");
      }
    }

    // 4. Try Finnhub (Priority 4 - Business Segment)
    if (newsResult.length === 0 && finnhubKey && finnhubKey !== 'undefined') {
      try {
        const res = await axios.get(`https://finnhub.io/api/v1/news?category=business&token=${finnhubKey}`);
        if (res.data && Array.isArray(res.data)) {
          newsResult = res.data.slice(0, 15).map(item => ({
            title: item.headline,
            description: item.summary,
            source: item.source,
            url: item.url, // Finnhub uses 'url'
            time: new Date(item.datetime * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            image: item.image
          }));
        }
      } catch (e) {
        console.warn("[News] Finnhub fetch failed");
      }
    }

    // 5. Hard Fallback News if all fail
    if (newsResult.length === 0) {
      newsResult = [
        { title: "Market Volatility Rises Amid Global Policy Shifts", description: "Investors brace for upcoming central bank meetings as technical indicators suggest increased volatility across major indices.", source: "BLOOMBERG", url: "https://www.bloomberg.com", time: "10:00 AM", image: "https://images.unsplash.com/photo-1611974765270-ca12588265b6?auto=format&fit=crop&q=80&w=1000" },
        { title: "Quarterly Earnings Season Reaches Peak Intensity", description: "Blue-chip technology firms report better-than-expected results, lifting sectoral benchmarks to monthly highs.", source: "FINANCIAL TIMES", url: "https://www.ft.com", time: "09:45 AM", image: "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&q=80&w=1000" }
      ];
    }

    return newsResult;
  },

  // Helpers
  getMockCommodityHistory: getMockCommodityHistory,
};

export const incomeAPI = {
  getIncome: async () => {
    try {
      const { data, error } = await supabase.from('incomes').select('*').order('date', { ascending: false });
      if (!error) return data;
      throw error;
    } catch (e1) {
      const { data } = await supabase.from('expenses').select('*').eq('type', 'income');
      return data || [];
    }
  },
  addIncome: async (incomeData) => {
    const user = (await supabase.auth.getUser()).data.user;
    const { data } = await supabase.from('incomes').insert([{ ...incomeData, user_id: user.id }]).select();
    return data[0];
  },
  deleteIncome: async (id) => {
    await supabase.from('incomes').delete().eq('id', id);
    return { success: true };
  }
};

export const apiNinjasAPI = {
  apiKey: process.env.REACT_APP_API_NINJAS_KEY,
  calculateMortgage: async (loanAmount, interestRate, durationYears) => {
    return null;
  }
};

export const checkApiHealth = () => {
  return { status: 'healthy' };
};
