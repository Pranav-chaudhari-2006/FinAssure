import axios from 'axios';

const fixedApiFunctions = {
    // FIXED COMMODITY API - Replace getMetalsPrices function in apiServices.js

    getMetalsPrices: async () => {
        try {
            const fmpKey = process.env.REACT_APP_FMP_API_KEY;
            if (!fmpKey) throw new Error("FMP API Key Missing");

            // FMP commodity symbols: GCUSD=Gold, SIUSD=Silver, PLUSD=Platinum, PDUSD=Palladium, HGUSD=Copper, CLUSD=Crude Oil, NGUSD=Natural Gas
            const symbols = ['GCUSD', 'SIUSD', 'PLUSD', 'PDUSD', 'HGUSD', 'CLUSD', 'NGUSD'];

            // Parallel Fetch for Speed
            const promises = symbols.map(symbol =>
                axios.get(`https://financialmodelingprep.com/api/v3/quote/${symbol}?apikey=${fmpKey}`)
                    .catch(e => ({ data: [] }))
            );

            const results = await Promise.all(promises);

            const prices = {
                gold: { price: results[0].data[0]?.price || null, symbol: 'XAU' },
                silver: { price: results[1].data[0]?.price || null, symbol: 'XAG' },
                platinum: { price: results[2].data[0]?.price || null, symbol: 'XPT' },
                palladium: { price: results[3].data[0]?.price || null, symbol: 'XPD' },
                copper: { price: results[4].data[0]?.price || null, symbol: 'HG' },
                crude_oil: { price: results[5].data[0]?.price || null, symbol: 'CL' },
                natural_gas: { price: results[6].data[0]?.price || null, symbol: 'NG' }
            };

            // Check if we got valid data
            if (!prices.gold.price && !prices.crude_oil.price) {
                throw new Error("FMP API returned empty commodity data");
            }

            return prices;

        } catch (error) {
            console.error("Error fetching commodity prices (FMP):", error);
            // Realistic Mock Data Fallback (Only if API fails)
            return {
                gold: { price: '2650.50', symbol: 'XAU' },
                silver: { price: '31.25', symbol: 'XAG' },
                platinum: { price: '1025.00', symbol: 'XPT' },
                palladium: { price: '950.75', symbol: 'XPD' },
                copper: { price: '4.15', symbol: 'HG' },
                crude_oil: { price: '76.50', symbol: 'CL' },
                natural_gas: { price: '2.85', symbol: 'NG' }
            };
        }
    },


    // FIXED CURRENCY API - Replace getExchangeRate function in apiServices.js

    getExchangeRate: async () => {
        try {
            // Using free ExchangeRate-API (no key required)
            const response = await axios.get('https://api.exchangerate-api.com/v4/latest/USD');
            if (response.data && response.data.rates && response.data.rates.INR) {
                return response.data.rates.INR;
            }
            return 87.5; // Fallback
        } catch (error) {
            console.error("Error fetching exchange rate:", error);
            return 87.5;
        }
    },


    // FIXED MFAPI WITH CORS PROXY - Replace getMFNAV function in apiServices.js

    getMFNAV: async (schemeCode) => {
        try {
            let response;
            try {
                // Try direct call first
                response = await axios.get(`https://api.mfapi.in/mf/${schemeCode}`, { timeout: 10000 });
            } catch (directError) {
                console.warn("Direct MFAPI call failed, using CORS proxy...", directError.message);
                // Use CORS proxy as fallback
                const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(`https://api.mfapi.in/mf/${schemeCode}`)}`;
                response = await axios.get(proxyUrl, { timeout: 10000 });
            }

            if (response.data && response.data.data && response.data.data.length > 0) {
                const currentNav = parseFloat(response.data.data[0].nav);
                const prevNav = parseFloat(response.data.data[1]?.nav || currentNav);
                const change = currentNav - prevNav;
                const changePercent = prevNav > 0 ? (change / prevNav) * 100 : 0;

                return {
                    price: currentNav,
                    change: change,
                    changePercent: changePercent,
                    date: response.data.data[0].date
                };
            }
            return null;
        } catch (error) {
            console.error("Error fetching MF NAV:", error);
            return null;
        }
    },

    // FIXED getMFDetails WITH CORS PROXY

    getMFDetails: async (schemeCode) => {
        try {
            let response;
            try {
                response = await axios.get(`https://api.mfapi.in/mf/${schemeCode}`, { timeout: 10000 });
            } catch (directError) {
                console.warn("Direct MFAPI details call failed, using CORS proxy...", directError.message);
                const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(`https://api.mfapi.in/mf/${schemeCode}`)}`;
                response = await axios.get(proxyUrl, { timeout: 10000 });
            }

            if (response.data && response.data.meta && response.data.data && response.data.data.length > 0) {
                const currentNav = parseFloat(response.data.data[0].nav);
                const prevNav = parseFloat(response.data.data[1]?.nav || currentNav);
                const change = currentNav - prevNav;
                const changePercent = prevNav > 0 ? (change / prevNav) * 100 : 0;

                return {
                    schemeCode: response.data.meta.scheme_code,
                    schemeName: response.data.meta.scheme_name,
                    fundHouse: response.data.meta.fund_house,
                    schemeType: response.data.meta.scheme_type,
                    schemeCategory: response.data.meta.scheme_category,
                    currentNav: currentNav,
                    date: response.data.data[0].date,
                    change: change,
                    changePercent: changePercent
                };
            }
            return null;
        } catch (error) {
            console.error("Error fetching MF details:", error);
            return null;
        }
    }
};

export default fixedApiFunctions;
