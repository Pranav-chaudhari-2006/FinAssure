import { useState, useEffect, useRef } from 'react';
import dataCache from '../lib/dataCache';

/**
 * Custom hook for fetching data with caching
 * Prevents unnecessary re-fetches when switching tabs
 * 
 * @param {string} cacheKey - Unique key for caching
 * @param {Function} fetchFunction - Async function to fetch data
 * @param {Array} dependencies - Dependencies array (like useEffect)
 * @param {Object} options - Options: { ttl: number, skipCache: boolean }
 * @returns {Object} - { data, loading, error, refetch }
 */
export const useCachedData = (cacheKey, fetchFunction, dependencies = [], options = {}) => {
    const {
        ttl = 300000, // 5 minutes default
        skipCache = false
    } = options;

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const hasFetchedRef = useRef(false);
    const fetchInProgressRef = useRef(false);

    const fetchData = async (forceRefetch = false) => {
        // Prevent duplicate simultaneous fetches
        if (fetchInProgressRef.current && !forceRefetch) {
            return;
        }

        try {
            // Check cache first (unless skipped or force refetch)
            if (!skipCache && !forceRefetch) {
                const cachedData = dataCache.get(cacheKey);
                if (cachedData !== null) {
                    setData(cachedData);
                    setLoading(false);
                    setError(null);
                    hasFetchedRef.current = true;
                    return;
                }
            }

            fetchInProgressRef.current = true;
            setLoading(true);
            setError(null);

            const result = await fetchFunction();

            // Cache the result
            if (!skipCache) {
                dataCache.set(cacheKey, result, ttl);
            }

            setData(result);
            setError(null);
            hasFetchedRef.current = true;
        } catch (err) {
            console.error(`Error fetching data for ${cacheKey}:`, err);
            setError(err);

            // On error, try to use stale cache if available
            const staleCache = dataCache.cache.get(cacheKey);
            if (staleCache) {
                setData(staleCache);
            }
        } finally {
            setLoading(false);
            fetchInProgressRef.current = false;
        }
    };

    const refetch = () => {
        hasFetchedRef.current = false;
        dataCache.clear(cacheKey);
        return fetchData(true);
    };

    useEffect(() => {
        // Only fetch once per mount, unless dependencies change
        if (!hasFetchedRef.current) {
            fetchData();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, dependencies);

    return {
        data,
        loading,
        error,
        refetch
    };
};

/**
 * Custom hook for preventing visibility-based reloads
 * Returns visibility state without triggering reloads
 */
export const usePageVisibility = () => {
    const [isVisible, setIsVisible] = useState(!document.hidden);

    useEffect(() => {
        const handleVisibilityChange = () => {
            setIsVisible(!document.hidden);
            // Don't trigger any data fetches here
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, []);

    return isVisible;
};

/**
 * Hook to prevent effect from running on tab return
 * Only runs on initial mount or manual trigger
 */
export const useOnMount = (callback) => {
    const hasRunRef = useRef(false);

    useEffect(() => {
        if (!hasRunRef.current) {
            callback();
            hasRunRef.current = true;
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const reset = () => {
        hasRunRef.current = false;
    };

    return { reset };
};

export default useCachedData;
