import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

type SearchBarProps = { size?: 'sm' | 'lg'; initial?: string; autoFocus?: boolean; onNavigate?: (q: string) => void }

export default function SearchBar({ size = 'sm', initial = '', autoFocus, onNavigate }: SearchBarProps) {
  const [q, setQ] = useState(initial)
  const navigate = useNavigate()
  useEffect(() => setQ(initial), [initial])
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const value = q.trim()
    if (!value) return
    if (onNavigate) onNavigate(value)
    else navigate(`/search?q=${encodeURIComponent(value)}`)
  }
  const sizing = size === 'lg' ? 'input-lg flex-1 min-w-0' : 'w-28 sm:w-56'
  const btnSize = size === 'lg' ? 'btn-lg' : ''
  const layout = size === 'lg' ? 'flex w-full' : 'inline-flex'
  return (
    <form onSubmit={submit} className={`${layout} items-stretch`} role="search">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="检索非遗与文物"
        autoFocus={autoFocus}
        aria-label="检索非遗与文物"
        className={`${sizing} input font-mono`}
      />
      <button type="submit" aria-label="检索" className={`btn btn-primary ml-2 ${btnSize}`}>
        检索
      </button>
    </form>
  )
}
