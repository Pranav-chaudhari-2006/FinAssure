/**
 * Data Cache Manager
 * Prevents unnecessary API calls when switching tabs/windows
 * Caches data for a specified duration
 */

class DataCache {
    constructor() {
        this.cache = new Map();
        this.timestamps = new Map();
    }

    /**
     * Set cache with timestamp
     * @param {string} key - Cache key
     * @param {any} data - Data to cache
     * @param {number} ttl - Time to live in milliseconds (default: 5 minutes)
     */
    set(key, data, ttl = 300000) {
        this.cache.set(key, data);
        this.timestamps.set(key, {
            created: Date.now(),
            ttl: ttl
        });
    }

    /**
     * Get cached data if still valid
     * @param {string} key - Cache key
     * @returns {any|null} - Cached data or null if expired/not found
     */
    get(key) {
        if (!this.cache.has(key)) {
            return null;
        }

        const timestamp = this.timestamps.get(key);
        if (!timestamp) {
            return null;
        }

        // Check if cache is still valid
        const age = Date.now() - timestamp.created;
        if (age > timestamp.ttl) {
            // Cache expired, remove it
            this.cache.delete(key);
            this.timestamps.delete(key);
            return null;
        }

        return this.cache.get(key);
    }

    /**
     * Check if cache exists and is valid
     * @param {string} key - Cache key
     * @returns {boolean}
     */
    has(key) {
        return this.get(key) !== null;
    }

    /**
     * Clear specific cache entry
     * @param {string} key - Cache key
     */
    clear(key) {
        this.cache.delete(key);
        this.timestamps.delete(key);
    }

    /**
     * Clear all cache
     */
    clearAll() {
        this.cache.clear();
        this.timestamps.clear();
    }

    /**
     * Get cache age in milliseconds
     * @param {string} key - Cache key
     * @returns {number|null}
     */
    getAge(key) {
        const timestamp = this.timestamps.get(key);
        if (!timestamp) {
            return null;
        }
        return Date.now() - timestamp.created;
    }
}

// Create singleton instance
const dataCache = new DataCache();

export default dataCache;
