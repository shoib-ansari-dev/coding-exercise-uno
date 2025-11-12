import React from 'react';
import { FixedSizeList as List } from 'react-window';
import { useInView } from 'react-intersection-observer';
import OrderCard from './OrderCard';
import LoadingIndicator from './LoadingIndicator';
import PerformanceLimitMessage from './PerformanceLimitMessage';
import { MAX_LOADED_ITEMS } from '../hooks/usePaginatedOrders';

const VirtualizedOrderList = ({
  orders,
  loading,
  hasNext,
  loadingDisabled,
  totalCount,
  forceLoadMore,
  loadMore,
  onDelete,
  onCardClick,
  searchTerm = ''
}) => {
  // Refs for preventing multiple API calls
  const isLoadingMoreRef = React.useRef(false);
  const lastLoadTimeRef = React.useRef(0);
  const listRef = React.useRef(null);

  // Keyboard navigation for the list
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if (!listRef.current) return;

      // Only handle arrow keys when focus is within the list
      const focusedElement = document.activeElement;
      const isWithinList = listRef.current.contains(focusedElement);

      if (!isWithinList) return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          navigateToNextCard(focusedElement);
          break;
        case 'ArrowUp':
          e.preventDefault();
          navigateToPrevCard(focusedElement);
          break;
        case 'Home':
          e.preventDefault();
          navigateToFirstCard();
          break;
        case 'End':
          e.preventDefault();
          navigateToLastCard();
          break;
        default:
          break;
      }
    };

    const navigateToNextCard = (currentElement) => {
      const cards = listRef.current.querySelectorAll('[role="article"]');
      const currentIndex = Array.from(cards).indexOf(currentElement.closest('[role="article"]'));
      const nextIndex = Math.min(currentIndex + 1, cards.length - 1);
      cards[nextIndex]?.focus();
    };

    const navigateToPrevCard = (currentElement) => {
      const cards = listRef.current.querySelectorAll('[role="article"]');
      const currentIndex = Array.from(cards).indexOf(currentElement.closest('[role="article"]'));
      const prevIndex = Math.max(currentIndex - 1, 0);
      cards[prevIndex]?.focus();
    };

    const navigateToFirstCard = () => {
      const firstCard = listRef.current.querySelector('[role="article"]');
      firstCard?.focus();
    };

    const navigateToLastCard = () => {
      const cards = listRef.current.querySelectorAll('[role="article"]');
      const lastCard = cards[cards.length - 1];
      lastCard?.focus();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Intersection observer for infinite scroll with proper throttling
  const { ref: loadingRef, inView } = useInView({
    threshold: 0.1,
    rootMargin: '200px', // Trigger earlier to improve UX
    triggerOnce: false
  });

  // Throttled load more function to prevent rapid API calls
  const throttledLoadMore = React.useCallback(() => {
    const now = Date.now();
    const timeSinceLastLoad = now - lastLoadTimeRef.current;

    // Prevent calls within 300ms of each other (reduced from 500ms)
    if (timeSinceLastLoad < 300 && lastLoadTimeRef.current > 0) {
      console.log('⏱️ Throttling load more call - too soon:', timeSinceLastLoad + 'ms');
      return;
    }

    // Prevent duplicate calls but with timeout safety
    if (isLoadingMoreRef.current) {
      console.log('⚠️ Load more already in progress');
      return;
    }

    // Check all conditions before making API call
    if (!hasNext) {
      console.log('❌ No more data available');
      return;
    }

    if (loading) {
      console.log('❌ Still loading previous request');
      return;
    }

    if (loadingDisabled) {
      console.log('❌ Loading disabled');
      return;
    }

    if (orders.length >= MAX_LOADED_ITEMS) {
      console.log('❌ Max items reached');
      return;
    }

    console.log('✅ Triggering load more from scroll - conditions met');
    isLoadingMoreRef.current = true;
    lastLoadTimeRef.current = now;

    loadMore();

    // Reset flag after loading completes (reduced timeout and add safety)
    setTimeout(() => {
      isLoadingMoreRef.current = false;
      console.log('🔓 Load more flag reset');
    }, 500);
  }, [hasNext, loading, loadingDisabled, orders.length, loadMore]);

  // Load more when loading indicator comes into view - with proper throttling
  React.useEffect(() => {
    if (inView) {
      throttledLoadMore();
    }
  }, [inView, throttledLoadMore]);

  // Handle swipe delete animation callback
  const handleSwipeDelete = React.useCallback((orderId) => {
    // This is called after the swipe animation completes
    // The actual deletion is handled by onDelete, this is just for UI cleanup
    console.log('Swipe delete animation completed for order:', orderId);
  }, []);

  // Memoized data for virtualized list
  const listData = React.useMemo(() => ({
    orders,
    onDelete,
    onSwipeDelete: handleSwipeDelete,
    onCardClick
  }), [orders, onDelete, handleSwipeDelete, onCardClick]);

  if (loading && orders.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
        <p className="mt-2 text-gray-600">Loading purchase orders...</p>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-12 text-center">
        {searchTerm ? (
          <div>
            <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <p className="text-gray-500 text-lg font-medium mb-2">No orders found</p>
            <p className="text-gray-400 text-sm">
              No purchase orders match your search for "{searchTerm}".
              <br />
              Try adjusting your search terms or browse all orders.
            </p>
          </div>
        ) : (
          <div>
            <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            <p className="text-gray-500 text-lg font-medium mb-2">No purchase orders yet</p>
            <p className="text-gray-400 text-sm">Create your first purchase order to get started.</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-gray-50 rounded-lg">
      {/* Virtualized List for Performance */}
      <div
        ref={listRef}
        role="list"
        aria-label={`Purchase orders list ${searchTerm ? `filtered by ${searchTerm}` : ''}`}
        aria-live="polite"
        aria-busy={loading}
      >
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

        {/* Screen reader instructions */}
        <div className="sr-only" aria-live="polite">
          Use arrow keys to navigate between orders. Press Enter or Space to interact with an order. Press Delete or Backspace to delete an order.
        </div>
      </div>

      {/* Loading indicator for infinite scroll */}
      {hasNext && !loadingDisabled && orders.length < MAX_LOADED_ITEMS && (
        <div ref={loadingRef}>
          <LoadingIndicator inView={inView} />
        </div>
      )}

      {/* Performance limit reached */}
      {loadingDisabled && hasNext && (
        <PerformanceLimitMessage
          orders={orders}
          totalCount={totalCount}
          loading={loading}
          forceLoadMore={forceLoadMore}
        />
      )}

      {/* True end of data */}
      {!hasNext && !loadingDisabled && orders.length > 0 && (
        <div className="text-center py-8 text-gray-500">
          <p>You've reached the end of the list!</p>
          {totalCount && (
            <p className="text-sm mt-1">Showing all {orders.length.toLocaleString()} of {totalCount.toLocaleString()} orders</p>
          )}
        </div>
      )}
    </div>
  );
};

export default VirtualizedOrderList;
