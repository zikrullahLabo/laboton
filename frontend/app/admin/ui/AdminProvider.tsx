'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { products as catalog, categories as categoryNames } from '../../Components/catalog';
export type AdminProduct = { id:string; name:string; sku:string; category:string; price:number; stock:number; status:'Active'|'Draft'; image:string; description:string; specs:string[] };
export type Activity = { id:string; title:string; detail:string; date:string; type:'product'|'category'|'settings' };
export const photoOptions = [
  {src:'/images/lab/microscope.jpg',label:'Microscope',credit:'Pawel Czerwinski',url:'https://unsplash.com/photos/JdtUKqGdqw8'},
  {src:'/images/lab/pipette.jpg',label:'Pipette & sample tubes',credit:'Louis Reed',url:'https://unsplash.com/photos/pwcKF7L4-no'},
  {src:'/images/lab/glassware.jpg',label:'Laboratory glassware',credit:'Nathan Rimoux',url:'https://unsplash.com/photos/H_w_0xZwZ0w'},
  {src:'/images/lab/laboratory.jpg',label:'Laboratory equipment',credit:'Chidera Faustina Okeke',url:'https://unsplash.com/photos/v41sgDGz4ik'},
];
const stocks=[24,12,68,8,6,120,4,35];
export const seedProducts:AdminProduct[]=catalog.map((p,i)=>({id:p.id,name:p.name,sku:`LAB-${String(i+1).padStart(4,'0')}`,category:p.category,price:p.price,stock:stocks[i],status:'Active',image:photoOptions[p.kind==='microscope'?0:p.kind==='pipette'||p.kind==='tubes'?1:p.kind==='flask'?2:3].src,description:p.description,specs:p.specs}));
type State={products:AdminProduct[];categories:string[];activity:Activity[];settings:{name:string;email:string;lowStock:number}};
const initial:State={products:seedProducts,categories:[...categoryNames],activity:[],settings:{name:'Laboton Equipment',email:'',lowStock:10}};
type AdminContext=State & {ready:boolean;error:string;notice:string;saveProduct:(p:AdminProduct)=>boolean;deleteProduct:(id:string)=>void;addCategory:(name:string)=>void;deleteCategory:(name:string)=>void;saveSettings:(s:State['settings'])=>void;notify:(message:string)=>void};
const Context=createContext<AdminContext|null>(null);
export function useAdmin(){const v=useContext(Context);if(!v)throw Error('Missing admin provider');return v;}
export function AdminProvider({children}:{children:React.ReactNode}){
 const [state,setState]=useState<State>(initial),[ready,setReady]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{const timer=setTimeout(()=>{try{const raw=localStorage.getItem('labo-admin-v1');if(raw){const data=JSON.parse(raw);if(!Array.isArray(data.products)||!Array.isArray(data.categories)||!Array.isArray(data.activity)||!data.settings||!data.products.every((p:AdminProduct)=>typeof p.id==='string'&&typeof p.name==='string'&&typeof p.sku==='string'&&typeof p.category==='string'&&typeof p.description==='string'&&typeof p.image==='string'&&Number.isFinite(p.price)&&Number.isInteger(p.stock)&&p.stock>=0&&Array.isArray(p.specs)&&(p.status==='Active'||p.status==='Draft')))throw Error('Invalid saved data');setState(data);}}catch{setError('Saved admin data could not be loaded. Showing the sample catalog.');}setReady(true);},0);return()=>clearTimeout(timer);},[]);
 useEffect(()=>{if(!ready)return;try{localStorage.setItem('labo-admin-v1',JSON.stringify(state));}catch{queueMicrotask(()=>setError('Browser storage is full or unavailable. Changes will last only for this session.'));}},[state,ready]);
 useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),3500);return()=>clearTimeout(timer);},[notice]);
 const notify=useCallback((message:string)=>setNotice(message),[]);
 const event=(title:string,detail:string,type:Activity['type']):Activity=>({id:crypto.randomUUID(),title,detail,type,date:new Date().toISOString()});
 function saveProduct(product:AdminProduct){if(state.products.some(p=>p.id!==product.id&&p.sku.toLowerCase()===product.sku.toLowerCase())){setNotice('This SKU already exists. Choose a unique SKU.');return false;}const exists=state.products.some(p=>p.id===product.id);const log=event(exists?'Product updated':'Product added',product.name,'product');setState(s=>({...s,products:exists?s.products.map(p=>p.id===product.id?product:p):[product,...s.products],activity:[log,...s.activity].slice(0,100)}));notify(exists?'Product updated successfully':'New product added to your catalog');return true;}
 function deleteProduct(id:string){const p=state.products.find(p=>p.id===id);if(!p)return;const log=event('Product removed',p.name,'product');setState(s=>({...s,products:s.products.filter(p=>p.id!==id),activity:[log,...s.activity].slice(0,100)}));notify('Product removed');}
 function addCategory(name:string){name=name.trim();if(!name)return;if(state.categories.some(c=>c.toLowerCase()===name.toLowerCase())){notify('That category already exists');return;}const log=event('Category created',name,'category');setState(s=>({...s,categories:[...s.categories,name],activity:[log,...s.activity].slice(0,100)}));notify('Category created');}
 function deleteCategory(name:string){if(state.products.some(p=>p.category===name)){notify('Move or remove products in this category first');return;}const log=event('Category removed',name,'category');setState(s=>({...s,categories:s.categories.filter(c=>c!==name),activity:[log,...s.activity].slice(0,100)}));notify('Category removed');}
 function saveSettings(settings:State['settings']){const log=event('Workspace updated',settings.name,'settings');setState(s=>({...s,settings,activity:[log,...s.activity].slice(0,100)}));notify('Workspace settings saved');}
 return <Context.Provider value={{...state,ready,error,notice,saveProduct,deleteProduct,addCategory,deleteCategory,saveSettings,notify}}>{children}</Context.Provider>;
}
