import React from 'react';

const Header = ({ totalCount }) => (
  <header className="mb-8" role="banner">
    <h1 className="text-3xl font-semibold text-gray-900">Purchase Orders</h1>
    <div className="mt-2 flex items-center gap-4">
      <p className="text-sm text-gray-600">Manage and track your purchase orders</p>
      {totalCount && (
        <span
          className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium"
          aria-label={`${totalCount.toLocaleString()} total orders available`}
        >
          {totalCount.toLocaleString()} total orders
        </span>
      )}
    </div>
  </header>
);

export default Header;
