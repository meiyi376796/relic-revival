import { useState } from 'react'
import Notice from '../components/admin/Notice'

/** 提示条的状态托管：show(文案) 弹出，node 渲染在列表上方。 */
export function useNotice() {
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(null)
  const show = (text: string) => setNotice({ id: Date.now(), text })
  const node = notice && (
    <Notice key={notice.id} message={notice.text} onDone={() => setNotice(null)} />
  )
  return { node, show }
}
