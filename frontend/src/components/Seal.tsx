import type { CSSProperties } from 'react'

type SealProps = { text: string; size?: number; tone?: 'cinnabar' | 'ink' | 'paper'; className?: string }

const TONES = {
  cinnabar: { fill: '#9E3B2C', char: '#F7F4EA', inner: 'rgba(247,244,234,0.55)' },
  ink: { fill: '#24221B', char: '#F7F4EA', inner: 'rgba(247,244,234,0.45)' },
  paper: { fill: '#F7F4EA', char: '#24221B', inner: 'rgba(36,34,27,0.6)' },
} as const

/**
 * 钤印：全站唯一的朱砂来源之一。双层边框仿印章边款。
 * 用法约定为一至两字（全站均如此），两字横排居中。
 */
export default function Seal({ text, size = 36, tone = 'cinnabar', className }: SealProps) {
  const t = TONES[tone]
  const style: CSSProperties = { width: size, height: size }
  const chars = [...text]
  const fontSize = chars.length >= 2 ? size * 0.36 : size * 0.55
  const inset = Math.max(2.5, size * 0.09)
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className={className} style={style} role="img" aria-label={text}>
      <rect x="0" y="0" width={size} height={size} fill={t.fill} />
      <rect x={inset} y={inset} width={size - inset * 2} height={size - inset * 2} fill="none" stroke={t.inner} strokeWidth="1" />
      <text
        x={size / 2}
        y={size / 2}
        textAnchor="middle"
        fill={t.char}
        fontFamily="var(--font-serif)"
        fontSize={fontSize}
        fontWeight="900"
        dominantBaseline="central"
        lengthAdjust="spacingAndGlyphs"
        textLength={chars.length >= 2 ? size * 0.62 : undefined}
      >
        {text}
      </text>
    </svg>
  )
}
