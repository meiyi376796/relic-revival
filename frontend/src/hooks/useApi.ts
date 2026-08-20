import { useCallback, useEffect, useRef, useState } from 'react'

type State<T> = {
  data: T | null
  loading: boolean
  error: string | null
}

/**
 * 极简数据获取钩子：请求支持 AbortController 取消，deps 变化时重新拉取。
 * refetch() 可手动刷新。无第三方请求库依赖。
 */
export function useFetch<T>(fetcher: (signal: AbortSignal) => Promise<T>, deps: unknown[] = []) {
  const [state, setState] = useState<State<T>>({ data: null, loading: true, error: null })
  const [tick, setTick] = useState(0)
  const controller = useRef<AbortController | null>(null)

  useEffect(() => {
    controller.current?.abort()
    const ac = new AbortController()
    controller.current = ac
    setState((s) => ({ ...s, loading: true, error: null }))

    fetcher(ac.signal)
      .then((data) => {
        if (!ac.signal.aborted) setState({ data, loading: false, error: null })
      })
      .catch((err: unknown) => {
        if (ac.signal.aborted) return
        const message =
          err instanceof Error && err.name !== 'AbortError' ? err.message : '加载失败，请稍后重试'
        setState({ data: null, loading: false, error: message })
      })

    return () => ac.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  const refetch = useCallback(() => setTick((t) => t + 1), [])

  return { ...state, refetch }
}