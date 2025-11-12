import React, { useState } from 'react';
import SwipeableCard from './SwipeableCard';
import DeleteConfirmationModal from './DeleteConfirmationModal';

const OrderCard = React.memo(({ index, style, data }) => {
  const { orders, onDelete, onSwipeDelete, onCardClick } = data;
  const order = orders[index];

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isAnimatingOut, setIsAnimatingOut] = useState(false);
  const [isSwiping, setIsSwiping] = useState(false);
  const swipeCardRef = React.useRef(null);
  const clickStartTime = React.useRef(0);
  const clickStartPos = React.useRef({ x: 0, y: 0 });

  if (!order) {
    return (
      <div style={style} className="px-4 py-2">
        <div className="bg-white rounded-lg shadow p-4 animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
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
    const order = new Date(orderDate);
    const delivery = new Date(deliveryDate);

    if (delivery < now) return 'bg-green-100 text-green-800';
    if (order > now) return 'bg-blue-100 text-blue-800';
    return 'bg-yellow-100 text-yellow-800';
  };

  const getStatus = (orderDate, deliveryDate) => {
    const now = new Date();
    const order = new Date(orderDate);
    const delivery = new Date(deliveryDate);

    if (delivery < now) return 'Delivered';
    if (order > now) return 'Pending';
    return 'In Transit';
  };

  const handleSwipeStart = () => {
    // Don't immediately set swiping - wait for actual movement
    // This will be set when significant movement is detected
  };

  const handlePointerDown = (e) => {
    clickStartTime.current = Date.now();
    clickStartPos.current = { x: e.clientX || e.touches?.[0]?.clientX || 0, y: e.clientY || e.touches?.[0]?.clientY || 0 };
  };

  const handleSwipeEnd = () => {
    // Add a delay to prevent immediate click after swipe
    setTimeout(() => {
      setIsSwiping(false);
    }, 200);
  };

  const handleSwipeLeft = () => {
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      await onDelete(order.id);
      setShowDeleteModal(false);
      setIsAnimatingOut(true);

      // Animate card out
      setTimeout(() => {
        // Card will be removed from the list by the parent component
        if (onSwipeDelete) {
          onSwipeDelete(order.id);
        }
      }, 300);
    } catch (error) {
      console.error('Error deleting order:', error);
      // Reset the card on error
      if (swipeCardRef.current) {
        swipeCardRef.current.resetToPosition(0);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteCancel = () => {
    setShowDeleteModal(false);
    // Reset the swipe card to its original position
    if (swipeCardRef.current) {
      swipeCardRef.current.resetToPosition(0);
    }
  };

  // Button delete handler (for the delete button, not swipe)
  const handleButtonDelete = (e) => {
    e.stopPropagation();
    setShowDeleteModal(true);
  };

  // Card click handler to open detail panel
  const handleCardClick = (e) => {
    // Don't trigger if clicking on the delete button
    if (e.target.closest('button')) {
      return;
    }

    // Don't trigger if the card is currently being swiped
    if (isSwiping) {
      return;
    }

    // For keyboard events, always allow
    if (e.type === 'keydown' || !e.clientX) {
      if (onCardClick) {
        onCardClick(order);
      }
      return;
    }

    // For mouse/touch clicks, allow them unless it was clearly a swipe
    if (onCardClick) {
      onCardClick(order);
    }
  };

  if (isAnimatingOut) {
    return (
      <div style={style} className="px-4 py-2">
        <div className="animate-cardCollapse">
          {/* Empty div for collapse animation */}
        </div>
      </div>
    );
  }

  return (
    <>
      <div style={style} className="px-4 py-2">
        <SwipeableCard
          ref={swipeCardRef}
          onSwipeLeft={handleSwipeLeft}
          onSwipeStart={handleSwipeStart}
          onSwipeEnd={handleSwipeEnd}
          threshold={0.5}
          className="swipe-card"
          disabled={isDeleting}
        >
          <div
            className="bg-white rounded-lg shadow hover:shadow-md focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 p-4 border border-gray-100 cursor-pointer"
            tabIndex={0}
            role="article"
            aria-labelledby={`order-title-${order.id}`}
            aria-describedby={`order-details-${order.id}`}
            onClick={handleCardClick}
            onMouseDown={handlePointerDown}
            onTouchStart={handlePointerDown}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleCardClick(e);
              } else if (e.key === 'Delete' || e.key === 'Backspace') {
                e.preventDefault();
                handleButtonDelete(e);
              } else if (e.key === 'Tab' && !e.shiftKey) {
                // Tab should move to the delete button
                e.preventDefault();
                e.currentTarget.querySelector('button')?.focus();
              }
            }}
            title="Click to view order details"
          >
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3
              id={`order-title-${order.id}`}
              className="text-lg font-semibold text-gray-900 mb-1"
            >
              {order.item_name}
            </h3>
            <div
              id={`order-details-${order.id}`}
              className="flex items-center gap-4 text-sm text-gray-600 mb-2"
            >
              <span aria-label={`${order.quantity} units at ${formatCurrency(order.unit_price)} each`}>
                {order.quantity} units × {formatCurrency(order.unit_price)}
              </span>
              <span
                className="font-semibold text-gray-900"
                aria-label={`Total price: ${formatCurrency(order.total_price)}`}
              >
                {formatCurrency(order.total_price)}
              </span>
            </div>
          </div>
          <span
            className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(order.order_date, order.delivery_date)}`}
            aria-label={`Status: ${getStatus(order.order_date, order.delivery_date)}`}
          >
            {getStatus(order.order_date, order.delivery_date)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex gap-4 text-sm text-gray-500">
            <span aria-label={`Ordered on ${formatDate(order.order_date)}`}>
              Ordered: {formatDate(order.order_date)}
            </span>
            <span aria-label={`Delivery on ${formatDate(order.delivery_date)}`}>
              Delivery: {formatDate(order.delivery_date)}
            </span>
          </div>
          <button
            onClick={handleButtonDelete}
            className="text-red-600 hover:text-red-800 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors duration-200 text-sm font-medium px-2 py-1 rounded"
            aria-label={`Delete order for ${order.item_name}`}
            title="Delete this order"
          >
            Delete
          </button>
        </div>
          </div>
        </SwipeableCard>
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={showDeleteModal}
        onClose={handleDeleteCancel}
        onConfirm={handleDeleteConfirm}
        order={order}
        isDeleting={isDeleting}
      />
    </>
  );
});

OrderCard.displayName = 'OrderCard';

export default OrderCard;
