import React from 'react';
import { FixedSizeList as List } from 'react-window';
import { useInView } from 'react-intersection-observer';
import OrderCard from './OrderCard';
import SafeOrderCard from './SafeOrderCard';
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

  // Intersection observer for infinite scroll trigger
  const { ref: infiniteScrollTrigger, inView: triggerInView } = useInView({
    threshold: 0.1,
    rootMargin: '100px', // Trigger 100px before reaching the bottom
    triggerOnce: false
  });

  // Enhanced load more function with better conditions checking
  const handleLoadMore = React.useCallback(() => {
    const now = Date.now();
    const timeSinceLastLoad = now - lastLoadTimeRef.current;

    console.log('🔄 handleLoadMore called', {
      hasNext,
      loading,
      loadingDisabled,
      ordersLength: orders.length,
      isLoadingMoreInProgress: isLoadingMoreRef.current,
      timeSinceLastLoad
    });

    // Prevent rapid successive calls
    if (timeSinceLastLoad < 500 && lastLoadTimeRef.current > 0) {
      console.log('⏱️ Throttling - too soon:', timeSinceLastLoad + 'ms');
      return;
    }

    // Prevent duplicate calls
    if (isLoadingMoreRef.current) {
      console.log('⚠️ Load more already in progress');
      return;
    }

    // Check if there's more data to load
    if (!hasNext) {
      console.log('❌ No more data available');
      return;
    }

    // Don't load if already loading
    if (loading) {
      console.log('❌ Still loading previous request');
      return;
    }

    // Check performance limits
    if (loadingDisabled && orders.length >= MAX_LOADED_ITEMS) {
      console.log('❌ Performance limit reached');
      return;
    }

    console.log('✅ Triggering load more - all conditions met');
    isLoadingMoreRef.current = true;
    lastLoadTimeRef.current = now;

    // Call the loadMore function
    loadMore();

    // Reset loading flag after a delay
    setTimeout(() => {
      isLoadingMoreRef.current = false;
      console.log('🔓 Load more flag reset');
    }, 1000);
  }, [hasNext, loading, loadingDisabled, orders.length, loadMore]);

  // Enhanced load more with throttling that matches the hook
  const handleEnhancedLoadMore = React.useCallback(() => {
    const now = Date.now();
    const timeSinceLastLoad = now - lastLoadTimeRef.current;

    // Prevent rapid calls
    if (timeSinceLastLoad < 500 && lastLoadTimeRef.current > 0) {
      console.log('⏱️ UI Throttling load more - too soon:', timeSinceLastLoad + 'ms');
      return;
    }

    if (isLoadingMoreRef.current) {
      console.log('⚠️ UI Load more already in progress');
      return;
    }

    if (!hasNext || loading || (loadingDisabled && orders.length >= MAX_LOADED_ITEMS)) {
      return;
    }

    console.log('✅ UI Triggering load more');
    isLoadingMoreRef.current = true;
    lastLoadTimeRef.current = now;

    loadMore();

    setTimeout(() => {
      isLoadingMoreRef.current = false;
    }, 1000);
  }, [hasNext, loading, loadingDisabled, orders.length, loadMore]);

  // Trigger load more when the trigger element comes into view
  React.useEffect(() => {
    if (triggerInView && hasNext && !loading && !isLoadingMoreRef.current) {
      console.log('🎯 Infinite scroll trigger activated');
      handleEnhancedLoadMore();
    }
  }, [triggerInView, hasNext, loading, handleEnhancedLoadMore]);

  // Add multiple scroll detection methods as backup
  React.useEffect(() => {
    const handleWindowScroll = () => {
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const isNearBottom = scrollTop + windowHeight >= documentHeight - 300;

      if (isNearBottom && hasNext && !loading && !isLoadingMoreRef.current) {
        console.log('🌐 Window scroll infinite scroll triggered');
        handleEnhancedLoadMore();
      }
    };

    const handleListScroll = () => {
      if (!listRef.current) return;

      const listElement = listRef.current.querySelector('[role="list"]') || listRef.current;
      const { scrollTop, scrollHeight, clientHeight } = listElement;
      const isNearBottom = scrollTop + clientHeight >= scrollHeight - 200;

      if (isNearBottom && hasNext && !loading && !isLoadingMoreRef.current) {
        console.log('📜 List scroll infinite scroll triggered');
        handleEnhancedLoadMore();
      }
    };

    // Add both window and list scroll listeners
    window.addEventListener('scroll', handleWindowScroll);
    const listElement = listRef.current;
    if (listElement) {
      listElement.addEventListener('scroll', handleListScroll);
    }

    return () => {
      window.removeEventListener('scroll', handleWindowScroll);
      if (listElement) {
        listElement.removeEventListener('scroll', handleListScroll);
      }
    };
  }, [hasNext, loading, handleEnhancedLoadMore]);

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
          {SafeOrderCard}
        </List>

        {/* Screen reader instructions */}
        <div className="sr-only" aria-live="polite">
          Use arrow keys to navigate between orders. Press Enter or Space to interact with an order. Press Delete or Backspace to delete an order.
        </div>
      </div>

      {/* Infinite scroll trigger and manual load more - positioned at the bottom */}
      {hasNext && !loadingDisabled && orders.length < MAX_LOADED_ITEMS && (
        <div ref={infiniteScrollTrigger} className="py-4">
          {loading ? (
            <div className="text-center">
              <div className="inline-flex items-center px-4 py-2 font-semibold leading-6 text-sm shadow rounded-md text-blue-500 bg-white">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Loading more orders...
              </div>
            </div>
          ) : (
            <div className="text-center py-4">
              <div className="text-gray-400 text-sm mb-2">Scroll down to load more orders</div>
              <button
                onClick={() => {
                  console.log('🔘 Manual load more button clicked');
                  loadMore();
                }}
                disabled={loading}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Load More Orders
              </button>
            </div>
          )}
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
      {!hasNext && orders.length > 0 && (
        <div className="text-center py-8 text-gray-500">
          <div className="inline-flex items-center">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
            </svg>
            <p>You've reached the end of the list!</p>
          </div>
          {totalCount && (
            <p className="text-sm mt-1">Showing all {orders.length.toLocaleString()} of {totalCount.toLocaleString()} orders</p>
          )}
        </div>
      )}
    </div>
  );
};

export default VirtualizedOrderList;
