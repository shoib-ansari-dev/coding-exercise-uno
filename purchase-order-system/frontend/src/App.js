import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { FixedSizeList as List } from 'react-window';
import { useInView } from 'react-intersection-observer';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';
const PAGE_SIZE = 50;
const CACHE_SIZE = 1000; // Keep max 1000 items in memory

// Custom hook for cursor-based pagination with caching
const usePaginatedOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasNext, setHasNext] = useState(true);
  const [nextCursor, setNextCursor] = useState(null);
  const [totalCount, setTotalCount] = useState(null);

  // Cache and performance optimization
  const cacheRef = useRef(new Map()); // Cache for fetched pages
  const isInitialLoadRef = useRef(true);
  const loadingRef = useRef(false);

  const fetchOrders = useCallback(async (cursor = null, isInitialLoad = false) => {
    if (loadingRef.current && !isInitialLoad) return;

    // Check cache first
    const cacheKey = `cursor_${cursor || 'first'}`;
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

      const response = await axios.get(`${API_URL}/api/purchase-orders`, { params });
      const { data, next_cursor, has_next, total_count } = response.data;

      // Cache the response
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
      } else {
        setOrders(prev => [...prev, ...data]);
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
    if (!loading && hasNext && nextCursor) {
      fetchOrders(nextCursor);
    }
  }, [loading, hasNext, nextCursor, fetchOrders]);

  const refetch = useCallback(() => {
    cacheRef.current.clear();
    setOrders([]);
    setHasNext(true);
    setNextCursor(null);
    setTotalCount(null);
    isInitialLoadRef.current = true;
    fetchOrders(null, true);
  }, [fetchOrders]);

  // Initial load
  useEffect(() => {
    if (isInitialLoadRef.current) {
      isInitialLoadRef.current = false;
      fetchOrders(null, true);
    }
  }, [fetchOrders]);

  return {
    orders,
    loading,
    error,
    hasNext,
    totalCount,
    loadMore,
    refetch
  };
};

// Optimized Card Component for virtualization
const OrderCard = React.memo(({ index, style, data }) => {
  const { orders, onDelete } = data;
  const order = orders[index];

  if (!order) {
    return (
      <div style={style} className="px-4 py-2">
        <div className="bg-white rounded-lg shadow p-4 animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const getStatusColor = (orderDate, deliveryDate) => {
    const now = new Date();
    const order = new Date(orderDate);
    const delivery = new Date(deliveryDate);

    if (delivery < now) return 'bg-green-100 text-green-800';
    if (order > now) return 'bg-blue-100 text-blue-800';
    return 'bg-yellow-100 text-yellow-800';
  };

  const getStatus = (orderDate, deliveryDate) => {
    const now = new Date();
    const order = new Date(orderDate);
    const delivery = new Date(deliveryDate);

    if (delivery < now) return 'Delivered';
    if (order > now) return 'Pending';
    return 'In Transit';
  };

  return (
    <div style={style} className="px-4 py-2">
      <div className="bg-white rounded-lg shadow hover:shadow-md transition-shadow duration-200 p-4 border border-gray-100">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">{order.item_name}</h3>
            <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
              <span>{order.quantity} units × {formatCurrency(order.unit_price)}</span>
              <span className="font-semibold text-gray-900">{formatCurrency(order.total_price)}</span>
            </div>
          </div>
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(order.order_date, order.delivery_date)}`}>
            {getStatus(order.order_date, order.delivery_date)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex gap-4 text-sm text-gray-500">
            <span>Ordered: {formatDate(order.order_date)}</span>
            <span>Delivery: {formatDate(order.delivery_date)}</span>
          </div>
          <button
            onClick={() => onDelete(order.id)}
            className="text-red-600 hover:text-red-800 transition-colors duration-200 text-sm font-medium"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
});

OrderCard.displayName = 'OrderCard';

// Loading indicator component
const LoadingIndicator = ({ inView }) => (
  <div className="flex justify-center items-center py-8">
    <div className={`transition-opacity duration-300 ${inView ? 'opacity-100' : 'opacity-50'}`}>
      <div className="inline-flex items-center">
        <div className="h-6 w-6 animate-spin rounded-full border-3 border-solid border-blue-600 border-r-transparent mr-3"></div>
        <span className="text-gray-600">Loading more orders...</span>
      </div>
    </div>
  </div>
);

function App() {
  const {
    orders,
    loading,
    error,
    hasNext,
    totalCount,
    loadMore,
    refetch
  } = usePaginatedOrders();

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    item_name: '',
    order_date: '',
    delivery_date: '',
    quantity: '',
    unit_price: ''
  });

  // Intersection observer for infinite scroll
  const { ref: loadingRef, inView } = useInView({
    threshold: 0.1,
    rootMargin: '100px'
  });

  // Load more when loading indicator comes into view
  useEffect(() => {
    if (inView && hasNext && !loading) {
      loadMore();
    }
  }, [inView, hasNext, loading, loadMore]);

  // Handle delete function with useCallback for stable reference
  const handleDelete = useCallback(async (id) => {
    if (window.confirm('Are you sure you want to delete this purchase order?')) {
      try {
        await axios.delete(`${API_URL}/api/purchase-orders/${id}`);
        refetch(); // Refetch to update the list
      } catch (err) {
        console.error('Delete error:', err);
      }
    }
  }, [refetch]);

  // Memoized data for virtualized list
  const listData = useMemo(() => ({
    orders,
    onDelete: handleDelete
  }), [orders, handleDelete]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/api/purchase-orders`, {
        ...formData,
        quantity: parseInt(formData.quantity),
        unit_price: parseFloat(formData.unit_price)
      });
      setFormData({
        item_name: '',
        order_date: '',
        delivery_date: '',
        quantity: '',
        unit_price: ''
      });
      setShowForm(false);
      refetch(); // Refetch to update the list
    } catch (err) {
      console.error('Create error:', err);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold text-gray-900">Purchase Orders</h1>
          <div className="mt-2 flex items-center gap-4">
            <p className="text-sm text-gray-600">Manage and track your purchase orders</p>
            {totalCount && (
              <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
                {totalCount.toLocaleString()} total orders
              </span>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        <div className="mb-6">
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
          >
            {showForm ? 'Cancel' : 'New Purchase Order'}
          </button>
        </div>

        {showForm && (
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Create Purchase Order</h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Item Name
                </label>
                <input
                  type="text"
                  name="item_name"
                  value={formData.item_name}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quantity
                </label>
                <input
                  type="number"
                  name="quantity"
                  value={formData.quantity}
                  onChange={handleInputChange}
                  required
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Unit Price
                </label>
                <input
                  type="number"
                  name="unit_price"
                  value={formData.unit_price}
                  onChange={handleInputChange}
                  required
                  step="0.01"
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Order Date
                </label>
                <input
                  type="date"
                  name="order_date"
                  value={formData.order_date}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Delivery Date
                </label>
                <input
                  type="date"
                  name="delivery_date"
                  value={formData.delivery_date}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors duration-200"
                >
                  Create Order
                </button>
              </div>
            </form>
          </div>
        )}

        {loading && orders.length === 0 ? (
          <div className="text-center py-12">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
            <p className="mt-2 text-gray-600">Loading purchase orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <p className="text-gray-500">No purchase orders found. Create one to get started.</p>
          </div>
        ) : (
          <div className="bg-gray-50 rounded-lg">
            {/* Virtualized List for Performance */}
            <List
              height={600} // Fixed height for virtualization
              itemCount={orders.length}
              itemSize={160} // Height of each card + padding
              itemData={listData}
              width="100%"
              className="scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
            >
              {OrderCard}
            </List>

            {/* Loading indicator for infinite scroll */}
            {hasNext && (
              <div ref={loadingRef}>
                <LoadingIndicator inView={inView} />
              </div>
            )}

            {!hasNext && orders.length > 0 && (
              <div className="text-center py-8 text-gray-500">
                <p>You've reached the end of the list!</p>
                {totalCount && (
                  <p className="text-sm mt-1">Showing all {orders.length} of {totalCount.toLocaleString()} orders</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
