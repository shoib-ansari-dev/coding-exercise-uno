import React, { useEffect, useRef } from 'react';

const DeleteConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  order,
  isDeleting = false
}) => {
  const modalRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const deleteButtonRef = useRef(null);
  const closeButtonRef = useRef(null);

  // Focus management and keyboard navigation
  useEffect(() => {
    if (isOpen) {
      // Focus the first interactive element (close button) when modal opens
      const focusTimeout = setTimeout(() => {
        if (closeButtonRef.current) {
          closeButtonRef.current.focus();
        }
      }, 100);

      // Prevent body scroll when modal is open
      document.body.style.overflow = 'hidden';

      return () => {
        clearTimeout(focusTimeout);
        document.body.style.overflow = 'unset';
      };
    }
  }, [isOpen]);

  // Keyboard event handling
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen || isDeleting) return;

      switch (e.key) {
        case 'Escape':
          e.preventDefault();
          handleClose();
          break;
        case 'Tab':
          handleTabNavigation(e);
          break;
        case 'Enter':
          // If focus is on delete button, confirm deletion
          if (document.activeElement === deleteButtonRef.current) {
            e.preventDefault();
            onConfirm();
          }
          break;
        default:
          break;
      }
    };

    const handleTabNavigation = (e) => {
      const focusableElements = [
        closeButtonRef.current,
        cancelButtonRef.current,
        deleteButtonRef.current
      ].filter(Boolean);

      const currentIndex = focusableElements.indexOf(document.activeElement);

      if (e.shiftKey) {
        // Shift + Tab (backwards)
        e.preventDefault();
        const prevIndex = currentIndex <= 0 ? focusableElements.length - 1 : currentIndex - 1;
        focusableElements[prevIndex]?.focus();
      } else {
        // Tab (forwards)
        e.preventDefault();
        const nextIndex = currentIndex >= focusableElements.length - 1 ? 0 : currentIndex + 1;
        focusableElements[nextIndex]?.focus();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, isDeleting, onConfirm]);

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

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && !isDeleting) {
      onClose();
    }
  };

  const handleClose = () => {
    if (!isDeleting) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      aria-describedby="delete-modal-description"
    >
      <div
        ref={modalRef}
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-slideUp"
        role="document"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <h2
              id="delete-modal-title"
              className="text-xl font-semibold text-gray-900"
            >
              Delete Order
            </h2>
            {!isDeleting && (
              <button
                ref={closeButtonRef}
                onClick={handleClose}
                className="text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors p-1 rounded"
                aria-label="Close dialog"
                title="Close dialog (Esc)"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Order Details */}
        <div className="px-6 py-4">
          <div className="mb-4">
            <p
              id="delete-modal-description"
              className="text-gray-600 mb-4"
            >
              Are you sure you want to delete this purchase order? This action cannot be undone.
            </p>
          </div>

          {/* Order Summary Card */}
          <div className="bg-gray-50 rounded-lg p-4 space-y-3">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 text-lg">{order.item_name}</h3>
                <p className="text-sm text-gray-500">Order #{order.id}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-lg text-gray-900">{formatCurrency(order.total_price)}</p>
                <p className="text-sm text-gray-500">{order.quantity} units</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-gray-200">
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Order Date</p>
                <p className="text-sm text-gray-900">{formatDate(order.order_date)}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Delivery Date</p>
                <p className="text-sm text-gray-900">{formatDate(order.delivery_date)}</p>
              </div>
            </div>

            <div className="pt-2 border-t border-gray-200">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Unit Price:</span>
                <span className="text-sm font-medium text-gray-900">{formatCurrency(order.unit_price)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
          <button
            ref={cancelButtonRef}
            onClick={handleClose}
            disabled={isDeleting}
            className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Cancel deletion"
            title="Cancel (Esc)"
          >
            Cancel
          </button>
          <button
            ref={deleteButtonRef}
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            aria-label={`Delete order ${order.item_name}`}
            title="Delete order (Enter)"
          >
            {isDeleting ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Deleting...
              </>
            ) : (
              'Delete Order'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmationModal;
