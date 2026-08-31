import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import SectionHeading from '../components/SectionHeading'
import { useMeta } from '../hooks/useMeta'

const META = {
  title: '关于本项目',
  subtitle: '「文物 + 非遗」共生关系的科普传播站。',
}

export default function AboutPage() {
  useMeta(META.title, META.subtitle)
  return (
    <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-10 py-12">
      <PageHeader slip="关于" title={META.title} subtitle={META.subtitle} />

      <section className="mt-12 max-w-3xl">
        <SectionHeading eyebrow="缘起" title="我们在做什么" />
        <p className="mt-5 text-[15px] leading-8 text-ink/75">
          本项目以「文物 + 非遗」的共生关系为核心，建设一个集学术科普与互动体验于一体的传播网站。
          网站不把文物和非遗割裂展示，而是通过「文物——非遗技艺的历史根源」「非遗——文物工艺的
          活态传承」这条线索，让用户在一处内容中同时看见两者的关联。
        </p>
      </section>

      <section className="mt-14 max-w-3xl">
        <SectionHeading eyebrow="说明" title="内容与版权" />
        <ul className="mt-5 space-y-2.5 text-sm leading-7 text-ink/70">
          <li className="flex gap-2"><span className="text-cinnabar" aria-hidden>·</span>各条目均标注资料来源与许可信息，优先使用自有拍摄、博物馆授权或公共领域素材。</li>
          <li className="flex gap-2"><span className="text-cinnabar" aria-hidden>·</span>当前站内为开发演示数据，正式内容由内容团队整理、校对后分批上线。</li>
          <li className="flex gap-2"><span className="text-cinnabar" aria-hidden>·</span>若发现错误，欢迎通过「反馈」入口提交纠错。</li>
        </ul>
      </section>

      <div className="mt-14 flex flex-wrap gap-3">
        <Link to="/heritage" className="btn btn-primary">
          浏览非遗名录
        </Link>
        <Link to="/feedback" className="btn btn-outline">
          提交反馈
        </Link>
      </div>
    </div>
  )
}
