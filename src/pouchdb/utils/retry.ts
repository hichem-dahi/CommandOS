/**
 * Retry utility for database operations
 * Handles transient errors like "database connection is closing"
 */

export interface RetryOptions {
  maxRetries?: number
  delay?: number
  backoff?: number
  onRetry?: (error: Error, attempt: number) => void
}

/**
 * Retry a function with exponential backoff
 * Useful for handling transient database errors
 */
export async function retry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxRetries = 3,
    delay = 100,
    backoff = 2,
    onRetry
  } = options

  let lastError: Error | null = null

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error: any) {
      lastError = error

      // Check if this is a retryable error
      const isRetryable = 
        error?.name === 'InvalidStateError' ||
        error?.message?.includes('database connection is closing') ||
        error?.message?.includes('transaction') ||
        error?.status === 500 ||
        error?.status === 503

      // Don't retry on last attempt or if error is not retryable
      if (attempt === maxRetries || !isRetryable) {
        throw error
      }

      // Calculate delay with exponential backoff
      const waitTime = delay * Math.pow(backoff, attempt)
      
      if (onRetry) {
        onRetry(error, attempt + 1)
      } else {
        console.warn(`Database operation failed, retrying in ${waitTime}ms (attempt ${attempt + 1}/${maxRetries})...`, error.message)
      }

      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, waitTime))
    }
  }

  throw lastError || new Error('Retry failed')
}

