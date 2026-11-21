'use client';
import Image from 'next/image';
import { useState } from 'react';
import Equipment from './Equipment';
export default function ProductMedia({kind,name,className='',imageUrl,catalog=false,onImageError}:{kind:string;name:string;className?:string;imageUrl?:string;catalog?:boolean;onImageError?:()=>void}) {
  const [failedUrl,setFailedUrl]=useState('');
  return <div className={`sf-product-media sf-media-${kind} ${className}`}>
    {catalog ? imageUrl && failedUrl!==imageUrl ? <Image src={imageUrl} alt={name} width={600} height={700} unoptimized className="sf-equipment-photo" onError={()=>{setFailedUrl(imageUrl);onImageError?.();}}/> : <span className="sf-product-image-placeholder">Image unavailable</span> : kind==='microscope'?<Image src="/images/lab/microscope.jpg" alt={name} width={600} height={700} className="sf-equipment-photo"/>:<Equipment kind={kind} />}
    {!catalog&&<span className="sf-media-watermark">LABO / PRECISION SERIES</span>}
  </div>;
}
