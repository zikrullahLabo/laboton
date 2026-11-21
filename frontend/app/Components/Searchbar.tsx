'use client';
import {useRef,useState} from 'react';
import StoreIcon from './StoreIcon';
export default function Searchbar(){
  const [query,setQuery]=useState('');const input=useRef<HTMLInputElement>(null);
  return <form className="search sf-header-search" action="/products" role="search"><button type="submit" aria-label="Search laboratory equipment"><StoreIcon name="search"/></button><input ref={input} type="search" name="q" aria-label="Search laboratory equipment" placeholder="Search laboratory equipment..." value={query} onChange={event=>setQuery(event.target.value)}/><button type="button" className="sf-search-clear" aria-label="Clear search" onClick={()=>{setQuery('');input.current?.focus();}}><StoreIcon name="close"/></button></form>;
}
