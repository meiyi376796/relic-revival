import { Link } from 'react-router-dom'
import Seal from '../components/Seal'
import { useMeta } from '../hooks/useMeta'

export default function NotFound() {
  useMeta('页面不存在')
  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-10 py-20 text-center">
      <div className="slab mx-auto flex max-w-md flex-col items-center gap-5 px-8 py-16">
        <Seal text="佚" size={72} tone="paper" />
        <p className="font-mono text-5xl font-black tracking-[0.3em] text-paper">404</p>
        <p className="font-kai text-sm leading-7 text-paper/65">
          这页像一件佚失的文物，暂时找不到对应的位置。回首页继续探索吧。
        </p>
        <Link to="/" className="btn btn-paper mt-2">
          返回首页
        </Link>
      </div>
    </div>
  )
}
