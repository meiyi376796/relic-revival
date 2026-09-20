import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkBreaks from 'remark-breaks'

/** Markdown 正文渲染：文物 / 非遗的长文本字段。不渲染原始 HTML（防 XSS），样式对齐「拓片册页」基座；remark-breaks 让单个换行生效。 */
export default function Markdown({ text, className = '' }: { text: string; className?: string }) {
  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        components={{
          p: ({ children }) => <p className="my-3 first:mt-0 last:mb-0">{children}</p>,
          h2: ({ children }) => <h2 className="mt-6 mb-3 font-serif text-lg font-black first:mt-0">{children}</h2>,
          h3: ({ children }) => <h3 className="mt-5 mb-2 font-serif text-base font-bold first:mt-0">{children}</h3>,
          h4: ({ children }) => <h4 className="mt-4 mb-2 font-serif text-[15px] font-bold first:mt-0">{children}</h4>,
          ul: ({ children }) => <ul className="my-3 list-disc pl-5 marker:text-stone">{children}</ul>,
          ol: ({ children }) => <ol className="my-3 list-decimal pl-5 marker:text-stone">{children}</ol>,
          li: ({ children }) => <li className="my-1">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="my-3 border-l-2 border-cinnabar bg-surface px-6 py-4 font-kai">{children}</blockquote>
          ),
          a: ({ children, href }) => (
            <a href={href} target="_blank" rel="noreferrer" className="link-under text-cinnabar hover:text-ink">
              {children}
            </a>
          ),
          strong: ({ children }) => <strong className="font-bold text-ink">{children}</strong>,
          hr: () => <hr className="my-6 border-ink/20" />,
          code: ({ children }) => (
            <code className="border border-ink/10 bg-surface px-1 font-mono text-[0.875em]">{children}</code>
          ),
          pre: ({ children }) => (
            <pre className="my-3 overflow-x-auto border border-ink/20 bg-surface p-4">{children}</pre>
          ),
          table: ({ children }) => <table className="my-4 w-full text-sm">{children}</table>,
          th: ({ children }) => <th className="border-b border-ink py-2 pr-4 text-left font-serif">{children}</th>,
          td: ({ children }) => <td className="border-b border-ink/10 py-2 pr-4 align-top">{children}</td>,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  )
}
