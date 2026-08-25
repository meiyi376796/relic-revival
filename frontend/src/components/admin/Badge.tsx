/**
 * 状态徽章（库房暗色版）：发布 / 已采纳 = 灯纸实心（墨底反白），
 * 待处理 = 朱砂淡底，已回复 = 灯纸描边，演示 / 已忽略 = 拓灰淡描边。
 */
const STYLES: Record<string, { label: string; className: string }> = {
  // 资源条目状态
  demo: { label: '演示', className: 'border-[var(--adm-line)] text-[var(--adm-dim)]' },
  published: {
    label: '发布',
    className: 'border-[var(--adm-text)] bg-[var(--adm-text)] text-[var(--adm-bg)]',
  },
  // 反馈流转状态
  pending: {
    label: '待处理',
    className:
      'border-[var(--adm-cinnabar)] bg-[var(--adm-cinnabar-soft)] text-[var(--adm-cinnabar)]',
  },
  adopted: {
    label: '已采纳',
    className: 'border-[var(--adm-text)] bg-[var(--adm-text)] text-[var(--adm-bg)]',
  },
  replied: { label: '已回复', className: 'border-[var(--adm-text)] text-[var(--adm-text)]' },
  ignored: { label: '已忽略', className: 'border-[var(--adm-line)] text-[var(--adm-dim)]' },
}

export default function StatusBadge({ status }: { status: string }) {
  const s = STYLES[status] ?? {
    label: status,
    className: 'border-[var(--adm-line-strong)] text-[var(--adm-dim)]',
  }
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap border px-1.5 py-0.5 font-mono text-[11px] leading-none tracking-widest ${s.className}`}
    >
      {s.label}
    </span>
  )
}
