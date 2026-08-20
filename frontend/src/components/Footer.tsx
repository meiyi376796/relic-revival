import { Link } from 'react-router-dom'
import Seal from './Seal'

const FOOTER_LINKS = [
  { to: '/heritage', label: '非遗名录' },
  { to: '/artifacts', label: '文物典藏' },
  { to: '/search', label: '检索' },
  { to: '/feedback', label: '反馈纠错' },
  { to: '/about', label: '关于项目' },
]

/** 跋：页尾以反白墨块收束全册，与首页拓片 hero 首尾相顾。 */
export default function Footer() {
  return (
    <footer className="slab mt-24">
      <div className="mx-auto grid max-w-screen-2xl gap-10 px-4 py-12 sm:grid-cols-3 sm:px-6 lg:px-10">
        <div>
          <div className="flex items-center gap-3">
            <Seal text="拓" size={34} tone="paper" />
            <span className="font-serif text-xl font-black tracking-tight text-paper">文物新生</span>
          </div>
          <p className="mt-4 font-kai text-sm leading-7 text-paper/65">
            以「文物 + 非遗」共生关系为核心的科普站：一处内容，同时看见技艺与其所承载之物的关联。
          </p>
        </div>

        <div>
          <h3 className="font-mono text-[11px] tracking-[0.35em] text-paper/55">站内 · 目录</h3>
          <ul className="mt-4 space-y-2.5">
            {FOOTER_LINKS.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="text-sm text-paper/85 transition-colors hover:text-paper">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-mono text-[11px] tracking-[0.35em] text-paper/55">内容与合规</h3>
          <ul className="mt-4 space-y-2.5 text-xs leading-6 text-paper/70">
            <li>各条目均标注资料来源与许可信息。</li>
            <li>当前为开发演示数据，正式内容待团队录入并核验。</li>
            <li>地图为开发演示底图，上线前将替换为带审图号的标准底图（参考 GS(2019)3443）。</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-paper/15 px-4 py-4 text-center font-mono text-[11px] tracking-widest text-paper/45">
        © {new Date().getFullYear()} 文物新生项目组 · 历史文化与非遗技术的共生传播
      </div>
    </footer>
  )
}
