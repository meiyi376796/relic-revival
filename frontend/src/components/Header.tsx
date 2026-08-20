import { NavLink, Link } from 'react-router-dom'
import Seal from './Seal'
import SearchBar from './SearchBar'

const NAV = [
  { to: '/', label: '首页' },
  { to: '/heritage', label: '非遗名录' },
  { to: '/artifacts', label: '文物典藏' },
  { to: '/feedback', label: '反馈' },
  { to: '/about', label: '关于' },
]

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-ink/20 bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6 lg:px-10">
        <Link to="/" className="flex shrink-0 items-center gap-3">
          <Seal text="拓" size={40} tone="cinnabar" />
          <span className="leading-none">
            <span className="block font-serif text-2xl font-black tracking-tight">文物新生</span>
            <span className="mt-1.5 block font-kai text-[11px] tracking-[0.25em] text-stone">物技共生 · 纸上相传</span>
          </span>
        </Link>

        <nav className="order-3 -mx-1 flex w-full items-center gap-1 overflow-x-auto py-1 sm:order-2 sm:w-auto sm:flex-1 sm:justify-center sm:overflow-visible">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1.5 font-mono text-xs tracking-widest transition-colors sm:px-3 ${
                  isActive ? 'font-bold text-ink' : 'text-stone hover:text-ink'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    aria-hidden
                    className={`inline-block h-1.5 w-1.5 transition-colors ${isActive ? 'bg-cinnabar' : 'bg-transparent'}`}
                  />
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="order-2 ml-auto sm:order-3">
          <SearchBar size="sm" />
        </div>
      </div>
    </header>
  )
}
