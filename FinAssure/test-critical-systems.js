#!/usr/bin/env node

/**
 * FinAssure AI & Portfolio Testing Suite
 * Tests all critical functionality with real API calls
 */

const axios = require('axios');
require('dotenv').config({ path: './frontend/.env' });

const OPENROUTER_KEY = process.env.REACT_APP_OPENROUTER_API_KEY;
const GROQ_KEY = process.env.REACT_APP_GROQ_API_KEY;
const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL;
const SUPABASE_KEY = process.env.REACT_APP_SUPABASE_ANON_KEY;

console.log('\n🧪 FinAssure Critical Systems Test\n');
console.log('='.repeat(60));

// Test Results Tracker
const results = {
    passed: [],
    failed: [],
    warnings: []
};

function logTest(name, status, details = '') {
    const icon = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : '⚠️';
    console.log(`${icon} ${name}`);
    if (details) console.log(`   ${details}`);

    if (status === 'PASS') results.passed.push(name);
    else if (status === 'FAIL') results.failed.push(name);
    else results.warnings.push(name);
}

async function testGroqConnection() {
    console.log('\n🚀 Testing Groq AI Fallback...\n');

    if (!GROQ_KEY) {
        logTest('Groq API Key', 'WARN', 'Key not found in environment');
        return false;
    }

    logTest('Groq API Key', 'PASS', `Key present: ${GROQ_KEY.substring(0, 15)}...`);

    try {
        const response = await axios.post('https://api.groq.com/openai/v1/chat/completions', {
            model: 'llama-3.3-70b-versatile',
            messages: [{ role: 'user', content: 'Hi' }],
            max_tokens: 10
        }, {
            headers: { 'Authorization': `Bearer ${GROQ_KEY}` },
            timeout: 10000
        });

        logTest('Groq Connection', 'PASS', `Status: ${response.status}`);
        return true;
    } catch (error) {
        logTest('Groq Connection', 'FAIL', error.message);
        return false;
    }
}

async function testOpenRouterConnection() {
    console.log('\n📡 Testing OpenRouter AI Connection...\n');

    if (!OPENROUTER_KEY) {
        logTest('OpenRouter API Key', 'FAIL', 'Key not found in environment');
        return false;
    }

    logTest('OpenRouter API Key', 'PASS', `Key present: ${OPENROUTER_KEY.substring(0, 20)}...`);

    try {
        const response = await axios.get('https://openrouter.ai/api/v1/auth/key', {
            headers: {
                'Authorization': `Bearer ${OPENROUTER_KEY}`,
                'HTTP-Referer': 'https://finassure.app',
                'X-Title': 'FinAssure'
            },
            timeout: 10000
        });

        logTest('OpenRouter Auth Check', 'PASS', `Status: ${response.status}`);
        return true;
    } catch (error) {
        logTest('OpenRouter Auth Check', 'FAIL', error.message);
        return false;
    }
}

async function testAIChatbot() {
    console.log('\n🤖 Testing AI Chatbot (Finance Advisor)...\n');

    try {
        const response = await axios.post('https://openrouter.ai/api/v1/chat/completions', {
            model: 'mistralai/mistral-small-3.1-24b-instruct:free',
            messages: [
                { role: 'system', content: 'You are a financial advisor. Answer briefly.' },
                { role: 'user', content: 'What is SIP in mutual funds?' }
            ],
            temperature: 0.4
        }, {
            headers: {
                'Authorization': `Bearer ${OPENROUTER_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://finassure.app',
                'X-Title': 'FinAssure'
            },
            timeout: 30000
        });

        const answer = response.data?.choices?.[0]?.message?.content;
        if (answer && answer.length > 10) {
            logTest('AI Chatbot Response', 'PASS', `Got ${answer.length} chars response`);
            console.log(`   Sample: "${answer.substring(0, 100)}..."`);
            return true;
        } else {
            logTest('AI Chatbot Response', 'FAIL', 'Empty or invalid response');
            return false;
        }
    } catch (error) {
        const details = error.response?.data ? JSON.stringify(error.response.data) : error.message;
        logTest('AI Chatbot Response', 'FAIL', details);
        return false;
    }
}

async function testStockSearch() {
    console.log('\n📈 Testing Stock Search (Tradient with TwelveData Fallback)...\n');

    try {
        const query = 'RELIANCE';
        let response;
        try {
            response = await axios.get(`https://api.tradient.org/v1/api/market/search?q=${query}`, { timeout: 8000 });
        } catch (e) {
            console.log('   Tradient failed, trying Twelve Data fallback manually...');
            const twelveKey = process.env.REACT_APP_TWELVEDATA_API_KEY;
            response = await axios.get(`https://api.twelvedata.com/symbol_search?symbol=${query}&apikey=${twelveKey}`);
        }

        const data = response.data;
        const results = Array.isArray(data) ? data : (data.data || []);

        if (results.length > 0) {
            logTest('Stock Search', 'PASS', `Found ${results.length} results`);
            return true;
        } else {
            logTest('Stock Search', 'FAIL', 'No results returned');
            return false;
        }
    } catch (error) {
        logTest('Stock Search', 'FAIL', error.message);
        return false;
    }
}

async function testAIInsights() {
    console.log('\n💡 Testing AI Insights (Savings Suggestions)...\n');

    const mockExpenses = [
        { category: 'Food', amount: 5000 },
        { category: 'Transport', amount: 3000 },
        { category: 'Shopping', amount: 8000 }
    ];

    const expenseSummary = mockExpenses.map(e => `${e.category}: ₹${e.amount}`).join(', ');

    try {
        const response = await axios.post('https://openrouter.ai/api/v1/chat/completions', {
            model: 'upstage/solar-pro-3:free',
            messages: [
                {
                    role: 'system',
                    content: 'You are a financial optimization bot. Provide 3 savings suggestions. Respond ONLY with valid JSON array.'
                },
                {
                    role: 'user',
                    content: `Data: ${expenseSummary}. Output Format: [{"title": "String", "description": "String", "impact": "High", "category": "String", "currentSpending": 5000, "suggestedSpending": 4000, "potentialSavings": 1000, "tip": "String"}]`
                }
            ],
            temperature: 0.4
        }, {
            headers: {
                'Authorization': `Bearer ${OPENROUTER_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://finassure.app',
                'X-Title': 'FinAssure'
            },
            timeout: 30000
        });

        const content = response.data?.choices?.[0]?.message?.content;
        if (content) {
            const cleanJson = content.replace(/```json/g, '').replace(/```/g, '').trim();
            const parsed = JSON.parse(cleanJson);
            const suggestions = Array.isArray(parsed) ? parsed : (parsed.suggestions || []);

            if (suggestions.length > 0) {
                logTest('AI Insights Generation', 'PASS', `Generated ${suggestions.length} suggestions`);
                console.log(`   Sample: "${suggestions[0].title}"`);
                return true;
            }
        }

        logTest('AI Insights Generation', 'FAIL', 'No suggestions generated');
        return false;
    } catch (error) {
        const details = error.response?.data ? JSON.stringify(error.response.data) : error.message;
        logTest('AI Insights Generation', 'FAIL', details);
        return false;
    }
}

async function testTradientStockAPI() {
    console.log('\n📈 Testing Tradient Stock API...\n');

    try {
        // Test search
        const searchResponse = await axios.get(
            'https://api.tradient.org/v1/api/market/search?q=RELIANCE',
            { timeout: 8000 }
        );

        if (searchResponse.data && Array.isArray(searchResponse.data) && searchResponse.data.length > 0) {
            logTest('Stock Search (Tradient)', 'PASS', `Found ${searchResponse.data.length} results`);
        } else {
            logTest('Stock Search (Tradient)', 'WARN', 'No results returned');
        }

        // Test price fetch
        const priceResponse = await axios.get(
            'https://api.tradient.org/v1/api/market/technicals?symbol=RELIANCE&duration=1',
            { timeout: 8000 }
        );

        const closePrice = parseFloat(priceResponse.data?.['close|1'] || 0);
        if (closePrice > 0) {
            logTest('Stock Price Fetch (Tradient)', 'PASS', `RELIANCE = ₹${closePrice}`);
            return true;
        } else {
            logTest('Stock Price Fetch (Tradient)', 'FAIL', 'Invalid price data');
            return false;
        }
    } catch (error) {
        logTest('Tradient API', 'FAIL', error.message);
        return false;
    }
}

async function testMutualFundAPI() {
    console.log('\n📊 Testing Mutual Fund API...\n');

    try {
        const response = await axios.get('https://api.mfapi.in/mf/119551', { timeout: 8000 });

        if (response.data && response.data.data && response.data.data.length > 0) {
            const nav = parseFloat(response.data.data[0].nav);
            logTest('Mutual Fund NAV Fetch', 'PASS', `NAV = ₹${nav}`);
            return true;
        } else {
            logTest('Mutual Fund NAV Fetch', 'FAIL', 'No NAV data');
            return false;
        }
    } catch (error) {
        logTest('Mutual Fund API', 'FAIL', error.message);
        return false;
    }
}

async function testSupabaseConnection() {
    console.log('\n🗄️  Testing Supabase Database...\n');

    if (!SUPABASE_URL || !SUPABASE_KEY) {
        logTest('Supabase Config', 'FAIL', 'Missing credentials');
        return false;
    }

    logTest('Supabase Config', 'PASS', 'Credentials present');

    try {
        const response = await axios.get(`${SUPABASE_URL}/rest/v1/`, {
            headers: {
                'apikey': SUPABASE_KEY,
                'Authorization': `Bearer ${SUPABASE_KEY}`
            },
            timeout: 10000
        });

        logTest('Supabase Connection', 'PASS', `Status: ${response.status}`);
        return true;
    } catch (error) {
        logTest('Supabase Connection', 'FAIL', error.message);
        return false;
    }
}

async function runAllTests() {
    console.log('Starting comprehensive test suite...\n');

    await testOpenRouterConnection();
    await testGroqConnection();
    await testAIChatbot();
    await testAIInsights();
    await testStockSearch();
    await testMutualFundAPI();
    await testSupabaseConnection();

    console.log('\n' + '='.repeat(60));
    console.log('\n📊 TEST SUMMARY\n');
    console.log(`✅ Passed: ${results.passed.length}`);
    console.log(`❌ Failed: ${results.failed.length}`);
    console.log(`⚠️  Warnings: ${results.warnings.length}`);

    if (results.failed.length > 0) {
        console.log('\n❌ FAILED TESTS:');
        results.failed.forEach(test => console.log(`   - ${test}`));
    }

    if (results.warnings.length > 0) {
        console.log('\n⚠️  WARNINGS:');
        results.warnings.forEach(test => console.log(`   - ${test}`));
    }

    console.log('\n' + '='.repeat(60));

    if (results.failed.length === 0) {
        console.log('\n🎉 ALL CRITICAL SYSTEMS OPERATIONAL!\n');
        console.log('Next steps:');
        console.log('1. Commit and push changes to trigger Vercel redeploy');
        console.log('2. Add REACT_APP_OPENROUTER_API_KEY to Vercel environment variables');
        console.log('3. Verify on production after deployment\n');
    } else {
        console.log('\n⚠️  SOME TESTS FAILED - Review errors above\n');
        process.exit(1);
    }
}

runAllTests().catch(error => {
    console.error('\n💥 Test suite crashed:', error.message);
    process.exit(1);
});
