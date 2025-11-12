import React, { useEffect, useRef } from 'react';

const OrderDetailPanel = ({
  isOpen,
  onClose,
  order
}) => {
  const panelRef = useRef(null);
  const closeButtonRef = useRef(null);
  const previousActiveElement = useRef(null);

  // Focus management and body scroll lock
  useEffect(() => {
    if (isOpen) {
      // Store previously focused element
      previousActiveElement.current = document.activeElement;

      // Lock body scroll
      document.body.style.overflow = 'hidden';

      // Focus close button after animation
      const focusTimeout = setTimeout(() => {
        if (closeButtonRef.current) {
          closeButtonRef.current.focus();
        }
      }, 300);

      return () => {
        clearTimeout(focusTimeout);
        document.body.style.overflow = 'unset';

        // Restore focus to previously focused element
        if (previousActiveElement.current) {
          previousActiveElement.current.focus();
        }
      };
    }
  }, [isOpen]);

  // Keyboard event handling
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;

      switch (e.key) {
        case 'Escape':
          e.preventDefault();
          onClose();
          break;
        case 'Tab':
          handleTabNavigation(e);
          break;
        default:
          break;
      }
    };

    const handleTabNavigation = (e) => {
      if (!panelRef.current) return;

      const focusableElements = panelRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const focusableArray = Array.from(focusableElements);

      if (focusableArray.length === 0) return;

      const currentIndex = focusableArray.indexOf(document.activeElement);

      if (e.shiftKey) {
        // Shift + Tab (backwards)
        e.preventDefault();
        const prevIndex = currentIndex <= 0 ? focusableArray.length - 1 : currentIndex - 1;
        focusableArray[prevIndex]?.focus();
      } else {
        // Tab (forwards)
        e.preventDefault();
        const nextIndex = currentIndex >= focusableArray.length - 1 ? 0 : currentIndex + 1;
        focusableArray[nextIndex]?.focus();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen || !order) return null;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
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
    const orderD = new Date(orderDate);
    const deliveryD = new Date(deliveryDate);

    if (deliveryD < now) return 'bg-green-100 text-green-800 border-green-200';
    if (orderD > now) return 'bg-blue-100 text-blue-800 border-blue-200';
    return 'bg-yellow-100 text-yellow-800 border-yellow-200';
  };

  const getStatus = (orderDate, deliveryDate) => {
    const now = new Date();
    const orderD = new Date(orderDate);
    const deliveryD = new Date(deliveryDate);

    if (deliveryD < now) return 'Delivered';
    if (orderD > now) return 'Pending';
    return 'In Transit';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Delivered':
        return (
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
          </svg>
        );
      case 'Pending':
        return (
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case 'In Transit':
        return (
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      default:
        return null;
    }
  };

  const status = getStatus(order.order_date, order.delivery_date);

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="panel-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black bg-opacity-50 panel-backdrop transition-opacity duration-300 animate-fadeIn"
        onClick={handleBackdropClick}
        aria-hidden="true"
      />

      {/* Panel */}
      <div className="absolute inset-y-0 right-0 flex max-w-full pl-4 sm:pl-6 lg:pl-8">
        <div
          ref={panelRef}
          className="w-screen order-detail-panel transform transition-transform duration-300 ease-in-out animate-slideInFromRight"
        >
          <div className="flex h-full flex-col bg-white shadow-xl">
            {/* Header */}
            <div className="bg-gray-50 px-4 py-6 border-b border-gray-200">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h2
                    id="panel-title"
                    className="text-xl font-semibold text-gray-900"
                  >
                    Order Details
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Order #{order.id}
                  </p>
                </div>
                <button
                  ref={closeButtonRef}
                  onClick={onClose}
                  className="ml-3 flex h-7 w-7 items-center justify-center rounded-full bg-white text-gray-400 hover:bg-gray-100 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  aria-label="Close panel"
                  title="Close panel (Esc)"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto panel-content">
              <div className="px-4 py-6 space-y-6">

                {/* Status Section */}
                <div>
                  <h3 className="text-sm font-medium text-gray-900 mb-3">Status</h3>
                  <div className={`inline-flex items-center px-3 py-2 rounded-lg border text-sm font-medium ${getStatusColor(order.order_date, order.delivery_date)}`}>
                    {getStatusIcon(status)}
                    {status}
                  </div>
                </div>

                {/* Basic Information */}
                <div>
                  <h3 className="text-sm font-medium text-gray-900 mb-3">Basic Information</h3>
                  <div className="space-y-3">
                    <div>
                      <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Item Name</dt>
                      <dd className="mt-1 text-sm text-gray-900 font-medium">{order.item_name}</dd>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Quantity</dt>
                        <dd className="mt-1 text-sm text-gray-900">{order.quantity.toLocaleString()} units</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Unit Price</dt>
                        <dd className="mt-1 text-sm text-gray-900">{formatCurrency(order.unit_price)}</dd>
                      </div>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Total Amount</dt>
                      <dd className="mt-1 text-lg font-semibold text-gray-900">{formatCurrency(order.total_price)}</dd>
                    </div>
                  </div>
                </div>

                {/* Date Information */}
                <div>
                  <h3 className="text-sm font-medium text-gray-900 mb-3">Important Dates</h3>
                  <div className="space-y-3">
                    <div>
                      <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Order Date</dt>
                      <dd className="mt-1 text-sm text-gray-900">{formatDate(order.order_date)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Expected Delivery</dt>
                      <dd className="mt-1 text-sm text-gray-900">{formatDate(order.delivery_date)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Processing Time</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        {Math.ceil((new Date(order.delivery_date) - new Date(order.order_date)) / (1000 * 60 * 60 * 24))} days
                      </dd>
                    </div>
                  </div>
                </div>

                {/* Extended Details (Mock data for demonstration) */}
                <div>
                  <h3 className="text-sm font-medium text-gray-900 mb-3">Additional Details</h3>
                  <div className="space-y-3">
                    <div>
                      <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Category</dt>
                      <dd className="mt-1 text-sm text-gray-900">Office Supplies</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Vendor</dt>
                      <dd className="mt-1 text-sm text-gray-900">Office Solutions Inc.</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Shipping Address</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        123 Business Ave<br />
                        Suite 400<br />
                        New York, NY 10001
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Description</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        High-quality {order.item_name.toLowerCase()} for office use. Professional grade with extended warranty coverage.
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">Notes</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        Priority delivery requested. Please coordinate with reception for delivery scheduling.
                      </dd>
                    </div>
                  </div>
                </div>

                {/* Order Summary */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-gray-900 mb-3">Order Summary</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Subtotal</span>
                      <span className="text-gray-900">{formatCurrency(order.total_price * 0.9)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Tax (10%)</span>
                      <span className="text-gray-900">{formatCurrency(order.total_price * 0.1)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Shipping</span>
                      <span className="text-gray-900">Free</span>
                    </div>
                    <div className="border-t border-gray-200 pt-2 flex justify-between font-medium">
                      <span className="text-gray-900">Total</span>
                      <span className="text-gray-900">{formatCurrency(order.total_price)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Actions (Optional) */}
            <div className="border-t border-gray-200 px-4 py-4">
              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-900 px-4 py-2 rounded-lg transition-colors duration-200 font-medium focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
                >
                  Close
                </button>
                {/*<button*/}
                {/*  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"*/}
                {/*  aria-label="Edit this order"*/}
                {/*>*/}
                {/*  Edit Order*/}
                {/*</button>*/}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailPanel;
