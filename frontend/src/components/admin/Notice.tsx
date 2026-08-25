import { useEffect } from 'react'

/**
 * 操作成功提示：墨面板底 + 左侧朱砂竖线 + mono 前缀，3 秒自动消失。
 * 配合 useNotice（hooks/useNotice）使用，连续触发同文案也会重新计时。
 */
export default function Notice({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3000)
    return () => clearTimeout(t)
  }, [message, onDone])

  return (
    <p
      role="status"
      className="adm-panel mt-4 animate-fade-in border border-[var(--adm-line)] border-l-2 border-l-[var(--adm-cinnabar)] px-4 py-2 text-sm text-[var(--adm-text)]"
    >
      <span className="mr-2 font-mono text-[11px] tracking-widest text-[var(--adm-cinnabar)]">OK /</span>
      {message}
    </p>
  )
}
