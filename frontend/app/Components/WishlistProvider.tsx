'use client';
import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
type State={ids:string[];toggle:(id:string)=>void};
const Context=createContext<State|null>(null);
export function WishlistProvider({children}:{children:ReactNode}){
  const [ids,setIds]=useState<string[]>([]),[ready,setReady]=useState(false);
  useEffect(()=>{const timer=setTimeout(()=>{try{const saved=JSON.parse(localStorage.getItem('labo-wishlist-v1')||'[]');if(Array.isArray(saved))setIds([...new Set(saved.filter((id:unknown):id is string=>typeof id==='string'))].slice(0,1000));}catch{}setReady(true);},0);return()=>clearTimeout(timer);},[]);
  useEffect(()=>{if(ready)try{localStorage.setItem('labo-wishlist-v1',JSON.stringify(ids));}catch{}},[ids,ready]);
  function toggle(id:string){setIds(values=>values.includes(id)?values.filter(value=>value!==id):[...values,id].slice(0,1000));}
  return <Context.Provider value={{ids,toggle}}>{children}</Context.Provider>;
}
export function useWishlist(){const state=useContext(Context);if(!state)throw new Error('Wishlist provider is missing');return state;}
