import { useEffect } from 'react'

const SITE_NAME = '文物新生'
const DEFAULT_TITLE = '文物新生 · 历史文化与非遗技术的共生传播'
const DEFAULT_DESCRIPTION =
  '文物新生：以「文物 + 非遗」共生关系为核心的科普传播站，沿地图寻找仍在生长的技艺。'

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = content
}

function apply(title: string, description: string) {
  document.title = title
  setMeta('name', 'description', description)
  setMeta('property', 'og:title', title)
  setMeta('property', 'og:description', description)
  setMeta('property', 'og:type', 'website')
  setMeta('property', 'og:url', window.location.href)
}

/** 页面级 <title> 与 description / OG 标签：挂载时设置，卸载时恢复站点默认。 */
export function useMeta(title?: string | null, description?: string | null) {
  const full = title ? `${title} · ${SITE_NAME}` : DEFAULT_TITLE
  const desc = description?.trim() || DEFAULT_DESCRIPTION
  useEffect(() => {
    apply(full, desc)
    return () => apply(DEFAULT_TITLE, DEFAULT_DESCRIPTION)
  }, [full, desc])
}

export function summarize(text: string, max = 80) {
  const clean = text.replace(/\s+/g, ' ').trim()
  return clean.length > max ? `${clean.slice(0, max)}…` : clean
}
