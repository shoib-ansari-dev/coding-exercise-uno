import React from 'react';

const OrderCard = React.memo(({ index, style, data }) => {
  const { orders, onDelete } = data;
  const order = orders[index];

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

  return (
    <div style={style} className="px-4 py-2">
      <div className="bg-white rounded-lg shadow hover:shadow-md transition-shadow duration-200 p-4 border border-gray-100">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">{order.item_name}</h3>
            <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
              <span>{order.quantity} units × {formatCurrency(order.unit_price)}</span>
              <span className="font-semibold text-gray-900">{formatCurrency(order.total_price)}</span>
            </div>
          </div>
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(order.order_date, order.delivery_date)}`}>
            {getStatus(order.order_date, order.delivery_date)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex gap-4 text-sm text-gray-500">
            <span>Ordered: {formatDate(order.order_date)}</span>
            <span>Delivery: {formatDate(order.delivery_date)}</span>
          </div>
          <button
            onClick={() => onDelete(order.id)}
            className="text-red-600 hover:text-red-800 transition-colors duration-200 text-sm font-medium"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
});

OrderCard.displayName = 'OrderCard';

export default OrderCard;
