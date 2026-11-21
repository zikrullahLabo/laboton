import { ManagedContent, pageMetadata } from '../Components/ManagedContent';
import Image from 'next/image';
import Link from 'next/link';
import {articles} from '../Components/resources';
import {PageBreadcrumb} from '../Components/Store';
import StoreIcon from '../Components/StoreIcon';
export async function generateMetadata() { return pageMetadata('/resources', { title: 'Equipment guides' }); }
export default function Resources(){return <ManagedContent path="/resources"><PageBreadcrumb label="The LABO notebook" /><section className="container section sf-article-grid">{articles.map(a=><Link href={`/resources/${a.slug}`} className="sf-article-card" key={a.slug}><div className="sf-article-image"><Image src={a.image} alt={a.alt} width={700} height={450}/><span><StoreIcon name="external"/></span></div><div className="sf-article-copy"><span className="eyebrow">{a.category} · {a.time} MIN READ</span><h2>{a.title}</h2><p>{a.summary}</p><span className="text-link">Read the guide<StoreIcon name="arrow"/></span></div></Link>)}</section></ManagedContent>}
