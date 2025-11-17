import { useEffect } from 'react';

// Hook to catch and handle async errors
export const useAsyncError = () => {
  const throwError = (error) => {
    // This will trigger the nearest error boundary
    throw error;
  };

  return throwError;
};

// Hook to handle global unhandled promise rejections
export const useGlobalErrorHandler = () => {
  useEffect(() => {
    const handleUnhandledRejection = (event) => {
      console.error('Unhandled promise rejection:', event.reason);

      // In production, you might want to send this to an error reporting service
      if (process.env.NODE_ENV === 'production') {
        // logErrorToService(event.reason);
      }

      // Prevent the default browser behavior
      event.preventDefault();
    };

    const handleError = (event) => {
      console.error('Global error:', event.error);

      // In production, you might want to send this to an error reporting service
      if (process.env.NODE_ENV === 'production') {
        // logErrorToService(event.error);
      }
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleError);

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleError);
    };
  }, []);
};

// Hook for handling API errors with retry logic
export const useApiError = () => {
  const handleApiError = (error, retryFn, maxRetries = 3) => {
    let retryCount = 0;

    const retry = async () => {
      if (retryCount < maxRetries) {
        retryCount++;
        try {
          return await retryFn();
        } catch (err) {
          if (retryCount >= maxRetries) {
            throw err;
          }
          // Exponential backoff
          const delay = Math.pow(2, retryCount) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
          return retry();
        }
      }
      throw error;
    };

    return retry;
  };

  return { handleApiError };
};

// Error types for better error categorization
export const ErrorTypes = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  AUTHENTICATION_ERROR: 'AUTHENTICATION_ERROR',
  AUTHORIZATION_ERROR: 'AUTHORIZATION_ERROR',
  NOT_FOUND_ERROR: 'NOT_FOUND_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
  CLIENT_ERROR: 'CLIENT_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR'
};

// Function to categorize errors
export const categorizeError = (error) => {
  if (!error.response) {
    return ErrorTypes.NETWORK_ERROR;
  }

  const status = error.response.status;

  if (status === 400) return ErrorTypes.VALIDATION_ERROR;
  if (status === 401) return ErrorTypes.AUTHENTICATION_ERROR;
  if (status === 403) return ErrorTypes.AUTHORIZATION_ERROR;
  if (status === 404) return ErrorTypes.NOT_FOUND_ERROR;
  if (status >= 500) return ErrorTypes.SERVER_ERROR;
  if (status >= 400) return ErrorTypes.CLIENT_ERROR;

  return ErrorTypes.UNKNOWN_ERROR;
};

// Function to get user-friendly error messages
export const getErrorMessage = (error) => {
  const errorType = categorizeError(error);

  const messages = {
    [ErrorTypes.NETWORK_ERROR]: 'Unable to connect to the server. Please check your internet connection.',
    [ErrorTypes.VALIDATION_ERROR]: 'Please check your input and try again.',
    [ErrorTypes.AUTHENTICATION_ERROR]: 'Please log in to continue.',
    [ErrorTypes.AUTHORIZATION_ERROR]: 'You do not have permission to perform this action.',
    [ErrorTypes.NOT_FOUND_ERROR]: 'The requested resource was not found.',
    [ErrorTypes.SERVER_ERROR]: 'Server error occurred. Please try again later.',
    [ErrorTypes.CLIENT_ERROR]: 'There was an error processing your request.',
    [ErrorTypes.UNKNOWN_ERROR]: 'An unexpected error occurred.'
  };

  return messages[errorType] || messages[ErrorTypes.UNKNOWN_ERROR];
};
