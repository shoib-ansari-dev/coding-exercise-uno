import React, { useState, useCallback } from 'react';
import axios from 'axios';

// Import components
import Header from './components/Header';
import ErrorMessage from './components/ErrorMessage';
import CreateOrderForm from './components/CreateOrderForm';
import VirtualizedOrderList from './components/VirtualizedOrderList';

// Import custom hook
import { usePaginatedOrders, API_URL } from './hooks/usePaginatedOrders';

function App() {
  const {
    orders,
    loading,
    error,
    hasNext,
    totalCount,
    loadMore,
    refetch,
    loadingDisabled,
    forceLoadMore
  } = usePaginatedOrders();

  const [showForm, setShowForm] = useState(false);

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

  const handleOrderCreated = () => {
    setShowForm(false);
    refetch(); // Refetch to update the list
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Header totalCount={totalCount} />

        <ErrorMessage error={error} />

        <div className="mb-6">
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
          >
            {showForm ? 'Cancel' : 'New Purchase Order'}
          </button>
        </div>

        {showForm && (
          <CreateOrderForm
            onOrderCreated={handleOrderCreated}
            onCancel={() => setShowForm(false)}
          />
        )}

        <VirtualizedOrderList
          orders={orders}
          loading={loading}
          hasNext={hasNext}
          loadingDisabled={loadingDisabled}
          totalCount={totalCount}
          forceLoadMore={forceLoadMore}
          loadMore={loadMore}
          onDelete={handleDelete}
        />
      </div>
    </div>
  );
}

export default App;
