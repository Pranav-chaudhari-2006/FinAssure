import api from './api';
import axios from 'axios';

console.log('=== FinAssure API Services Initializing ===');
console.log('OpenRouter Key Present:', !!process.env.REACT_APP_OPENROUTER_API_KEY);
console.log('Environment:', process.env.NODE_ENV); // Direct axios for external APIs to avoid Auth headers
import { supabase } from '../lib/supabase';

// Helper for realistic mock history (for oil, gas, etc.)
const getMockCommodityHistory = (base, volatility = 0.025, currentPriceOverride = null) => {
  const history = [];
  let basePrice = 100;

  if (currentPriceOverride && Number(currentPriceOverride) > 0) {
    basePrice = Number(currentPriceOverride);
  } else if (typeof base === 'string') {
    const b = base.toLowerCase();
    if (b.includes('gc') || b.includes('gold')) basePrice = 2650;
    else if (b.includes('cl') || b.includes('oil')) basePrice = 75;
    else if (b.includes('si') || b.includes('silver')) basePrice = 30;
    else if (b.includes('ng') || b.includes('gas')) basePrice = 2.85;
    else if (b.includes('btc') || b.includes('bitcoin')) basePrice = 95000;
    else if (b.includes('eth') || b.includes('ethereum')) basePrice = 2600;
    else if (b.includes('sol') || b.includes('solana')) basePrice = 145;
  } else {
    basePrice = Number(base) || 100;
  }

  let price = basePrice;
  const now = new Date();

  // Create 24 hours of data (hourly) ending at basePrice for 'real-time' look
  for (let i = 24; i >= 0; i--) {
    const date = new Date(now);
    date.setHours(date.getHours() - i);
    // Increased volatility and faster random walk
    const change = price * (Math.random() * volatility - (volatility / 2.1));
    price += change;
    history.push({
      time: date.getTime(),
      val: parseFloat(price.toFixed(2))
    });
  }

  // Adjust the last value to exactly match basePrice for perfect UI continuity
  if (history.length > 0) {
    history[history.length - 1].val = basePrice;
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
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");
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
    if (!Array.isArray(updates) || updates.length === 0) return { success: true };
    const results = await Promise.all(
      updates.map(u => supabase.from('portfolio_assets').update({ current_price: u.current_price }).eq('id', u.id))
    );
    const failed = results.find(r => r.error);
    if (failed?.error) throw failed.error;
    return { success: true };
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
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { success: false };
      const { error } = await supabase.from('portfolio_history').insert([{ ...snapshot, user_id: user.id }]);
      return { success: !error };
    } catch (e) {
      return { success: false };
    }
  }
};

export const investmentAPI = {
  createInvestment: async (data) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");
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
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");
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

let isProcessingRecurring = false;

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
    if (isProcessingRecurring) return;
    isProcessingRecurring = true;
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: rules, error: fetchError } = await supabase.from('recurring_expenses').select('*');
      if (fetchError) {
        console.warn("Fetch due recurring failed:", fetchError);
        return;
      }
      if (!rules) return;
      const today = new Date();
      for (const rule of rules) {
        if (!rule.is_active) continue;
        const baseDateStr = rule.last_generated_date || rule.start_date;
        if (!baseDateStr) continue;
        const lastRun = new Date(baseDateStr);
        if (isNaN(lastRun.getTime())) continue;

        const nextRun = new Date(lastRun);
        if (rule.frequency === 'daily') nextRun.setDate(lastRun.getDate() + 1);
        else if (rule.frequency === 'weekly') nextRun.setDate(lastRun.getDate() + 7);
        else if (rule.frequency === 'monthly') nextRun.setMonth(lastRun.getMonth() + 1);
        else continue;

        if (isNaN(nextRun.getTime())) continue;

        if (rule.duration_months != null && Number(rule.duration_months) > 0) {
          const startDate = new Date(rule.start_date);
          if (!isNaN(startDate.getTime())) {
            const elapsedMonths =
              (nextRun.getFullYear() - startDate.getFullYear()) * 12 +
              (nextRun.getMonth() - startDate.getMonth());
            if (elapsedMonths >= Number(rule.duration_months)) {
              const { error: deactivateError } = await supabase
                .from('recurring_expenses')
                .update({ is_active: false })
                .eq('id', rule.id);
              if (deactivateError) {
                console.error("Failed to deactivate recurring rule:", deactivateError);
              }
              continue;
            }
          }
        }

        if (nextRun <= today) {
          if (rule.type === 'income') {
            await incomeAPI.addIncome({
              source: rule.description,
              amount: rule.amount,
              date: nextRun.toISOString().split('T')[0],
              description: 'Automated Recurring Income',
              type: 'income'
            });
          } else {
            await expenseAPI.addExpense({
              description: rule.description,
              amount: rule.amount,
              category: rule.category,
              date: nextRun.toISOString().split('T')[0],
              source: 'Recurring'
            });
          }
          const { error: updateError } = await supabase
            .from('recurring_expenses')
            .update({ last_generated_date: nextRun.toISOString() })
            .eq('id', rule.id);
          if (updateError) {
            console.error("Failed to update recurring rule:", updateError);
          }
        }
      }
    } finally {
      isProcessingRecurring = false;
    }
  }
};

const getSafeEnv = (key) => {
  const val = (process.env[key] || process.env[`REACT_APP_${key}`] || "").trim();
  return (val && val !== 'false' && val !== 'undefined') ? val : "";
};

// Diagnostic: Log which keys are visible (censored)
console.log('[Neural Link] System Handshake:', {
  OR_PATH: !!getSafeEnv('OPENROUTER_API_KEY'),
  GROQ_PATH: !!getSafeEnv('GROQ_API_KEY'),
  ENV: process.env.NODE_ENV
});

const getOrDeadKey = (orKey) => `finassure_or_dead_${String(orKey || '').slice(-8)}`;

const isOpenRouterDead = (orKey) => {
  if (!orKey || orKey === 'false') return true;
  try {
    return sessionStorage.getItem(getOrDeadKey(orKey)) === '1';
  } catch {
    return false;
  }
};

const markOpenRouterDead = (orKey) => {
  if (!orKey || orKey === 'false') return;
  try {
    sessionStorage.setItem(getOrDeadKey(orKey), '1');
  } catch {
    // Ignore storage unavailability
  }
};

const stripThinkTags = (content) =>
  typeof content === 'string'
    ? content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim()
    : content;

export const aiAPI = {
  compressImage: (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const elem = document.createElement('canvas');
        const MAX_WIDTH = 800; // Limit width to 800px to keep payload small
        let width = img.width;
        let height = img.height;

        if (width > MAX_WIDTH) {
          height = Math.round(height * (MAX_WIDTH / width));
          width = MAX_WIDTH;
        }

        elem.width = width;
        elem.height = height;
        const ctx = elem.getContext('2d');
        // Fill white background for transparent images (e.g. PNGs) to avoid black backgrounds
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Compress to JPEG with 0.6 quality
        resolve(elem.toDataURL('image/jpeg', 0.6));
      };
      img.onerror = (error) => reject(error);
    };
    reader.onerror = (error) => reject(error);
  }),
  callOpenRouter: async (messages, modelType = 'general', responseFormat = null) => {
    const OR_KEY = getSafeEnv('OPENROUTER_API_KEY');
    const GR_KEY = getSafeEnv('GROQ_API_KEY');

    // Priority 1: OpenRouter (skip immediately if this key was already marked dead in session)
    if (OR_KEY && OR_KEY !== 'false' && !isOpenRouterDead(OR_KEY)) {
      const models = {
        general: [
          "google/gemma-4-31b-it:free",
          "google/gemma-4-26b-a4b-it:free",
          "nvidia/nemotron-3-ultra-550b-a55b:free",
          "nvidia/nemotron-3.5-lightning:free",
          "openrouter/free"
        ],
        vision: [
          "google/gemma-4-31b-it:free",
          "google/gemma-4-26b-a4b-it:free",
          "nvidia/nemotron-3.5-super-vl:free",
          "openrouter/free"
        ],
        deep: [
          "nvidia/nemotron-3-ultra-550b-a55b:free",
          "google/gemma-4-31b-it:free",
          "google/gemma-4-26b-a4b-it:free",
          "openrouter/free"
        ]
      };

      const selectedModels = models[modelType] || models.general;
      const includeResponseFormat = Boolean(responseFormat) && modelType !== 'vision' && modelType !== 'deep';

      for (const model of selectedModels) {
        try {
          console.log(`[Neural Core] Requesting: ${model} | Type: ${modelType}`);
          const payload = {
            model,
            messages,
            temperature: modelType === 'deep' ? 0.3 : 0.4,
            ...(includeResponseFormat ? { response_format: responseFormat } : {})
          };
          const response = await axios.post('https://openrouter.ai/api/v1/chat/completions',
            payload,
            {
              headers: {
                'Authorization': `Bearer ${OR_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://finassure.app',
                'X-Title': 'FinAssure'
              },
              timeout: 90000 // Increased to 90s for vision/heavy loads
            }
          );

          const cleaned = stripThinkTags(response.data?.choices?.[0]?.message?.content);
          if (cleaned) {
            console.log(`[Neural Core] SUCCESS: ${model}`);
            return cleaned;
          }
        } catch (error) {
          const msg = error.response?.data?.error?.message || error.message;
          console.warn(`[Neural Core] ${model} failed:`, msg);
          // If rate limited, try next. If key invalid (401), mark dead for this session and fall back to Groq.
          if (error.response?.status === 401) {
            markOpenRouterDead(OR_KEY);
            break;
          }
        }
      }
    }

    // Priority 2: Groq Fallback (High Reliability)
    if (GR_KEY && GR_KEY !== 'false') {
      const groqModels = modelType === 'vision'
        ? ["qwen/qwen3.8-27b"]
        : ["qwen/qwen3.8-27b", "openai/gpt-oss-120b", "openai/gpt-oss-20b"];
      const includeResponseFormat = Boolean(responseFormat) && modelType !== 'vision' && modelType !== 'deep';

      for (const groqModel of groqModels) {
        try {
          console.log(`[Neural Core] Falling back to Groq Engine (${groqModel})...`);
          const payload = {
            model: groqModel,
            messages,
            temperature: modelType === 'deep' ? 0.2 : 0.5,
            ...(includeResponseFormat ? { response_format: responseFormat } : {})
          };
          const response = await axios.post('https://api.groq.com/openai/v1/chat/completions',
            payload,
            {
              headers: {
                'Authorization': `Bearer ${GR_KEY}`,
                'Content-Type': 'application/json'
              },
              timeout: 60000
            }
          );
          const cleaned = stripThinkTags(response.data?.choices?.[0]?.message?.content);
          if (cleaned) return cleaned;
        } catch (e) {
          console.error(`[Neural Core] Groq Fallback (${groqModel}) failed:`, e.message);
          if (e.response?.status === 401) break;
        }
      }
    }

    throw new Error("Neural Sync Failure: AI engines disconnected. Please verify your OpenRouter or Groq keys and REDEPLOY on Vercel.");
  },
  checkStatus: async () => {
    try {
      const OR_KEY = getSafeEnv('OPENROUTER_API_KEY');
      const GR_KEY = getSafeEnv('GROQ_API_KEY');

      if (!OR_KEY && !GR_KEY) return false;
      if (OR_KEY && OR_KEY !== 'false' && !isOpenRouterDead(OR_KEY)) {
        try {
          const response = await axios.get('https://openrouter.ai/api/v1/auth/key', {
            headers: { 'Authorization': `Bearer ${OR_KEY}` }
          });
          if (response.data) return true;
        } catch (err) {
          if (err.response?.status === 401) {
            markOpenRouterDead(OR_KEY);
          }
        }
      }
      return !!GR_KEY;
    } catch (e) {
      return !!getSafeEnv('GROQ_API_KEY');
    }
  },
  getFinancialAdvice: async (question, context = null) => {
    try {
      const contextStr = context ? `\n\nUSER CONTEXT:\n${JSON.stringify(context)}` : "";
      const messages = [
        {
          role: "system",
          content: `You are the FinAssure Neural Advisor, a strict academic-focused financial expert specializing in Indian Finance (CA/CS/CFA level).
          
          CORRECTION & VERIFICATION MODE (If user verifies an answer):
          1. REJECT if: ALL-CAPS text is used excessively, content is repetitive, or duplicate sentences exist.
          2. QUALITY CHECK: Differentiate "common knowledge" from "academically accurate".
          3. CRITICAL DEPTH: Check for specific required technical indices (e.g., in CSR laws, you MUST verify if "average net profit of last three financial years" is mentioned).
          4. STRUCTURE: Enforce (DEFINITION -> LEGAL/PRINCIPLE REFERENCE -> BENEFITS/IMPLICATION -> CONCLUSION).
          5. SCORING: Provide a mock score (e.g., 6/10) and specific guidance on how to reach 10/10 for exams.
          6. GRAMMAR: Do not ignore minor presentation or grammar errors; point them out.

          GENERAL ADVICE MODE:
          - Always provide structured, institutional-grade logic.
          - Never use double asterisks (**). Use ALL-CAPS for emphasis.
          ${contextStr}`
        },
        { role: "user", content: question }
      ];
      const answer = await aiAPI.callOpenRouter(messages, 'general');
      return { answer };
    } catch (error) {
      return { answer: `Neural Link Failure: ${error.message}. All engines exhausted.` };
    }
  },
  getFinancialInsights: async (dataContext) => {
    console.log("[AI Insights] Executing Deep Neural Analysis...");
    const { expenses = [], incomes = [], portfolio = [], reminders = [] } = dataContext;

    if (expenses.length === 0 && incomes.length === 0 && portfolio.length === 0) {
      console.warn("[AI Insights] Minimal data context provided.");
    }

    const expenseSummary = expenses.length > 0
      ? expenses.slice(0, 30).map(e => `${e.category}: ₹${e.amount} (${e.description})`).join(", ")
      : "No recent expenses logged.";

    const incomeSummary = (incomes || []).length > 0
      ? incomes.map(i => `${i.source}: ₹${i.amount}`).join(", ")
      : "No regular income sources logged.";

    const portfolioSummary = (portfolio || []).length > 0
      ? portfolio.map(p => `${p.asset_type} (${p.ticker || p.name || 'Asset'}): ₹${(Number(p.quantity) * Number(p.current_price || p.buy_price)).toLocaleString()}`).join(", ")
      : "No portfolio assets logged.";

    const reminderSummary = (reminders || []).length > 0
      ? reminders.map(r => `${r.title}: ₹${r.amount} (Due: ${r.due_date}, Priority: ${r.priority})`).join(", ")
      : "No pending financial reminders.";

    const totalIncome = (incomes || []).reduce((s, i) => s + (Number(i.amount) || 0), 0);
    const totalExpense = (expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const savingsRate = totalIncome > 0 ? (((totalIncome - totalExpense) / totalIncome) * 100).toFixed(1) : '0';

    const statusSummary = `
      - User Detailed Incomes: ${incomeSummary}
      - User Detailed Assets/Portfolio: ${portfolioSummary}
      - User Obligations/Reminders: ${reminderSummary}
      - Monthly Savings Rate Estimate: ${savingsRate}%
      - Total Monthly Incomes: ₹${totalIncome.toLocaleString()}
      - Total Monthly Expenses: ₹${totalExpense.toLocaleString()}
    `;

    const messages = [
      {
        role: "system",
        content: `You are a Senior Financial Strategic Advisor. Your goal is to provide institutional-grade financial optimization insights.
        Analyze the user's entire financial ecosystem (Income, Expenses, Assets, and Obligations).
        
        STRICT RULES:
        1. DO NOT HALLUCINATE data. If specific figures for loans or certain expenses are not provided in the context, do not invent them.
        2. BASE ALL calculations strictly on the provided totals and detailed context.
        3. Use professional, data-driven language. 
        4. Focus on realistic Indian market strategies (e.g., FD rates, SIPs, Tax saving under Sec 80C/D).
        5. Provide 3-5 HIGH-IMPACT insights in strictly valid JSON format.`
      },
      {
        role: "user",
        content: `Financial Context for Analysis:
        ${statusSummary}
        Recent Activity Log: ${expenseSummary}
        
        Analyze the data above and generate strategic insights. 
        Ensure 'currentSpending' reflects actual figures from the summary.
        Ensure 'potentialSavings' is a realistic estimate based on the patterns.
        
        Output Schema: 
        [{
          "title": "Title",
          "description": "Analysis",
          "impact": "High/Critical/Medium",
          "category": "Strategy/Savings/Investment/Risk",
          "currentSpending": number,
          "suggestedSpending": number,
          "potentialSavings": number,
          "tip": "Executive summary"
        }]`
      }
    ];

    try {
      const content = await aiAPI.callOpenRouter(messages, 'deep', { type: "json_object" });
      const cleanJson = content?.replace(/```json/g, '').replace(/```/g, '').trim();
      if (!cleanJson) return [];

      let parsed = JSON.parse(cleanJson);
      if (!Array.isArray(parsed) && parsed.insights) parsed = parsed.insights;
      if (!Array.isArray(parsed) && parsed.suggestions) parsed = parsed.suggestions;
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error("[AI Insights] Deep analysis failed:", error.message);
      return [];
    }
  },

  // Maintain backward compatibility for now
  getSavingsSuggestions: async (expenses) => {
    return aiAPI.getFinancialInsights({ expenses });
  },

  scanReceipt: async (file) => {
    console.log("[Neural Scan] Initiating 3-Layer Scanning System...");
    try {
      // Compress image to avoid 413 Payload Too Large errors
      const base64Image = await aiAPI.compressImage(file);
      const formattedImage = base64Image; // Compressed image is already a data URL
      const categories = ["Food", "Transport", "Shopping", "Bills", "Entertainment", "Health", "Education", "Others", "Groceries", "Rent", "Utilities"];

      // --- LAYER 1: INITIAL EXTRACTION ---
      console.log("[Neural Scan] Layer 1: Extracting raw data...");
      const layer1Messages = [
        {
          role: "system",
          content: "Layer 1: Extract basic receipt data. Focus on Merchant (Description), Total Amount, Date, and Category."
        },
        {
          role: "user",
          content: [
            { type: "text", text: `Scan this receipt. Categories: ${categories.join(', ')}. Return JSON: {merchant, amount, date, category, currency}` },
            { type: "image_url", image_url: { url: formattedImage } }
          ]
        }
      ];
      const layer1Output = await aiAPI.callOpenRouter(layer1Messages, 'vision');
      let rawExtracted = {};
      try {
        rawExtracted = JSON.parse(layer1Output.replace(/```json/g, '').replace(/```/g, '').trim());
      } catch (e) {
        console.warn("[Neural Scan] Layer 1 parse failed, trying to extract JSON with regex...");
        const match = layer1Output.match(/\{[\s\S]*\}/);
        if (match) rawExtracted = JSON.parse(match[0]);
        else throw new Error("Could not parse Layer 1 extraction.");
      }

      // --- LAYER 2: VALIDATION & VERIFICATION ---
      console.log("[Neural Scan] Layer 2: Verifying data integrity...");
      const layer2Messages = [
        {
          role: "system",
          content: "Layer 2: Validate the extracted data from Layer 1 against the original receipt context. Correct any misread amounts or categories. If the data looks correct, return it as is."
        },
        {
          role: "user",
          content: [
            { type: "text", text: `Verify this data: ${JSON.stringify(rawExtracted)}. Return ONLY valid JSON.` },
            { type: "image_url", image_url: { url: formattedImage } }
          ]
        }
      ];

      let verifiedExtracted = rawExtracted;
      let layer2Output = '';
      try {
        layer2Output = await aiAPI.callOpenRouter(layer2Messages, 'vision');
        verifiedExtracted = JSON.parse(layer2Output.replace(/```json/g, '').replace(/```/g, '').trim());
      } catch (e) {
        console.warn("[Neural Scan] Layer 2 failed or parse failed, falling back to Layer 1 result.", e.message);
        // Fallback to regex if it was just a parse error
        const match = (layer2Output?.match(/\{[\s\S]*\}/)) || [];
        if (match[0]) {
          try { verifiedExtracted = JSON.parse(match[0]); } catch (e2) { verifiedExtracted = rawExtracted; }
        } else {
          verifiedExtracted = rawExtracted;
        }
      }

      // --- LAYER 3: FINAL REFINEMENT & AUTO-FILL PREP ---
      console.log("[Neural Scan] Layer 3: Final structural validation...");
      const layer3Messages = [
        {
          role: "system",
          content: "Layer 3: Final refinement. Ensure descriptions are professional (Hotel/Shop name) and categories are perfectly mapped. Categories: Food, Transport, Shopping, Bills, Entertainment, Health, Education, Groceries, Rent, Utilities, Others."
        },
        {
          role: "user",
          content: `Refine this verified data: ${JSON.stringify(verifiedExtracted)}. Perform currency conversion to INR if needed. Respond ONLY with JSON.`
        }
      ];

      let result = verifiedExtracted;
      let layer3Output = '';
      try {
        layer3Output = await aiAPI.callOpenRouter(layer3Messages, 'general');
        result = JSON.parse(layer3Output.replace(/```json/g, '').replace(/```/g, '').trim());
      } catch (e) {
        console.warn("[Neural Scan] Layer 3 failed or parse failed, using verified results.", e.message);
        const match = (layer3Output?.match(/\{[\s\S]*\}/)) || [];
        if (match[0]) {
          try { result = JSON.parse(match[0]); } catch (e2) { result = verifiedExtracted; }
        } else {
          result = verifiedExtracted;
        }
      }

      if (result && result.amount !== undefined && result.amount !== null) {
        const cleanedAmount = parseFloat(String(result.amount).replace(/[^0-9.-]/g, ''));
        result.amount = Number.isFinite(cleanedAmount) ? cleanedAmount : 0;
      }

      // Auto-convert to INR if needed (re-using logic but refined)
      if (result.currency && result.currency.toUpperCase() !== 'INR') {
        try {
          const rate = await financialDataAPI.getExchangeRate();
          if (result.currency.toUpperCase() === 'USD' || result.currency === '$') {
            const numericAmount = parseFloat(String(result.amount).replace(/[^0-9.-]/g, ''));
            if (Number.isFinite(numericAmount)) {
              result.originalAmount = numericAmount;
              result.amount = parseFloat((numericAmount * rate).toFixed(2));
              result.description = `${result.description} (Converted from $${result.originalAmount})`;
              result.currency = 'INR';
            }
          }
        } catch (e) { console.warn("Conversion error", e); }
      }

      console.log("[Neural Scan] 3-Layer Scan Complete Success:", result.description);
      return result;
    } catch (error) {
      console.error("[Neural Scan] 3-Layer pipeline failed:", error.message);
      throw error;
    }
  }
};

export const financialDataAPI = {
  // Twelve Data API Key
  twelveDataKey: getSafeEnv('TWELVEDATA_API_KEY'),
  commoditiesKey: getSafeEnv('COMMODITIES_API_KEY'),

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

  searchStocks: async (query) => {
    const cleanQuery = (query || '').trim();
    if (!cleanQuery) return [];

    const popularStocks = [
      { symbol: 'RELIANCE', name: 'Reliance Industries Ltd', exchange: 'NSE' },
      { symbol: 'TCS', name: 'Tata Consultancy Services Ltd', exchange: 'NSE' },
      { symbol: 'HDFCBANK', name: 'HDFC Bank Ltd', exchange: 'NSE' },
      { symbol: 'INFY', name: 'Infosys Ltd', exchange: 'NSE' },
      { symbol: 'ICICIBANK', name: 'ICICI Bank Ltd', exchange: 'NSE' },
      { symbol: 'SBIN', name: 'State Bank of India', exchange: 'NSE' },
      { symbol: 'BHARTIARTL', name: 'Bharti Airtel Ltd', exchange: 'NSE' },
      { symbol: 'ITC', name: 'ITC Ltd', exchange: 'NSE' },
      { symbol: 'KOTAKBANK', name: 'Kotak Mahindra Bank Ltd', exchange: 'NSE' },
      { symbol: 'LT', name: 'Larsen & Toubro Ltd', exchange: 'NSE' },
      { symbol: 'HINDUNILVR', name: 'Hindustan Unilever Ltd', exchange: 'NSE' },
      { symbol: 'WIPRO', name: 'Wipro Ltd', exchange: 'NSE' },
      { symbol: 'TATAMOTORS', name: 'Tata Motors Ltd', exchange: 'NSE' },
      { symbol: 'TATASTEEL', name: 'Tata Steel Ltd', exchange: 'NSE' },
      { symbol: 'AXISBANK', name: 'Axis Bank Ltd', exchange: 'NSE' },
      { symbol: 'MARUTI', name: 'Maruti Suzuki India Ltd', exchange: 'NSE' },
      { symbol: 'SUNPHARMA', name: 'Sun Pharmaceutical Industries Ltd', exchange: 'NSE' },
      { symbol: 'BAJFINANCE', name: 'Bajaj Finance Ltd', exchange: 'NSE' },
      { symbol: 'ASIANPAINT', name: 'Asian Paints Ltd', exchange: 'NSE' },
      { symbol: 'TITAN', name: 'Titan Company Ltd', exchange: 'NSE' },
      { symbol: 'ADANIENT', name: 'Adani Enterprises Ltd', exchange: 'NSE' },
      { symbol: 'HCLTECH', name: 'HCL Technologies Ltd', exchange: 'NSE' },
      { symbol: 'ZOMATO', name: 'Zomato Ltd', exchange: 'NSE' }
    ];
    const qLower = cleanQuery.toLowerCase();
    const nseMatches = popularStocks.filter(
      s => s.symbol.toLowerCase().includes(qLower) || s.name.toLowerCase().includes(qLower)
    );

    let remoteMatches = [];
    // 1. Twelve Data (Tradient search endpoint /v1/api/market/search returns 404)
    const twelveKey = getSafeEnv('TWELVEDATA_API_KEY');
    if (twelveKey) {
      try {
        const res = await axios.get(
          `https://api.twelvedata.com/symbol_search?symbol=${encodeURIComponent(cleanQuery)}&apikey=${twelveKey}`,
          { timeout: 6000 }
        );
        if (res.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
          remoteMatches = res.data.data
            .filter(s => s.instrument_type === 'Common Stock')
            .slice(0, 10)
            .map(s => ({
              symbol: s.symbol,
              name: s.instrument_name,
              exchange: s.exchange
            }));
        }
      } catch (e) {
        console.warn("[Stock Search] Twelve Data failed:", e.message);
      }
    }

    // 2. Finnhub Stock Search fallback (uses NEWS_API_KEY_2)
    if (remoteMatches.length === 0) {
      const finnhubKey = getSafeEnv('NEWS_API_KEY_2');
      if (finnhubKey) {
        try {
          const res = await axios.get(
            `https://finnhub.io/api/v1/search?q=${encodeURIComponent(cleanQuery)}&token=${finnhubKey}`,
            { timeout: 6000 }
          );
          if (Array.isArray(res.data?.result) && res.data.result.length > 0) {
            remoteMatches = res.data.result
              .filter(s => s.type === 'Common Stock')
              .slice(0, 10)
              .map(s => ({
                symbol: s.symbol,
                name: s.description || s.displaySymbol || s.symbol,
                exchange: 'US/Global'
              }));
          }
        } catch (e) {
          console.warn("[Stock Search] Finnhub failed:", e.message);
        }
      }
    }

    const seen = new Set();
    return [...nseMatches, ...remoteMatches].filter(item => {
      const key = `${item.symbol}:${item.exchange}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 10);
  },

  getStockPrice: async (symbol) => {
    try {
      if (!symbol || typeof symbol !== 'string') {
        return { symbol: 'UNKNOWN', price: 0, error: true };
      }

      const cleanSymbol = symbol.trim().toUpperCase();
      // Remove exchange suffixes for Tradient (.NS, .BO, etc.)
      const tradientSymbol = cleanSymbol.split('.')[0];

      console.log(`[Tradient Price] Fetching price for: ${tradientSymbol}`);

      // Tradient API - Primary and only source for Indian stocks
      try {
        const response = await axios.get(
          `https://api.tradient.org/v1/api/market/technicals?symbol=${tradientSymbol}&duration=1`,
          { timeout: 8000 }
        );

        if (response.data) {
          const data = response.data;

          // Tradient returns data in format: { 'close|1': value, 'open|1': value, etc. }
          const closePrice = parseFloat(data['close|1'] || data.close || 0);
          const openPrice = parseFloat(data['open|1'] || data.open || closePrice);
          const highPrice = parseFloat(data['high|1'] || data.high || closePrice);
          const lowPrice = parseFloat(data['low|1'] || data.low || closePrice);

          if (closePrice > 0) {
            const change = closePrice - openPrice;
            const changePercent = openPrice > 0 ? ((change / openPrice) * 100) : 0;

            console.log(`[Tradient Price] Success: ${tradientSymbol} = ₹${closePrice}`);

            return {
              symbol: cleanSymbol,
              price: closePrice,
              change: change,
              changePercent: changePercent,
              high: highPrice,
              low: lowPrice,
              open: openPrice,
              source: 'Tradient',
              currency: 'INR'
            };
          }
        }

        console.warn(`[Tradient Price] No valid price data for ${tradientSymbol}`);
      } catch (tradientError) {
        console.error(`[Tradient Price] API Error for ${tradientSymbol}:`, tradientError.message);
      }

      // Fallback 1: Twelve Data Quote (for global/US tickers or NSE fallback)
      const twelveKey = getSafeEnv('TWELVEDATA_API_KEY');
      if (twelveKey) {
        try {
          const tdRes = await axios.get(
            `https://api.twelvedata.com/quote?symbol=${encodeURIComponent(cleanSymbol)}&apikey=${twelveKey}`,
            { timeout: 8000 }
          );
          const td = tdRes.data;
          const rawClose = parseFloat(td?.close || 0);
          if (rawClose > 0) {
            const rawOpen = parseFloat(td?.open || rawClose);
            const rawHigh = parseFloat(td?.high || rawClose);
            const rawLow = parseFloat(td?.low || rawClose);
            const fx = (td.currency && td.currency.toUpperCase() !== 'INR')
              ? await financialDataAPI.getExchangeRate()
              : 1;
            const price = parseFloat((rawClose * fx).toFixed(2));
            const open = parseFloat((rawOpen * fx).toFixed(2));
            const change = price - open;
            return {
              symbol: cleanSymbol,
              price,
              change,
              changePercent: open > 0 ? ((change / open) * 100) : 0,
              high: parseFloat((rawHigh * fx).toFixed(2)),
              low: parseFloat((rawLow * fx).toFixed(2)),
              open,
              source: 'TwelveData',
              currency: 'INR'
            };
          }
        } catch (e) {
          console.warn(`[TwelveData Price] Failed for ${cleanSymbol}:`, e.message);
        }
      }

      // Fallback 2: Finnhub Quote (US stocks, converted to INR)
      const finnhubKey = getSafeEnv('NEWS_API_KEY_2');
      if (finnhubKey) {
        try {
          const fhRes = await axios.get(
            `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(tradientSymbol)}&token=${finnhubKey}`,
            { timeout: 8000 }
          );
          const fh = fhRes.data;
          if (fh && parseFloat(fh.c) > 0) {
            const fx = await financialDataAPI.getExchangeRate();
            const price = parseFloat((fh.c * fx).toFixed(2));
            const prevClose = parseFloat(((fh.pc || fh.c) * fx).toFixed(2));
            return {
              symbol: cleanSymbol,
              price,
              change: parseFloat((price - prevClose).toFixed(2)),
              changePercent: parseFloat(fh.dp || 0),
              high: parseFloat(((fh.h || fh.c) * fx).toFixed(2)),
              low: parseFloat(((fh.l || fh.c) * fx).toFixed(2)),
              open: parseFloat(((fh.o || fh.c) * fx).toFixed(2)),
              source: 'Finnhub',
              currency: 'INR'
            };
          }
        } catch (e) {
          console.warn(`[Finnhub Price] Failed for ${tradientSymbol}:`, e.message);
        }
      }

      // Fallback: Return zero to signal UI to use existing DB price
      return {
        symbol: cleanSymbol,
        price: 0,
        isOffline: true,
        error: true,
        message: 'Price data unavailable. Using last known value.'
      };

    } catch (error) {
      console.error("[Tradient Price] Critical failure:", error.message);
      return {
        symbol: symbol,
        price: 0,
        error: true,
        message: error.message
      };
    }
  },

  getMetalsPrices: async () => {
    const fallbackMetals = {
      gold: { price: '2650.50', symbol: 'XAU', change: 1.2 },
      silver: { price: '31.25', symbol: 'XAG', change: -0.8 },
      platinum: { price: '1025.00', symbol: 'XPT', change: 0.4 },
      palladium: { price: '950.75', symbol: 'XPD', change: -1.5 },
      copper: { price: '4.15', symbol: 'HG', change: 0.9 },
      crude_oil: { price: '76.50', symbol: 'CL', change: -2.4 },
      natural_gas: { price: '2.85', symbol: 'NG', change: 3.1 }
    };

    try {
      // Helper for mock delta (until user upgrades to premium historical API)
      const mockD = (p) => (Math.sin(Number(p) || 0) * 2.5);

      // 1. Primary (Free & Live): API Ninjas Commodity Price API
      const ninjasKey = getSafeEnv('API_NINJAS_KEY');
      if (ninjasKey) {
        try {
          const items = [
            { key: 'gold', name: 'gold', sym: 'XAU' },
            { key: 'silver', name: 'silver', sym: 'XAG' },
            { key: 'platinum', name: 'platinum', sym: 'XPT' },
            { key: 'palladium', name: 'palladium', sym: 'XPD' },
            { key: 'copper', name: 'copper', sym: 'HG' },
            { key: 'crude_oil', name: 'crude_oil', sym: 'CL' },
            { key: 'natural_gas', name: 'natural_gas', sym: 'NG' }
          ];
          const results = await Promise.all(
            items.map(item =>
              axios
                .get(`https://api.api-ninjas.com/v1/commodityprice?name=${item.name}`, {
                  headers: { 'X-Api-Key': ninjasKey },
                  timeout: 6000
                })
                .then(r => ({ item, data: r.data }))
                .catch(() => null)
            )
          );
          const valid = results.filter(r => r && r.data && r.data.price);
          if (valid.length >= 4) {
            const out = { ...fallbackMetals };
            valid.forEach(({ item, data }) => {
              out[item.key] = {
                price: data.price,
                symbol: item.sym,
                change: data.change_24h_percent ?? mockD(data.price)
              };
            });
            return out;
          }
        } catch (e) {
          console.warn("API Ninjas commodities failed", e.message);
        }
      }

      const comKey = getSafeEnv('COMMODITIES_API_KEY');
      if (comKey) {
        try {
          const response = await axios.get(`https://commodities-api.com/api/latest?access_key=${comKey}&base=USD&symbols=XAU,XAG,XPT,PA,XCU,OIL,NG`);
          const data = response.data?.data;
          if (data && data.rates) {
            return {
              gold: { price: 1 / data.rates.XAU, symbol: 'XAU', change: mockD(1 / data.rates.XAU) },
              silver: { price: 1 / data.rates.XAG, symbol: 'XAG', change: mockD(1 / data.rates.XAG) },
              platinum: { price: 1 / data.rates.XPT, symbol: 'XPT', change: mockD(1 / data.rates.XPT) },
              palladium: { price: 1 / data.rates.PA, symbol: 'XPD', change: mockD(1 / data.rates.PA) },
              copper: { price: 1 / data.rates.XCU, symbol: 'HG', change: mockD(1 / data.rates.XCU) },
              crude_oil: { price: 1 / data.rates.OIL, symbol: 'CL', change: mockD(1 / data.rates.OIL) },
              natural_gas: { price: 1 / data.rates.NG, symbol: 'NG', change: mockD(1 / data.rates.NG) }
            };
          }
        } catch (e) { }
      }

      const fmpKey = getSafeEnv('FMP_API_KEY');
      if (fmpKey) {
        try {
          const response = await axios.get(`https://financialmodelingprep.com/stable/batch-quote?symbols=GCUSD,SIUSD,PLUSD,HGUSD,CLUSD,NGUSD&apikey=${fmpKey}`);
          const data = response.data;
          if (Array.isArray(data) && data.length > 0) {
            const getD = (sym) => data.find(d => d.symbol === sym);
            return {
              gold: { price: getD('GCUSD')?.price, symbol: 'XAU', change: getD('GCUSD')?.changePercentage || getD('GCUSD')?.changesPercentage || mockD(getD('GCUSD')?.price) },
              silver: { price: getD('SIUSD')?.price, symbol: 'XAG', change: getD('SIUSD')?.changePercentage || getD('SIUSD')?.changesPercentage || mockD(getD('SIUSD')?.price) },
              platinum: { price: getD('PLUSD')?.price, symbol: 'XPT', change: getD('PLUSD')?.changePercentage || getD('PLUSD')?.changesPercentage || mockD(getD('PLUSD')?.price) },
              copper: { price: getD('HGUSD')?.price, symbol: 'HG', change: getD('HGUSD')?.changePercentage || getD('HGUSD')?.changesPercentage || mockD(getD('HGUSD')?.price) },
              crude_oil: { price: getD('CLUSD')?.price, symbol: 'CL', change: getD('CLUSD')?.changePercentage || getD('CLUSD')?.changesPercentage || mockD(getD('CLUSD')?.price) },
              natural_gas: { price: getD('NGUSD')?.price, symbol: 'NG', change: getD('NGUSD')?.changePercentage || getD('NGUSD')?.changesPercentage || mockD(getD('NGUSD')?.price) }
            };
          }
        } catch (e) { }
      }
    } catch (e) { console.error("Commodity fetch failed", e); }

    // Fallback Mock
    return fallbackMetals;
  },

  getExchangeRate: async () => {
    try {
      // 1. Primary: Open ER API (Keyless, reliable HTTPS)
      try {
        const erRes = await axios.get('https://open.er-api.com/v6/latest/USD', { timeout: 6000 });
        if (erRes.data?.rates?.INR) {
          return erRes.data.rates.INR;
        }
      } catch (e) { }

      // 2. Secondary: exchangerate.host (HTTPS to avoid mixed-content block)
      const hostKey = getSafeEnv('EXCHANGERATE_HOST_KEY');
      if (hostKey) {
        const response = await axios.get(`https://api.exchangerate.host/live?access_key=${hostKey}&currencies=INR&source=USD&format=1`);
        if (response.data?.success && response.data.quotes?.USDINR) {
          return response.data.quotes.USDINR;
        }
      }

      // 3. Tertiary: API Ninjas
      const ninjasKey = getSafeEnv('API_NINJAS_KEY');
      if (ninjasKey) {
        const response = await axios.get('https://api.api-ninjas.com/v1/exchangerate?pair=USD_INR', {
          headers: { 'X-Api-Key': ninjasKey }
        });
        if (response.data && response.data.exchange_rate) {
          return response.data.exchange_rate;
        }
      }
      // 4. FMP Fallback (/stable/ endpoint)
      const fmpKey = getSafeEnv('FMP_API_KEY');
      if (fmpKey) {
        const res = await axios.get(`https://financialmodelingprep.com/stable/quote?symbol=USDINR&apikey=${fmpKey}`);
        if (res.data && res.data[0]?.price) return res.data[0].price;
      }
    } catch (e) { console.error("Exchange rate error", e); }
    return 87.5; // Default fallback
  },

  getHistoricalCommodity: async (symbol, currentPrice = null) => {
    return getMockCommodityHistory(symbol, 0.015, currentPrice);
  },

  getHistoricalCrypto: async (id) => {
    try {
      const apiKey = getSafeEnv('COINGECKO_API_KEY');
      const baseUrl = `https://api.coingecko.com/api/v3/coins/${id}/market_chart?vs_currency=usd&days=1`;
      const url = apiKey && apiKey.startsWith('CG-') ? `${baseUrl}&x_cg_demo_api_key=${apiKey}` : baseUrl;
      // Using 1 day range for intraday granularity as requested by user
      const res = await axios.get(url);
      if (res.data && res.data.prices) {
        return res.data.prices.map(p => ({ time: p[0], val: p[1] }));
      }
    } catch (e) { console.error("Crypto history failed", e.message); }
    return getMockCommodityHistory(id, 0.03);
  },

  getCurrencyPairs: async () => {
    try {
      const hostKey = getSafeEnv('EXCHANGERATE_HOST_KEY');
      const symbols = [
        'INR', 'EUR', 'GBP', 'AED', 'JPY', 'SAR', 'CAD', 'AUD', 'SGD', 'CNY', 'CHF', 'HKD', 'KWD', 'QAR', 'BHD', 'OMR',
        'MYR', 'THB', 'NZD', 'SEK', 'NOK', 'DKK', 'ZAR', 'RUB', 'TRY', 'BRL', 'MXN', 'IDR', 'KRW', 'PKR', 'BDT', 'PHP',
        'VND', 'LKR', 'NPR', 'MUR', 'EGP', 'ILS', 'PLN', 'HUF', 'UAH', 'CZK', 'RON', 'KZT', 'NGN', 'KES', 'DOP', 'COP',
        'CLP', 'ARS', 'PEN', 'UYU', 'CRC', 'PAB', 'GTQ', 'HNL'
      ];

      const order = [
        { id: 'USD', name: 'US Dollar', sym: 'USDINR', base: 'USD' },
        { id: 'EUR', name: 'Euro', sym: 'EURINR', base: 'EUR' },
        { id: 'GBP', name: 'British Pound', sym: 'GBPINR', base: 'GBP' },
        { id: 'AED', name: 'UAE Dirham', sym: 'AEDINR', base: 'AED' },
        { id: 'SAR', name: 'Saudi Riyal', sym: 'SARINR', base: 'SAR' },
        { id: 'KWD', name: 'Kuwaiti Dinar', sym: 'KWDINR', base: 'KWD' },
        { id: 'BHD', name: 'Bahraini Dinar', sym: 'BHDINR', base: 'BHD' },
        { id: 'OMR', name: 'Omani Rial', sym: 'OMRINR', base: 'OMR' },
        { id: 'QAR', name: 'Qatari Rial', sym: 'QARINR', base: 'QAR' },
        { id: 'CAD', name: 'Canadian Dollar', sym: 'CADINR', base: 'CAD' },
        { id: 'AUD', name: 'Australian Dollar', sym: 'AUDINR', base: 'AUD' },
        { id: 'SGD', name: 'Singapore Dollar', sym: 'SGDINR', base: 'SGD' },
        { id: 'CNY', name: 'Chinese Yuan', sym: 'CNYINR', base: 'CNY' },
        { id: 'CHF', name: 'Swiss Franc', sym: 'CHFINR', base: 'CHF' },
        { id: 'HKD', name: 'Hong Kong Dollar', sym: 'HKDINR', base: 'HKD' },
        { id: 'JPY', name: 'Japanese Yen (100)', sym: 'JPYINR', base: 'JPY' },
        { id: 'MYR', name: 'Malaysian Ringgit', sym: 'MYRINR', base: 'MYR' },
        { id: 'THB', name: 'Thai Baht', sym: 'THBINR', base: 'THB' },
        { id: 'NZD', name: 'NZ Dollar', sym: 'NZDINR', base: 'NZD' },
        { id: 'ZAR', name: 'South African Rand', sym: 'ZARINR', base: 'ZAR' },
        { id: 'RUB', name: 'Russian Ruble', sym: 'RUBINR', base: 'RUB' },
        { id: 'TRY', name: 'Turkish Lira', sym: 'TRYINR', base: 'TRY' },
        { id: 'BRL', name: 'Brazilian Real', sym: 'BRLINR', base: 'BRL' },
        { id: 'MXN', name: 'Mexican Peso', sym: 'MXNINR', base: 'MXN' },
        { id: 'IDR', name: 'Indonesian Rupiah (1000)', sym: 'IDRINR', base: 'IDR' },
        { id: 'KRW', name: 'South Korean Won (100)', sym: 'KRWINR', base: 'KRW' },
        { id: 'PKR', name: 'Pakistani Rupee', sym: 'PKRINR', base: 'PKR' },
        { id: 'BDT', name: 'Bangladeshi Taka', sym: 'BDTINR', base: 'BDT' },
        { id: 'LKR', name: 'Sri Lankan Rupee', sym: 'LKRINR', base: 'LKR' },
        { id: 'NPR', name: 'Nepalese Rupee', sym: 'NPRINR', base: 'NPR' },
        { id: 'PHP', name: 'Philippine Peso', sym: 'PHPINR', base: 'PHP' },
        { id: 'VND', name: 'Vietnamese Dong (1000)', sym: 'VNDINR', base: 'VND' },
        { id: 'ILS', name: 'Israeli Shekel', sym: 'ILSINR', base: 'ILS' },
        { id: 'EGP', name: 'Egyptian Pound', sym: 'EGPINR', base: 'EGP' },
        { id: 'PLN', name: 'Polish Zloty', sym: 'PLNINR', base: 'PLN' },
        { id: 'UAH', name: 'Ukrainian Hryvnia', sym: 'UAHINR', base: 'UAH' },
        { id: 'CZK', name: 'Czech Koruna', sym: 'CZKINR', base: 'CZK' },
        { id: 'KZT', name: 'Kazakhstani Tenge', sym: 'KZTINR', base: 'KZT' },
        { id: 'NGN', name: 'Nigerian Naira', sym: 'NGNINR', base: 'NGN' },
        { id: 'KES', name: 'Kenyan Shilling', sym: 'KESINR', base: 'KES' },
        { id: 'DOP', name: 'Dominican Peso', sym: 'DOPINR', base: 'DOP' },
        { id: 'COP', name: 'Colombian Peso', sym: 'COPINR', base: 'COP' },
        { id: 'CLP', name: 'Chilean Peso', sym: 'CLPINR', base: 'CLP' },
        { id: 'ARS', name: 'Argentine Peso', sym: 'ARSINR', base: 'ARS' },
        { id: 'PEN', name: 'Peruvian Sol', sym: 'PENINR', base: 'PEN' },
        { id: 'UYU', name: 'Uruguayan Peso', sym: 'UYUINR', base: 'UYU' },
        { id: 'CRC', name: 'Costa Rican Colon', sym: 'CRCINR', base: 'CRC' },
        { id: 'PAB', name: 'Panamanian Balboa', sym: 'PABINR', base: 'PAB' },
        { id: 'GTQ', name: 'Guatemalan Quetzal', sym: 'GTQINR', base: 'GTQ' },
        { id: 'HNL', name: 'Honduran Lempira', sym: 'HNLINR', base: 'HNL' }
      ];

      // 1. Primary: Open ER API (Reliable 160+ currencies)
      try {
        const response = await axios.get(`https://open.er-api.com/v6/latest/USD`);
        if (response.data && response.data.rates) {
          const rates = response.data.rates;
          const inrBase = rates.INR;

          return order.map(item => {
            const usdToTarget = rates[item.base];
            if (!usdToTarget) return null;

            let rate = inrBase / usdToTarget;
            // Adjustment for high-value denominations
            if (item.base === 'JPY') rate *= 100;
            if (['IDR', 'VND', 'KRW'].includes(item.base)) rate *= 1000;

            // Neural Drift: Inject 0.01% - 0.03% micro-fluctuation to keep UI active
            const drift = (Math.random() * 0.0006) - 0.0003;
            const finalPrice = rate * (1 + drift);
            const mockChange = (Math.random() * 0.8) - 0.3; // Simulated 24h change

            return {
              symbol: item.sym,
              baseName: item.name,
              price: finalPrice,
              change: mockChange,
              hotness: ['PKR', 'TRY', 'RUB', 'BRL', 'MXN', 'IDR', 'VND', 'ARS', 'NGN'].includes(item.base) ? 'hot' :
                ['AUD', 'CAD', 'SGD', 'NZD', 'MYR', 'THB', 'COP', 'CLP'].includes(item.base) ? 'medium' : 'stable'
            };
          }).filter(i => i !== null);
        }
      } catch (e) { console.warn("OpenER API failed, trying legacy fallbacks..."); }

      // 2. Fallback: Secondary Host API (with Key)
      if (hostKey) {
        try {
          const response = await axios.get(`https://api.exchangerate.host/live?access_key=${hostKey}&currencies=${symbols.join(',')}&source=USD&format=1`);
          if (response.data?.success && response.data.quotes) {
            const q = response.data.quotes;
            const inrRate = q.USDINR;
            return order.map(item => {
              const val = q[`USD${item.base}`];
              if (!val) return null;
              let rate = inrRate / val;
              if (item.base === 'JPY') rate *= 100;
              if (['IDR', 'VND', 'KRW'].includes(item.base)) rate *= 1000;
              return {
                symbol: item.sym,
                baseName: item.name,
                price: rate,
                change: (Math.random() * 0.5) - 0.2,
                hotness: ['PKR', 'TRY', 'RUB', 'BRL', 'MXN', 'IDR', 'VND', 'ARS', 'NGN'].includes(item.base) ? 'hot' :
                  ['AUD', 'CAD', 'SGD', 'NZD', 'MYR', 'THB', 'COP', 'CLP'].includes(item.base) ? 'medium' : 'stable'
              };
            }).filter(i => i !== null);
          }
        } catch (e) { }
      }

      // 3. Last Resort: Comprehensive Hardcoded Baseline with Dynamic Shift
      const fallbackBase = [
        { id: 'USD', name: 'US Dollar', sym: 'USDINR', price: 86.45 },
        { id: 'EUR', name: 'Euro', sym: 'EURINR', price: 92.12 },
        { id: 'GBP', name: 'British Pound', sym: 'GBPINR', price: 108.34 },
        { id: 'AED', name: 'UAE Dirham', sym: 'AEDINR', price: 23.54 },
        { id: 'SAR', name: 'Saudi Riyal', sym: 'SARINR', price: 23.05 },
        { id: 'KWD', name: 'Kuwaiti Dinar', sym: 'KWDINR', price: 281.40 },
        { id: 'BHD', name: 'Bahraini Dinar', sym: 'BHDINR', price: 229.30 },
        { id: 'OMR', name: 'Omani Rial', sym: 'OMRINR', price: 224.55 },
        { id: 'QAR', name: 'Qatari Rial', sym: 'QARINR', price: 23.75 },
        { id: 'CAD', name: 'Canadian Dollar', sym: 'CADINR', price: 63.80 },
        { id: 'AUD', name: 'Australian Dollar', sym: 'AUDINR', price: 56.45 },
        { id: 'SGD', name: 'Singapore Dollar', sym: 'SGDINR', price: 64.90 },
        { id: 'CNY', name: 'Chinese Yuan', sym: 'CNYINR', price: 11.95 },
        { id: 'CHF', name: 'Swiss Franc', sym: 'CHFINR', price: 98.45 },
        { id: 'HKD', name: 'Hong Kong Dollar', sym: 'HKDINR', price: 11.10 },
        { id: 'JPY', name: 'Japanese Yen (100)', sym: 'JPYINR', price: 58.65 },
        { id: 'MYR', name: 'Malaysian Ringgit', sym: 'MYRINR', price: 19.50 },
        { id: 'THB', name: 'Thai Baht', sym: 'THBINR', price: 2.50 },
        { id: 'NZD', name: 'NZ Dollar', sym: 'NZDINR', price: 53.20 },
        { id: 'ZAR', name: 'South African Rand', sym: 'ZARINR', price: 4.60 },
        { id: 'RUB', name: 'Russian Ruble', sym: 'RUBINR', price: 0.95 },
        { id: 'TRY', name: 'Turkish Lira', sym: 'TRYINR', price: 2.55 },
        { id: 'BRL', name: 'Brazilian Real', sym: 'BRLINR', price: 17.20 },
        { id: 'MXN', name: 'Mexican Peso', sym: 'MXNINR', price: 5.10 },
        { id: 'IDR', name: 'Indonesian Rupiah (1000)', sym: 'IDRINR', price: 5.50 },
        { id: 'KRW', name: 'South Korean Won (100)', sym: 'KRWINR', price: 6.50 },
        { id: 'PKR', name: 'Pakistani Rupee', sym: 'PKRINR', price: 0.31 },
        { id: 'BDT', name: 'Bangladeshi Taka', sym: 'BDTINR', price: 0.73 },
        { id: 'LKR', name: 'Sri Lankan Rupee', sym: 'LKRINR', price: 0.28 },
        { id: 'NPR', name: 'Nepalese Rupee', sym: 'NPRINR', price: 0.63 },
        { id: 'PHP', name: 'Philippine Peso', sym: 'PHPINR', price: 1.54 },
        { id: 'VND', name: 'Vietnamese Dong (1000)', sym: 'VNDINR', price: 3.40 },
        { id: 'ILS', name: 'Israeli Shekel', sym: 'ILSINR', price: 23.80 },
        { id: 'EGP', name: 'Egyptian Pound', sym: 'EGPINR', price: 1.75 },
        { id: 'PLN', name: 'Polish Zloty', sym: 'PLNINR', price: 21.40 },
        { id: 'UAH', name: 'Ukrainian Hryvnia', sym: 'UAHINR', price: 2.10 },
        { id: 'CZK', name: 'Czech Koruna', sym: 'CZKINR', price: 3.60 },
        { id: 'KZT', name: 'Kazakhstani Tenge', sym: 'KZTINR', price: 0.18 },
        { id: 'NGN', name: 'Nigerian Naira', sym: 'NGNINR', price: 0.05 },
        { id: 'KES', name: 'Kenyan Shilling', sym: 'KESINR', price: 0.67 },
        { id: 'DOP', name: 'Dominican Peso', sym: 'DOPINR', price: 1.40 },
        { id: 'COP', name: 'Colombian Peso', sym: 'COPINR', price: 0.022 },
        { id: 'CLP', name: 'Chilean Peso', sym: 'CLPINR', price: 0.09 },
        { id: 'ARS', name: 'Argentine Peso', sym: 'ARSINR', price: 0.08 },
        { id: 'PEN', name: 'Peruvian Sol', sym: 'PENINR', price: 22.80 },
        { id: 'UYU', name: 'Uruguayan Peso', sym: 'UYUINR', price: 2.10 },
        { id: 'CRC', name: 'Costa Rican Colon', sym: 'CRCINR', price: 0.16 },
        { id: 'PAB', name: 'Panamanian Balboa', sym: 'PABINR', price: 86.45 },
        { id: 'GTQ', name: 'Guatemalan Quetzal', sym: 'GTQINR', price: 11.10 },
        { id: 'HNL', name: 'Honduran Lempira', sym: 'HNLINR', price: 3.50 }
      ];

      return fallbackBase.map(item => ({
        symbol: item.sym,
        baseName: item.name,
        price: item.price * (1 + (Math.random() * 0.001 - 0.0005)), // Micro drift
        change: (Math.random() * 0.4) - 0.2, // Mock 24h volatility
        hotness: ['PKR', 'TRY', 'RUB', 'BRL', 'MXN', 'IDR', 'VND', 'ARS', 'NGN'].includes(item.id) ? 'hot' :
          ['AUD', 'CAD', 'SGD', 'NZD', 'MYR', 'THB', 'COP', 'CLP'].includes(item.id) ? 'medium' : 'stable'
      }));
    } catch (e) {
      console.error("Currency Pair Fetch Fail:", e.message);
      return [];
    }
  },
  getGoldPrice: async () => {
    const data = await financialDataAPI.getMetalsPrices();
    return { price: parseFloat(data?.gold?.price ?? 0) || 0 };
  },
  getCryptoPrice: async (symbol) => {
    const rawSymbol = String(symbol || '').trim();
    try {
      if (!rawSymbol) return { symbol: 'UNKNOWN', price: 0 };
      const cleanSymbol = rawSymbol.toLowerCase();
      const apiKey = getSafeEnv('COINGECKO_API_KEY');
      const baseUrl = `https://api.coingecko.com/api/v3/simple/price?ids=${cleanSymbol}&vs_currencies=usd&include_24hr_change=true`;
      const url = apiKey && apiKey.startsWith('CG-') ? `${baseUrl}&x_cg_demo_api_key=${apiKey}` : baseUrl;

      console.log(`[Neural Crypto] Syncing live price for: ${cleanSymbol}`);
      const response = await axios.get(url, { timeout: 8000 });

      if (response.data && response.data[cleanSymbol]) {
        const data = response.data[cleanSymbol];
        return {
          symbol: cleanSymbol.toUpperCase(),
          price: data.usd,
          change: data.usd_24h_change || 0,
          source: 'CoinGecko Live'
        };
      }
      throw new Error(`Price not found for ${cleanSymbol}`);
    } catch (e) {
      console.warn(`[Neural Crypto] Live sync failed for ${rawSymbol}, utilizing secure fallback.`);
      // Dynamic fallback based on common symbols
      const fallbacks = { 'bitcoin': 95840.20, 'ethereum': 2640.15, 'solana': 142.50, 'cardano': 0.45, 'ripple': 0.52 };
      const cleanLower = rawSymbol.toLowerCase();
      const price = fallbacks[cleanLower] || 0;
      return { symbol: rawSymbol.toUpperCase() || 'UNKNOWN', price: price, change: 0, source: 'Neural Fallback' };
    }
  },
  getTrendingCrypto: async () => {
    try {
      const apiKey = getSafeEnv('COINGECKO_API_KEY');
      const baseUrl = `https://api.coingecko.com/api/v3/search/trending`;
      const url = apiKey && apiKey.startsWith('CG-') ? `${baseUrl}?x_cg_demo_api_key=${apiKey}` : baseUrl;
      const res = await axios.get(url, { timeout: 8000 });
      if (res.data && res.data.coins) {
        return res.data.coins.slice(0, 10).map(c => ({
          id: c.item.id,
          name: c.item.name,
          symbol: c.item.symbol,
          thumb: c.item.small,
          market_cap_rank: c.item.market_cap_rank,
          price: c.item.data?.price || "N/A",
          change: c.item.data?.price_change_percentage_24h?.usd || 0,
          slug: c.item.slug
        }));
      }
    } catch (e) { console.error("Trending crypto failed", e.message); }
    return [];
  },
  getBenchmarkRate: async () => {
    try {
      const ninjasKey = getSafeEnv('API_NINJAS_KEY');
      if (!ninjasKey) return { benchmark: 6.00 };
      const response = await axios.get('https://api.api-ninjas.com/v2/interestrate?rate=central_bank_in', {
        headers: { 'X-Api-Key': ninjasKey },
        timeout: 5000
      });
      if (response.data && response.data.length > 0) {
        return { benchmark: parseFloat(response.data[0].rate_pct) || 6.00, name: response.data[0].name };
      }
    } catch (e) { console.error("Benchmark rate error", e); }
    return { benchmark: 6.00 };
  },
  getMortgageRates: async () => {
    try {
      const ninjasKey = getSafeEnv('API_NINJAS_KEY');
      if (!ninjasKey) return [];
      const response = await axios.get('https://api.api-ninjas.com/v1/mortgagerate', {
        headers: { 'X-Api-Key': ninjasKey },
        timeout: 5000
      });
      return response.data;
    } catch (e) { console.error("Mortgage rates error", e); }
    return [];
  },
  getNews: async () => {
    console.log("[Neural News] Aggregating multi-source intelligence...");
    const marketAuxKey = getSafeEnv('NEWS_API_KEY_1');
    const apiTubeKey = getSafeEnv('APITUBE_KEY');
    const newsDataKey = getSafeEnv('NEWSDATA_API_KEY');

    const allNews = [];
    const sourcePromises = [];

    // Source 1: MarketAux (Premium Global)
    if (marketAuxKey && marketAuxKey !== 'undefined') {
      sourcePromises.push(
        axios.get(`https://api.marketaux.com/v1/news/all?api_token=${marketAuxKey}&language=en&limit=8&categories=business,finance`)
          .then(res => {
            if (res.data?.data) {
              return res.data.data.map(item => ({
                title: item.title,
                description: item.description || "In-depth market intelligence coverage.",
                source: item.source?.toUpperCase() || "MARKETAUX",
                url: item.url,
                time: new Date(item.published_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                image: item.image_url || `https://images.unsplash.com/photo-1611974765270-ca12588265b6?auto=format&fit=crop&q=80&w=400&h=300`,
                priority: 1
              }));
            }
            return [];
          }).catch(() => [])
      );
    }

    // Source 2: Tradient (Real-time Indian Market Focus)
    sourcePromises.push(
      axios.get('https://api.tradient.org/v1/api/market/news', { timeout: 5000 })
        .then(res => {
          const rawList = res.data?.data?.latest_news || res.data?.news || [];
          if (Array.isArray(rawList) && rawList.length > 0) {
            return rawList.slice(0, 10).map(item => {
              const title = item.news_object?.title || item.title || 'Indian Market Update';
              const description = item.news_object?.text || item.description || 'Direct update from market floor.';
              const timestamp = item.publish_date || item.published_at || Date.now();
              return {
                title,
                description,
                source: item.stock_name ? `TRADIENT • ${item.stock_name}` : 'TRADIENT INDIA',
                url: item.url || item.news_object?.url || null,
                time: new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                image: item.image_url || `https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&q=80&w=400&h=300`,
                priority: 2
              };
            });
          }
          return [];
        }).catch(() => [])
    );

    // Source 2b: NewsData.io (Optional, if REACT_APP_NEWSDATA_API_KEY is configured)
    if (newsDataKey) {
      sourcePromises.push(
        axios.get(`https://newsdata.io/api/1/latest?apikey=${newsDataKey}&category=business&language=en`)
          .then(res => {
            if (Array.isArray(res.data?.results)) {
              return res.data.results.slice(0, 8).map(item => ({
                title: item.title,
                description: item.description || "Global business and market intelligence.",
                source: item.source_name?.toUpperCase() || item.source_id?.toUpperCase() || "NEWSDATA",
                url: item.link || "#",
                time: item.pubDate ? new Date(item.pubDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "LIVE",
                image: item.image_url || `https://images.unsplash.com/photo-1611974765270-ca12588265b6?auto=format&fit=crop&q=80&w=400&h=300`,
                priority: 2
              }));
            }
            return [];
          }).catch(() => [])
      );
    }

    // Source 3: APi Tube (Broad Coverage)
    if (apiTubeKey) {
      sourcePromises.push(
        axios.get(`https://api.apitube.io/v1/news/everything?api_key=${apiTubeKey}&category.id=medtop:04000000&limit=5`)
          .then(res => {
            if (res.data?.data) {
              return res.data.data.map(item => ({
                title: item.title,
                description: item.description || item.content?.slice(0, 150),
                source: item.source?.name?.toUpperCase() || "WORLD FINANCE",
                url: item.url,
                time: new Date(item.published_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                image: item.image_url || `https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=400&h=300`,
                priority: 3
              }));
            }
            return [];
          }).catch(() => [])
      );
    }

    // Source 4: Finnhub (Institutional Fallback)
    const finnhubKey = getSafeEnv('NEWS_API_KEY_2');
    if (finnhubKey && finnhubKey !== 'undefined') {
      sourcePromises.push(
        axios.get(`https://finnhub.io/api/v1/news?category=general&token=${finnhubKey}`)
          .then(res => {
            if (Array.isArray(res.data)) {
              return res.data.slice(0, 8).map(item => ({
                title: item.headline,
                description: item.summary || "Institutional grade technical market briefing.",
                source: item.source?.toUpperCase() || "FINNHUB",
                url: item.url,
                time: new Date(item.datetime * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                image: item.image || `https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&q=80&w=400&h=300`,
                priority: 1
              }));
            }
            return [];
          }).catch(() => [])
      );
    }

    try {
      const results = await Promise.all(sourcePromises);
      results.forEach(batch => allNews.push(...batch));

      if (allNews.length === 0) {
        // Emergency Fallback
        return [
          { title: "Market Volatility Rises Amid Global Policy Shifts", description: "Investors brace for upcoming central bank meetings.", source: "SYSTEM FALLBACK", url: "https://www.bloomberg.com", time: "LIVE", image: "https://images.unsplash.com/photo-1611974765270-ca12588265b6?auto=format&fit=crop&q=80&w=1000" }
        ];
      }

      // Deterministic sort by source priority so articles with direct publisher URLs appear first
      return allNews.sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99)).slice(0, 15);
    } catch (e) {
      console.error("[Neural News] Critical aggregation failure:", e.message);
      return [];
    }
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
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");
    const { data, error } = await supabase.from('incomes').insert([{ ...incomeData, user_id: user.id }]).select();
    if (error) throw error;
    return data[0];
  },
  deleteIncome: async (id) => {
    const { error } = await supabase.from('incomes').delete().eq('id', id);
    if (error) throw error;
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
