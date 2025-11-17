import React from 'react';

const PerformanceLimitMessage = ({ orders, totalCount, loading, forceLoadMore }) => (
  <div className="text-center py-8 bg-blue-50 rounded-lg mx-4 mb-4">
    <div className="text-blue-800">
      <div className="text-lg font-medium mb-2">Performance Limit Reached</div>
      <p className="text-sm mb-3">
        Showing {orders.length.toLocaleString()} items for optimal performance.
        {totalCount && ` (${totalCount.toLocaleString()} total available)`}
      </p>
      <p className="text-xs text-blue-600 mb-4">
        Automatic loading stopped to maintain smooth scrolling. You can manually load more or reset the view.
      </p>
      <div className="flex gap-2 justify-center">
        <button
          onClick={forceLoadMore}
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded text-sm transition-colors"
        >
          {loading ? 'Loading...' : 'Load More Items'}
        </button>
        <button
          onClick={() => window.location.reload()}
          className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded text-sm transition-colors"
        >
          Reset View
        </button>
      </div>
    </div>
  </div>
);

export default PerformanceLimitMessage;
