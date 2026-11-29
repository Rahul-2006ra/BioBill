import { useState, useCallback } from 'react'

/**
 * useApi — wraps an async API call with loading / error / data states.
 *
 * @template T
 * @param {(...args: any[]) => Promise<T>} apiFn  The API function to call.
 * @returns {{
 *   data: T | null,
 *   loading: boolean,
 *   error: string | null,
 *   execute: (...args: any[]) => Promise<T | undefined>,
 *   reset: () => void,
 * }}
 *
 * @example
 * const { data, loading, error, execute } = useApi(billsApi.getAll)
 * useEffect(() => { execute({ month: 11 }) }, [])
 */
export default function useApi(apiFn) {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(null)

  const execute = useCallback(
    async (...args) => {
      setLoading(true)
      setError(null)
      try {
        const result = await apiFn(...args)
        setData(result)
        return result
      } catch (err) {
        setError(err?.message ?? 'An unexpected error occurred')
        return undefined
      } finally {
        setLoading(false)
      }
    },
    [apiFn],
  )

  const reset = useCallback(() => {
    setData(null)
    setError(null)
    setLoading(false)
  }, [])

  return { data, loading, error, execute, reset }
}
