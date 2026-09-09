/** 详情页侧栏的「资料来源」说明块。 */
export default function SourceNote() {
  return (
    <div className="border-t border-ink/20 pt-4 text-xs leading-6 text-stone">
      <div className="font-mono tracking-[0.3em] text-ink/70">资料来源</div>
      <p className="mt-2 font-kai">当前为开发演示数据，正式内容由内容团队录入并核验；来源与授权信息将随正式内容补充。</p>
    </div>
  )
}
