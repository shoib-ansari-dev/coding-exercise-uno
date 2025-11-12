import React from 'react';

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

export default LoadingIndicator;
