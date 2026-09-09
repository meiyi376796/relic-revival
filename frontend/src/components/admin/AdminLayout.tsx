import { Link, Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { adminApi, clearAdminToken, getAdminRole, getAdminToken } from '../../lib/api'
import { useFetch } from '../../hooks/useApi'
import Seal from '../Seal'

const NAV: { to: string; label: string; end?: boolean; reviewer?: boolean }[] = [
  { to: '/admin', label: '总览', end: true },
  { to: '/admin/feedback', label: '反馈' },
  { to: '/admin/heritages', label: '非遗' },
  { to: '/admin/artifacts', label: '文物' },
  { to: '/admin/inheritors', label: '传承人' },
  { to: '/admin/regions', label: '地区' },
  // 账号管理仅审核角色可见
  { to: '/admin/users', label: '账号', reviewer: true },
]

/**
 * 后台布局：「墨库朱批」——左侧 88px 编目脊，读作一册线装书的脊。
 * 栏顶 Seal + 楷体竖排书脊题名；导航为衬线竖排签条，hover 浮出发丝方框，
 * 当前项填朱砂淡底、文字块底部缀朱砂句读点；反馈有待批时句读槽位改为「■ N」计数。
 * 栏底动作同签条样式、层级更低。栏缘为双边栏线（主线 + 内移 3px 副线）。窄屏时脊收为顶栏横排。
 * 未登录访问一律重定向到登录页。
 */
export default function AdminLayout() {
  const navigate = useNavigate()
  // 编目脊计数只需待批反馈的总数（page_size=1，不拉列表）
  const pending = useFetch(() => adminApi.feedback('pending', 1, 1), [])
  const pendingCount = pending.data?.total ?? 0
  const isReviewer = getAdminRole() === 'reviewer'

  if (!getAdminToken()) return <Navigate to="/admin/login" replace />

  const logout = () => {
    clearAdminToken()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="admin-root flex min-h-screen flex-col md:flex-row">
      <aside className="adm-rail flex shrink-0 items-center border-[var(--adm-line-strong)] max-md:w-full max-md:gap-3 max-md:overflow-x-auto max-md:border-b max-md:px-4 max-md:py-2.5 md:w-[88px] md:flex-col md:overflow-y-auto md:border-r md:py-5">
        <Link to="/admin" aria-label="总览" className="shrink-0">
          <Seal text="拓" size={40} tone="cinnabar" />
        </Link>
        <p className="adm-spine-title mt-2 shrink-0 font-kai text-xs text-[var(--adm-dim)] max-md:hidden">
          库房
        </p>
        <nav className="flex items-center gap-1 max-md:ml-2 md:mt-4 md:w-full md:flex-1 md:flex-col md:gap-0 md:border-t md:border-[var(--adm-line)] md:px-3 md:pt-2">
          {NAV.filter((item) => !item.reviewer || isReviewer).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `adm-slip adm-nav-item${isActive ? ' active' : ''}`}
            >
              {({ isActive }) => (
                <span className="flex flex-col items-center">
                  <span className="adm-vertical">{item.label}</span>
                  {/* 底部槽位固定 12px：反馈有待批时显示「■ N」，否则当前项缀句读点；常驻保证节奏不抖 */}
                  <span className="mt-1 flex h-3 items-center justify-center">
                    {item.to === '/admin/feedback' && pendingCount > 0 ? (
                      <span className="flex items-center gap-1">
                        <span aria-hidden className="h-1.5 w-1.5 bg-[var(--adm-cinnabar)]" />
                        <span className="font-mono text-[10px] leading-none text-[var(--adm-cinnabar)]">
                          {pendingCount}
                        </span>
                      </span>
                    ) : (
                      isActive && (
                        <span aria-hidden className="h-1.5 w-1.5 bg-[var(--adm-cinnabar)]" />
                      )
                    )}
                  </span>
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1 max-md:ml-auto md:w-full md:flex-col md:gap-0 md:border-t md:border-[var(--adm-line)] md:px-3 md:pt-2">
          <Link to="/" className="adm-slip adm-side-action">
            <span className="adm-vertical">公开站</span>
          </Link>
          <button
            onClick={logout}
            className="adm-slip adm-side-action cursor-pointer hover:text-[var(--adm-cinnabar)]"
          >
            <span className="adm-vertical">退出登录</span>
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-5 py-7 md:px-10 md:py-9">
        <Outlet />
      </main>
    </div>
  )
}
