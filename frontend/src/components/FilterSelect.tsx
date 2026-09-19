type FilterSelectProps = {
  label: string
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
}

export default function FilterSelect({ label, value, onChange, options }: FilterSelectProps) {
  return (
    <label className="flex items-center gap-2 text-sm text-ink/75">
      <span className="font-mono text-xs tracking-widest text-stone">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="input select font-mono">
        <option value="">全部</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}
