import React, { useState, useCallback } from 'react';
import axios from 'axios';

// Import components
import Header from './components/Header';
import ErrorMessage from './components/ErrorMessage';
import CreateOrderForm from './components/CreateOrderForm';
import VirtualizedOrderList from './components/VirtualizedOrderList';
import Modal from './components/Modal';
import SearchBar from './components/SearchBar';
import OrderDetailPanel from './components/OrderDetailPanel';
import { ToastProvider, useToast } from './components/Toast';
import ErrorBoundary, { AppErrorBoundary, AsyncErrorBoundary } from './components/ErrorBoundary';

// Import custom hooks
import { usePaginatedOrders, API_URL } from './hooks/usePaginatedOrders';
import { useGlobalErrorHandler, getErrorMessage, categorizeError } from './hooks/useErrorHandling';

function AppContent() {
  const {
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
  } = usePaginatedOrders();

  const [showModal, setShowModal] = useState(false);
  const [showDetailPanel, setShowDetailPanel] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const { showSuccess, showError } = useToast();

  // Enable global error handling
  useGlobalErrorHandler();

  // Handle delete function with toast notifications
  const handleDelete = useCallback(async (id) => {
    try {
      await axios.delete(`${API_URL}/api/purchase-orders/${id}`);
      showSuccess('Order deleted successfully');
      refetch(); // Refetch to update the list
    } catch (err) {
      console.error('Delete error:', err);
      showError('Failed to delete order. Please try again.');
      throw err; // Re-throw so the modal can handle the error state
    }
  }, [refetch, showSuccess, showError]);

  const handleOrderCreated = () => {
    setShowModal(false);
    showSuccess('Order created successfully');
    refetch(); // Refetch to update the list
  };

  const handleCloseModal = () => {
    setShowModal(false);
  };

  const handleCardClick = useCallback((order) => {
    setSelectedOrder(order);
    setShowDetailPanel(true);
  }, []);

  const handleCloseDetailPanel = () => {
    setShowDetailPanel(false);
    setSelectedOrder(null);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Skip link for keyboard navigation */}
      <a
        href="#main-content"
        className="skip-link focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        Skip to main content
      </a>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Header totalCount={totalCount} />

        <ErrorMessage error={error} />

        {/* Search and Actions Bar */}
        <div className="mb-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <SearchBar
            onSearch={handleSearch}
            placeholder="Search by item name..."
            className="flex-1 max-w-md"
          />

          <button
            onClick={() => setShowModal(true)}
            className="bg-blue-600 hover:bg-blue-700 focus:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 text-white px-6 py-3 rounded-lg transition-colors duration-200 font-medium shadow-lg hover:shadow-xl flex items-center gap-2 whitespace-nowrap"
            aria-label="Create new purchase order"
            title="Create new purchase order"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            New Purchase Order
          </button>
        </div>

        {/* Search Results Info */}
        {searchTerm && (
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm text-blue-700">
                Search results for: <strong>"{searchTerm}"</strong>
                {totalCount && ` (${totalCount.toLocaleString()} results)`}
              </span>
              <button
                onClick={() => handleSearch('')}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                Clear search
              </button>
            </div>
          </div>
        )}

        <main id="main-content" role="main" aria-label="Purchase orders list">
          <VirtualizedOrderList
            orders={orders}
            loading={loading}
            hasNext={hasNext}
            loadingDisabled={loadingDisabled}
            totalCount={totalCount}
            forceLoadMore={forceLoadMore}
            loadMore={loadMore}
            onDelete={handleDelete}
            onCardClick={handleCardClick}
            searchTerm={searchTerm}
          />
        </main>

        <Modal
          isOpen={showModal}
          onClose={handleCloseModal}
          title="Create New Purchase Order"
        >
          <CreateOrderForm
            onOrderCreated={handleOrderCreated}
            onCancel={handleCloseModal}
          />
        </Modal>

        <OrderDetailPanel
          isOpen={showDetailPanel}
          onClose={handleCloseDetailPanel}
          order={selectedOrder}
        />
      </div>
    </div>
  );
}

// Main App component with Toast Provider
function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}

export default App;
