import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';
const PAGE_SIZE = 50;
const CACHE_SIZE = 1000; // Keep max 1000 items in memory
const MAX_LOADED_ITEMS = 2000; // Maximum items to keep loaded (40 pages)

// Custom hook for cursor-based pagination with caching
export const usePaginatedOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasNext, setHasNext] = useState(false); // Start as false, will be set by API response
  const [nextCursor, setNextCursor] = useState(null);
  const [totalCount, setTotalCount] = useState(null);
  const [loadingDisabled, setLoadingDisabled] = useState(false); // Prevent excessive loading
  const [searchTerm, setSearchTerm] = useState(''); // Search functionality

  // Cache and performance optimization
  const cacheRef = useRef(new Map()); // Cache for fetched pages
  const isInitialLoadRef = useRef(true);
  const isLoadingRef = useRef(false); // Prevent concurrent requests
  const searchTimeoutRef = useRef(null); // Debounce search
  const lastRequestTimeRef = useRef(0); // Track last request time

  const fetchOrders = useCallback(async (cursor = null, isInitialLoad = false, search = '') => {
    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTimeRef.current;

    // Prevent rapid successive calls (minimum 300ms between requests)
    if (timeSinceLastRequest < 300 && !isInitialLoad) {
      console.log('⏱️ Request throttled - too soon after last request:', timeSinceLastRequest + 'ms');
      return Promise.resolve();
    }

    // CRITICAL: Prevent multiple concurrent network calls with multiple checks
    if (isLoadingRef.current) {
      console.log('❌ Request rejected - already in progress:', isLoadingRef.current);
      return Promise.resolve(); // Return resolved promise to prevent hanging
    }

    // Additional safety check for loading state
    if (loading && !isInitialLoad) {
      console.log('❌ Request rejected - component in loading state');
      return Promise.resolve();
    }

    console.log('📋 fetchOrders called with:', { cursor, isInitialLoad, search, currentLoading: isLoadingRef.current });

    // Update last request time
    lastRequestTimeRef.current = now;

    // Check cache first (include search term in cache key)
    const cacheKey = `cursor_${cursor || 'first'}_search_${search}`;
    if (cacheRef.current.has(cacheKey) && !isInitialLoad) {
      console.log('Using cached data for:', cacheKey);
      const cachedData = cacheRef.current.get(cacheKey);
      setOrders(prev => [...prev, ...cachedData.orders]);
      setHasNext(cachedData.hasNext);
      setNextCursor(cachedData.nextCursor);
      return Promise.resolve();
    }

    // Set loading state IMMEDIATELY to prevent race conditions
    isLoadingRef.current = true;
    setLoading(true);

    console.log('🔄 Setting loading state to true');


    try {
      setError(null);

      const params = {
        limit: PAGE_SIZE,
        include_total: isInitialLoad
      };

      if (cursor) {
        params.cursor = cursor;
      }

      if (search) {
        params.search = search;
      }

      console.log('🚀 Making API Call:', params, 'Loading state:', isLoadingRef.current);

      const response = await axios.get(`${API_URL}/api/purchase-orders`, {
        params
      });
      const { data, next_cursor, has_next, total_count } = response.data;

      console.log('✅ API Response received:', {
        dataCount: data.length,
        next_cursor,
        has_next,
        total_count
      });

      // Cache the response (include search term in cache)
      cacheRef.current.set(cacheKey, {
        orders: data,
        hasNext: has_next,
        nextCursor: next_cursor
      });

      // Implement LRU cache eviction
      if (cacheRef.current.size > CACHE_SIZE / PAGE_SIZE) {
        const firstKey = cacheRef.current.keys().next().value;
        cacheRef.current.delete(firstKey);
      }

      if (isInitialLoad) {
        setOrders(data);
        setTotalCount(total_count);
        setLoadingDisabled(false);
      } else {
        setOrders(prev => {
          const newOrders = [...prev, ...data];

          // Check if we should disable loading due to performance limits
          if (newOrders.length >= MAX_LOADED_ITEMS) {
            console.warn(`Performance limit reached: ${newOrders.length} items loaded. Limiting further automatic loading.`);
            setLoadingDisabled(true);

            // Keep only the most recent items for performance
            return newOrders.slice(-MAX_LOADED_ITEMS);
          }

          return newOrders;
        });
      }

      setHasNext(has_next);
      setNextCursor(next_cursor);

    } catch (err) {
      console.error('💥 Fetch error:', err);
      setError('Failed to fetch purchase orders');
      // Reset loading state on error
      setLoading(false);
      isLoadingRef.current = false;
    } finally {
      console.log('🏁 Request completed, resetting loading state');
      setLoading(false);
      isLoadingRef.current = false;
      // Add a small delay before allowing next request to prevent race conditions
      setTimeout(() => {
        console.log('✅ Ready for next request');
      }, 100);
    }
  }, [searchTerm]);

  const loadMore = useCallback(() => {
    console.log('🔄 loadMore called - checking conditions...', {
      hasNext,
      nextCursor,
      loading,
      isLoadingRef: isLoadingRef.current,
      loadingDisabled,
      ordersLength: orders.length,
      maxItems: MAX_LOADED_ITEMS,
      searchTerm
    });

    // CRITICAL: Multiple safety checks to prevent duplicate network calls
    if (isLoadingRef.current) {
      console.log('❌ Load more rejected: request already in progress');
      return;
    }

    if (loading) {
      console.log('❌ Load more rejected: component in loading state');
      return;
    }

    if (!hasNext) {
      console.log('❌ Load more rejected: no more data available (hasNext is false)');
      return;
    }

    if (!nextCursor) {
      console.log('❌ Load more rejected: no cursor available for next page');
      return;
    }

    if (loadingDisabled && orders.length >= MAX_LOADED_ITEMS) {
      console.log('❌ Load more rejected: loading disabled due to performance limits');
      return;
    }

    console.log('✅ Load more approved - fetching more items with cursor:', nextCursor);
    fetchOrders(nextCursor, false, searchTerm);
  }, [loading, hasNext, nextCursor, loadingDisabled, searchTerm, orders.length, fetchOrders]);

  const refetch = useCallback(() => {
    cacheRef.current.clear();
    setOrders([]);
    setHasNext(true);
    setNextCursor(null);
    setTotalCount(null);
    setLoadingDisabled(false);
    isInitialLoadRef.current = true;
    fetchOrders(null, true, searchTerm);
  }, [searchTerm, fetchOrders]);

  const forceLoadMore = useCallback(() => {
    setLoadingDisabled(false);
    if (nextCursor && hasNext) {
      fetchOrders(nextCursor, false, searchTerm);
    }
  }, [nextCursor, hasNext, searchTerm, fetchOrders]);

  // Search function with debouncing handled by SearchBar component
  const handleSearch = useCallback((search) => {
    console.log('🔍 Search requested:', search);

    // Clear existing search timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Don't cancel requests - let them complete naturally

    // Debounce search requests to prevent multiple API calls
    searchTimeoutRef.current = setTimeout(() => {
      console.log('🔍 Executing search:', search);
      setSearchTerm(search);
      cacheRef.current.clear(); // Clear cache when search changes
      setOrders([]);
      setHasNext(true);
      setNextCursor(null);
      setTotalCount(null);
      setLoadingDisabled(false);

      // Reset loading state before search
      isLoadingRef.current = false;
      setLoading(false);

      fetchOrders(null, true, search);
    }, 300); // 300ms debounce delay
  }, [fetchOrders]);

  // Initial load - simplified to prevent conflicts
  useEffect(() => {
    if (isInitialLoadRef.current) {
      console.log('🚀 Initial load starting...');
      isInitialLoadRef.current = false;
      fetchOrders(null, true, ''); // Always start with empty search
    }
  }, []); // Remove dependencies to prevent re-initialization

  // Loading state safety net - reset stuck loading states
  useEffect(() => {
    let loadingTimeoutId;

    if (loading) {
      // If loading state persists for more than 10 seconds, something went wrong
      loadingTimeoutId = setTimeout(() => {
        console.warn('⚠️ Loading state stuck for 10 seconds, forcing reset');
        setLoading(false);
        isLoadingRef.current = false;
        setError('Request timed out. Please try again.');
      }, 10000);
    }

    return () => {
      if (loadingTimeoutId) {
        clearTimeout(loadingTimeoutId);
      }
    };
  }, [loading]);

  // Cleanup effect to prevent memory leaks
  useEffect(() => {
    return () => {
      // Clear search timeout
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }

      // Reset loading state
      isLoadingRef.current = false;
    };
  }, []);

  return {
    orders,
    loading,
    error,
    hasNext,
    totalCount,
    loadMore,
    refetch,
    loadingDisabled,
    forceLoadMore,
    searchTerm,
    handleSearch
  };
};

export { API_URL, MAX_LOADED_ITEMS };
