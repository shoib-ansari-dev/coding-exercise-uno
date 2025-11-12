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
  const [hasNext, setHasNext] = useState(true);
  const [nextCursor, setNextCursor] = useState(null);
  const [totalCount, setTotalCount] = useState(null);
  const [loadingDisabled, setLoadingDisabled] = useState(false); // Prevent excessive loading
  const [searchTerm, setSearchTerm] = useState(''); // Search functionality

  // Cache and performance optimization
  const cacheRef = useRef(new Map()); // Cache for fetched pages
  const isInitialLoadRef = useRef(true);
  const loadingRef = useRef(false);

  const fetchOrders = useCallback(async (cursor = null, isInitialLoad = false, search = '') => {
    if (loadingRef.current && !isInitialLoad) return;

    // Check cache first (include search term in cache key)
    const cacheKey = `cursor_${cursor || 'first'}_search_${search}`;
    if (cacheRef.current.has(cacheKey) && !isInitialLoad) {
      const cachedData = cacheRef.current.get(cacheKey);
      setOrders(prev => [...prev, ...cachedData.orders]);
      setHasNext(cachedData.hasNext);
      setNextCursor(cachedData.nextCursor);
      return;
    }

    try {
      setLoading(true);
      loadingRef.current = true;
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

      const response = await axios.get(`${API_URL}/api/purchase-orders`, { params });
      const { data, next_cursor, has_next, total_count } = response.data;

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
      setError('Failed to fetch purchase orders');
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, []);

  const loadMore = useCallback(() => {
    if (!loading && hasNext && nextCursor && !loadingDisabled && orders.length < MAX_LOADED_ITEMS) {
      fetchOrders(nextCursor, false, searchTerm);
    }
  }, [loading, hasNext, nextCursor, loadingDisabled, orders.length, searchTerm, fetchOrders]);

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
    setSearchTerm(search);
    cacheRef.current.clear(); // Clear cache when search changes
    setOrders([]);
    setHasNext(true);
    setNextCursor(null);
    setTotalCount(null);
    setLoadingDisabled(false);
    isInitialLoadRef.current = true;
    fetchOrders(null, true, search);
  }, [fetchOrders]);

  // Initial load
  useEffect(() => {
    if (isInitialLoadRef.current) {
      isInitialLoadRef.current = false;
      fetchOrders(null, true, searchTerm);
    }
  }, [fetchOrders, searchTerm]);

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
