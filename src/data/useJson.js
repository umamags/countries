import { useEffect, useState } from 'react'

// Fetches a JSON file from the public folder (relative to the app base URL).
// Pass null to skip the request.
export function useJson(path) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null })

  useEffect(() => {
    if (!path) return
    let cancelled = false
    setState({ status: 'loading', data: null, error: null })
    fetch(`${import.meta.env.BASE_URL}${path}`)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load ${path} (${res.status})`)
        return res.json()
      })
      .then((data) => {
        if (!cancelled) setState({ status: 'ready', data, error: null })
      })
      .catch((err) => {
        if (!cancelled) setState({ status: 'error', data: null, error: err.message })
      })
    return () => {
      cancelled = true
    }
  }, [path])

  return state
}
