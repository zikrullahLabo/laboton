import { ManagedContent, ManagedSections, pageMetadata } from '../../Components/ManagedContent';
import { getSitePage } from '../../lib/site';
import Image from 'next/image';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {articles} from '../../Components/resources';
import StoreIcon from '../../Components/StoreIcon';
export function generateStaticParams(){return articles.map(a=>({slug:a.slug}));}
export default async function Article({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const article=articles.find(a=>a.slug===slug);if(!article){const page=await getSitePage('/resources/'+slug);if(!page)notFound();return <ManagedSections page={{...page,replace:true}}/>;}return <ManagedContent path={'/resources/'+slug}><article className="sf-article-page container"><Link href="/resources" className="text-link">← Back to the notebook</Link><div className="sf-article-page-heading"><span className="eyebrow">{article.category} / {article.time} MIN READ</span><h1>{article.title}</h1><p>{article.summary}</p></div><Image src={article.image} alt={article.alt} width={1200} height={650} className="sf-article-cover"/><div className="sf-article-body">{article.sections.map((s,i)=><section key={s.title}><span className="eyebrow">0{i+1} / A CONSIDERED APPROACH</span><h2>{s.title}</h2><p>{s.text}</p></section>)}<div className="sf-article-cta"><h2>Make room for your next idea.</h2><p>Explore the collection, or bring your requirements together in an equipment enquiry.</p><Link href="/quote" className="button">Prepare your enquiry<StoreIcon name="arrow"/></Link></div><p className="muted">General purchasing considerations. For equipment operation and suitability, refer to the specific manufacturer’s documentation.</p></div></article></ManagedContent>}

export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const article=articles.find(item=>item.slug===slug);return pageMetadata('/resources/'+slug,article?{title:article.title,description:article.summary}:{});}
