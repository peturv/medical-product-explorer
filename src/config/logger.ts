/**
 * Centralized logging utility
 * Only logs when NODE_ENV is not 'production' or LOG_LEVEL is set
 */

const shouldLog = (): boolean => {
  const nodeEnv = process.env.NODE_ENV;
  const logLevel = process.env.LOG_LEVEL;
  
  // Log in development by default, or if LOG_LEVEL is explicitly set
  return nodeEnv !== 'production' || logLevel !== undefined;
};

export const logger = {
  log: (...args: any[]): void => {
    if (shouldLog()) {
      console.log(...args);
    }
  },
  
  error: (...args: any[]): void => {
    // Always log errors, even in production
    console.error(...args);
  },
  
  warn: (...args: any[]): void => {
    if (shouldLog()) {
      console.warn(...args);
    }
  },
};
