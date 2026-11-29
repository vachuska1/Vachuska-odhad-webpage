import { Fragment } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { localePath, translate, type Locale } from '@/lib/i18n'
import { localizedArticle } from '@/lib/article-localization'
import { type Article, articlePath, articleCategory, relatedArticles } from '@/lib/articles'
import { absoluteUrl, pageMetadata } from '@/lib/site'
import { jsonLd } from '@/lib/structured-data'
import { ContactActions } from '@/components/page-elements'
import { EnquirySection } from '@/components/enquiry-section'
import { ArticleCards } from '@/components/article-cards'
const publicationLabels = { cs: 'Publikováno', en: 'Published', de: 'Veröffentlicht am' }

function inlineText(text: string) {
 return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g).map((part, index) => {
  if (part.startsWith('**') && part.endsWith('**')) {
   return <strong key={index}>{inlineText(part.slice(2, -2))}</strong>
  }
  const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
  if (!link) return part
  const [, label, url] = link
  return url.startsWith('/') ? <Link key={index} href={url}>{label}</Link> : <a key={index} href={url}>{label}</a>
 })
}
export function articleMetadata(article: Article, locale: Locale = 'cs') {
 const a = localizedArticle(article, locale)
 const metadata = pageMetadata(a.seoTitle, a.description, articlePath(a), locale)
 const cover = a.image ?? a.figures?.[1] ?? a.cardImage
 const image = cover && {
  url: absoluteUrl(cover.src),
  width: cover.width,
  height: cover.height,
  alt: cover.alt[locale],
 }
 return {
  ...metadata,
  title: { absolute: a.seoTitle },
  openGraph: {
   ...metadata.openGraph,
   title: a.seoTitle,
   type: 'article',
   publishedTime: a.publishedAt,
   modifiedTime: a.publishedAt,
   authors: ['Ing. Aleš Vachuška'],
   ...(image && { images: [image] }),
  },
  ...(image && { robots: { index: true, follow: true, 'max-image-preview': 'large' as const } }),
  twitter: { ...metadata.twitter, title: a.seoTitle, ...(image && { card: 'summary_large_image' as const, images: [image] }) },
 }
}
export function ArticlePage({ article, locale = 'cs' }: { article: Article; locale?: Locale }) {
 const a = localizedArticle(article, locale)
 const t = (text: string) => translate(locale, text)
 const href = (path: string) => localePath(path, locale)
 const category = articleCategory(a)
 const bodyImage = a.bodyImage
 // Initial publication date; update modification dates only with substantive changes.
 const schema = {'@context':'https://schema.org','@type':'Article',headline:a.title,description:a.description,datePublished:a.publishedAt,dateModified:a.publishedAt,image:absoluteUrl(a.image?.src ?? a.figures?.[1]?.src ?? a.cardImage?.src ?? '/profilfoto.png'),url:absoluteUrl(href(articlePath(a))),inLanguage:locale,mainEntityOfPage:absoluteUrl(href(articlePath(a))),author:{'@type':'Person',name:'Ing. Aleš Vachuška',url:absoluteUrl('/')},publisher:{'@type':'Person',name:'Ing. Aleš Vachuška',url:absoluteUrl('/')}}
 return <main id="main-content" className="shell"><Link className="back-link" href={href("/clanky")}>{t("← Všechny články")}</Link><article><header className="landing-hero"><h1>{a.title}</h1>
 {a.publishedAt && <div className="article-date">
  {publicationLabels[locale]}{' '}
  <time dateTime={a.publishedAt}>{new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(a.publishedAt))}</time>
 </div>}
 {a.image && <Image
  className="article-image article-image-hero"
  src={a.image.src}
  alt={a.image.alt[locale]}
  width={a.image.width}
  height={a.image.height}
  sizes="(max-width: 864px) 100vw, 800px"
  priority
 />}
 {a.intro.split('\n\n').map((paragraph, index) => <p key={index}>{inlineText(paragraph)}</p>)}<ContactActions /></header><div className="article-body">{a.blocks.map((block, index) => {
  if (block.type === 'list') return <ul key={index}>{block.items.map(item => <li key={item}>{inlineText(item)}</li>)}</ul>
  if (block.type === 'figure') {
   const image = a.figures?.[block.imageIndex]
   if (!image) return null
   const figure = <figure className="article-figure">
    <a href={image.src}>
     <Image className="article-image article-image-inline" src={image.src} width={image.width} height={image.height} alt={image.alt[locale]} sizes={block.disclosure ? "(max-width: 844px) 100vw, 780px" : "(max-width: 1244px) 100vw, 1180px"} />
    </a>
    <figcaption><strong>{block.caption}</strong><br />{inlineText(block.source)}</figcaption>
   </figure>
   if (block.disclosure) return <details key={index} className="article-figure-details">
    <summary>{block.disclosure}</summary>
    {figure}
   </details>
   return <div key={index} className="article-figure-wide">{figure}</div>
  }
  if (block.type === 'table') return <div key={index} className="overflow-x-auto">
   <table className="w-full text-left">
    <thead><tr>{block.headers.map(header => <th key={header} scope="col" className="p-2">{header}</th>)}</tr></thead>
    <tbody>{block.rows.map(([label, ...values]) => <tr key={label} className="border-t">
     <th scope="row" className="p-2 font-normal">{label}</th>
     {values.map((value, column) => <td key={column} className="whitespace-nowrap p-2">{value}</td>)}
    </tr>)}</tbody>
   </table>
  </div>
  if (block.type === 'heading') {
   const original = article.blocks[index]
   return <Fragment key={index}>
    {bodyImage && original.type === 'heading' && original.id === bodyImage.beforeBlock && <Image
     className="article-image article-image-inline"
     src={bodyImage.src}
     alt={bodyImage.alt[locale]}
     width={bodyImage.width}
     height={bodyImage.height}
     sizes="(max-width: 844px) 100vw, 780px"
    />}
    <h2>{block.text}</h2>
   </Fragment>
  }
  if (block.type === 'subheading') return <h3 key={index}>{block.text}</h3>
  return <p key={index}>{inlineText(block.text)}</p>
 })}<p><Link href={href(category.servicePath)}>{t(category.serviceLabel)} →</Link></p></div></article><EnquirySection service={category.enquiryType} /><section><h2 className="related-heading">{t("Související články")}</h2><ArticleCards items={relatedArticles(a).map(item => localizedArticle(item, locale))} headingLevel={3} locale={locale} /></section><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd({'@context':'https://schema.org','@graph':[schema,{'@type':'BreadcrumbList',itemListElement:[{name:t('Úvod'),url:'/'},{name:t('Články'),url:'/clanky'},{name:a.title,url:articlePath(a)}].map((item,index)=>({'@type':'ListItem',position:index+1,name:item.name,item:absoluteUrl(href(item.url))}))}]})}} /></main>
}
