import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../hooks/usePaginatedOrders';

const CreateOrderForm = ({ onOrderCreated, onCancel }) => {
  const [formData, setFormData] = useState({
    item_name: '',
    order_date: '',
    delivery_date: '',
    quantity: '',
    unit_price: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const firstInputRef = useRef(null);

  // Focus the first input when component mounts
  useEffect(() => {
    const focusTimeout = setTimeout(() => {
      if (firstInputRef.current) {
        firstInputRef.current.focus();
      }
    }, 100);

    return () => clearTimeout(focusTimeout);
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.item_name.trim()) {
      newErrors.item_name = 'Item name is required';
    }

    if (!formData.quantity) {
      newErrors.quantity = 'Quantity is required';
    } else if (parseInt(formData.quantity) <= 0) {
      newErrors.quantity = 'Quantity must be greater than 0';
    }

    if (!formData.unit_price) {
      newErrors.unit_price = 'Unit price is required';
    } else if (parseFloat(formData.unit_price) <= 0) {
      newErrors.unit_price = 'Unit price must be greater than 0';
    }

    if (!formData.order_date) {
      newErrors.order_date = 'Order date is required';
    }

    if (!formData.delivery_date) {
      newErrors.delivery_date = 'Delivery date is required';
    } else if (formData.order_date && new Date(formData.delivery_date) <= new Date(formData.order_date)) {
      newErrors.delivery_date = 'Delivery date must be after order date';
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      // Focus first field with error
      const firstErrorField = Object.keys(formErrors)[0];
      const errorElement = document.querySelector(`[name="${firstErrorField}"]`);
      if (errorElement) {
        errorElement.focus();
      }
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      await axios.post(`${API_URL}/api/purchase-orders`, {
        ...formData,
        quantity: parseInt(formData.quantity),
        unit_price: parseFloat(formData.unit_price)
      });

      // Reset form
      setFormData({
        item_name: '',
        order_date: '',
        delivery_date: '',
        quantity: '',
        unit_price: ''
      });

      onOrderCreated();
    } catch (err) {
      console.error('Create error:', err);
      setErrors({ submit: 'Failed to create order. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e) => {
    // Handle Esc key to cancel
    if (e.key === 'Escape' && !isSubmitting) {
      onCancel();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
      className="grid grid-cols-1 md:grid-cols-2 gap-6"
      noValidate
    >
      {errors.submit && (
        <div className="md:col-span-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm" role="alert">
          {errors.submit}
        </div>
      )}

      <div>
        <label htmlFor="item_name" className="block text-sm font-medium text-gray-700 mb-2">
          Item Name *
        </label>
        <input
          ref={firstInputRef}
          type="text"
          id="item_name"
          name="item_name"
          value={formData.item_name}
          onChange={handleInputChange}
          required
          disabled={isSubmitting}
          className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 ${
            errors.item_name ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
          }`}
          placeholder="Enter item name"
          aria-describedby={errors.item_name ? "item_name_error" : undefined}
          aria-invalid={errors.item_name ? "true" : "false"}
        />
        {errors.item_name && (
          <p id="item_name_error" className="mt-1 text-sm text-red-600" role="alert">
            {errors.item_name}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 mb-2">
          Quantity *
        </label>
        <input
          type="number"
          id="quantity"
          name="quantity"
          value={formData.quantity}
          onChange={handleInputChange}
          required
          min="1"
          disabled={isSubmitting}
          className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 ${
            errors.quantity ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
          }`}
          placeholder="Enter quantity"
          aria-describedby={errors.quantity ? "quantity_error" : undefined}
          aria-invalid={errors.quantity ? "true" : "false"}
        />
        {errors.quantity && (
          <p id="quantity_error" className="mt-1 text-sm text-red-600" role="alert">
            {errors.quantity}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="unit_price" className="block text-sm font-medium text-gray-700 mb-2">
          Unit Price ($) *
        </label>
        <input
          type="number"
          id="unit_price"
          name="unit_price"
          value={formData.unit_price}
          onChange={handleInputChange}
          required
          step="0.01"
          min="0"
          disabled={isSubmitting}
          className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 ${
            errors.unit_price ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
          }`}
          placeholder="0.00"
          aria-describedby={errors.unit_price ? "unit_price_error" : undefined}
          aria-invalid={errors.unit_price ? "true" : "false"}
        />
        {errors.unit_price && (
          <p id="unit_price_error" className="mt-1 text-sm text-red-600" role="alert">
            {errors.unit_price}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="order_date" className="block text-sm font-medium text-gray-700 mb-2">
          Order Date *
        </label>
        <input
          type="date"
          id="order_date"
          name="order_date"
          value={formData.order_date}
          onChange={handleInputChange}
          required
          disabled={isSubmitting}
          className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 ${
            errors.order_date ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
          }`}
          aria-describedby={errors.order_date ? "order_date_error" : undefined}
          aria-invalid={errors.order_date ? "true" : "false"}
        />
        {errors.order_date && (
          <p id="order_date_error" className="mt-1 text-sm text-red-600" role="alert">
            {errors.order_date}
          </p>
        )}
      </div>

      <div className="md:col-span-2">
        <label htmlFor="delivery_date" className="block text-sm font-medium text-gray-700 mb-2">
          Delivery Date *
        </label>
        <input
          type="date"
          id="delivery_date"
          name="delivery_date"
          value={formData.delivery_date}
          onChange={handleInputChange}
          required
          disabled={isSubmitting}
          className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 ${
            errors.delivery_date ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
          }`}
          aria-describedby={errors.delivery_date ? "delivery_date_error" : undefined}
          aria-invalid={errors.delivery_date ? "true" : "false"}
        />
        {errors.delivery_date && (
          <p id="delivery_date_error" className="mt-1 text-sm text-red-600" role="alert">
            {errors.delivery_date}
          </p>
        )}
      </div>

      <div className="md:col-span-2 flex gap-3 pt-4 border-t">
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors duration-200 font-medium"
          aria-label="Create new purchase order"
        >
          {isSubmitting ? (
            <span className="flex items-center justify-center">
              <svg
                className="animate-spin -ml-1 mr-3 h-4 w-4 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Creating Order...
            </span>
          ) : (
            'Create Order'
          )}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors duration-200 font-medium disabled:opacity-50"
          aria-label="Cancel and close dialog"
          title="Cancel (Esc)"
        >
          Cancel
        </button>
      </div>

      {/* Accessibility instructions */}
      <div className="md:col-span-2 text-xs text-gray-500 mt-2">
        <p>* Required fields. Press Esc to cancel, Tab to navigate between fields.</p>
      </div>
    </form>
  );
};

export default CreateOrderForm;
