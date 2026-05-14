// CORS Proxy Helper
// Fixes "blocked by CORS policy" errors

const CORS_PROXIES = [
    'https://api.allorigins.win/raw?url=',
    'https://corsproxy.io/?',
    'https://api.codetabs.com/v1/proxy?quest='
];

let currentProxyIndex = 0;

/**
 * Fetch with automatic CORS proxy fallback
 * @param {string} url - The URL to fetch
 * @param {object} options - Fetch options
 * @returns {Promise} - Fetch promise
 */
export const fetchWithCORS = async (url, options = {}) => {
    // First try direct fetch
    try {
        const response = await fetch(url, options);
        if (response.ok) return response;
    } catch (error) {
        console.warn('[CORS] Direct fetch failed, trying proxy...');
    }

    // Try CORS proxies
    for (let i = 0; i < CORS_PROXIES.length; i++) {
        try {
            const proxyUrl = CORS_PROXIES[currentProxyIndex] + encodeURIComponent(url);
            const response = await fetch(proxyUrl, { ...options, headers: {} }); // Remove headers for proxy

            if (response.ok) {
                console.log(`[CORS] Success with proxy ${currentProxyIndex + 1}`);
                return response;
            }
        } catch (error) {
            console.warn(`[CORS] Proxy ${currentProxyIndex + 1} failed`);
        }

        currentProxyIndex = (currentProxyIndex + 1) % CORS_PROXIES.length;
    }

    throw new Error('All CORS proxies failed');
};

/**
 * Axios-compatible CORS helper
 */
export const axiosWithCORS = {
    get: async (url, config = {}) => {
        try {
            // Try axios direct first
            const axios = require('axios');
            return await axios.get(url, config);
        } catch (error) {
            // Fallback to fetch with CORS proxy
            const response = await fetchWithCORS(url);
            const data = await response.json();
            return { data };
        }
    }
};

export default fetchWithCORS;
