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
  onDelete
}) => {
  // Intersection observer for infinite scroll
  const { ref: loadingRef, inView } = useInView({
    threshold: 0.1,
    rootMargin: '100px'
  });

  // Load more when loading indicator comes into view (with performance limits)
  React.useEffect(() => {
    if (inView && hasNext && !loading && !loadingDisabled && orders.length < MAX_LOADED_ITEMS) {
      loadMore();
    }
  }, [inView, hasNext, loading, loadingDisabled, orders.length, loadMore]);

  // Memoized data for virtualized list
  const listData = React.useMemo(() => ({
    orders,
    onDelete
  }), [orders, onDelete]);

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
        <p className="text-gray-500">No purchase orders found. Create one to get started.</p>
      </div>
    );
  }

  return (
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
