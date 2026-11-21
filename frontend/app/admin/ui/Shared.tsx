'use client';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
export function Photo({src,alt,className=''}:{src:string;alt:string;className?:string}) {
  const [failed,setFailed]=useState(false);
  return <Image className={`ad-photo ${className}`} src={failed?'/images/lab/microscope.jpg':src} alt={alt} width={600} height={450} unoptimized onError={()=>setFailed(true)}/>;
}
export function Heading({eyebrow,title,description,children}:{eyebrow:string;title:string;description:string;children?:React.ReactNode}){
  return <div className="ad-page-heading"><div><span className="ad-eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div><div className="ad-heading-actions">{children}</div></div>;
}
export function Status({status}:{status:string}){return <span className={`ad-status ${status==='Active'?'green':status==='Low stock'?'amber':status==='Out of stock'?'red':'neutral'}`}><i/>{status}</span>;}
export function EmptyState({title,description,children}:{title:string;description:string;children?:React.ReactNode}){return <div className="ad-empty"><span><Icon name="box"/></span><h3>{title}</h3><p>{description}</p>{children}</div>;}
export function Modal({title,description,children,onClose,wide=false}:{title:string;description:string;children:React.ReactNode;onClose:()=>void;wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const dialog=ref.current;const previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';dialog?.showModal();return()=>{dialog?.close();document.body.style.overflow=previousOverflow;};},[]);
 return <dialog ref={ref} className={`ad-modal ${wide?'wide':''}`} onCancel={onClose} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose();}}} aria-labelledby="ad-modal-title"><div className="ad-modal-heading"><div><span className="ad-eyebrow">YOUR LABO CATALOG</span><h2 id="ad-modal-title">{title}</h2><p>{description}</p></div><button className="ad-icon-button" onClick={onClose} aria-label="Close dialog"><Icon name="close"/></button></div>{children}</dialog>;
}
export function downloadCsv(name:string,rows:(string|number)[][]){const csv='\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v).replace(/^[=+@\-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
