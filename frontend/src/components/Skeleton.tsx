export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse border border-stone/25 bg-surface ${className}`} aria-hidden />
}
