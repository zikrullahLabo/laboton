'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { CatalogStatus, useCatalog } from './CatalogProvider';
import ProductMedia from './ProductMedia';
import { PageBreadcrumb } from './Store';
import StoreIcon from './StoreIcon';
import { categoryImageOverrides, type Product } from './catalog';

export default function CatalogCategories() {
  const { products, categoryRecords, categoryImages } = useCatalog();
  const [selected, setSelected] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const productsByCategory = new Map<string, Product[]>();
  for (const product of products) {
    const items = productsByCategory.get(product.category);
    if (items) items.push(product);
    else productsByCategory.set(product.category, [product]);
  }

  const categoriesByName = new Map(categoryRecords.map(category => [category.name, category]));
  const categoriesById = new Map(categoryRecords.map(category => [category.id, category]));
  const groups = new Map<string, string[]>();
  const names = new Set([...categoriesByName.keys(), ...productsByCategory.keys()]);
  for (const name of [...names].sort()) {
    let category = categoriesByName.get(name);
    const visited = new Set<string>();
    while (category && !visited.has(category.id)) {
      visited.add(category.id);
      const parent = categoriesById.get(category.parentId);
      if (!parent || visited.has(parent.id)) break;
      category = parent;
    }
    const groupName = category?.name ?? name;
    const group = groups.get(groupName);
    if (group) group.push(name);
    else groups.set(groupName, [name]);
  }

  function categoryImage(name: string) {
    return (Object.hasOwn(categoryImages, name) ? categoryImages[name] : undefined) ?? categoryImageOverrides.get(name);
  }

  return <>
    <PageBreadcrumb label="Catalog" />
    <CatalogStatus />
    {groups.size > 0 && (
      <section className="container section sf-catalog-groups" aria-label="Equipment categories">
        {[...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([group, names]) => {
          const preview = names.flatMap(name => productsByCategory.get(name) ?? []).find(product => product.imageUrl);
          const image = categoryImage(group) ?? names.map(categoryImage).find(Boolean) ?? preview?.imageUrl;
          return (
            <article className="sf-catalog-group" key={group}>
              <h2>{categoriesByName.has(group) ? <Link href={'/categories/' + categoriesByName.get(group)!.id}>{group}</Link> : group}</h2>
              <div className="sf-catalog-group-image">
                <ProductMedia kind={preview?.kind ?? 'equipment'} name={group} imageUrl={image} catalog />
              </div>
              <ul>
                {names.map(name => (
                  <li key={name}>
                    {productsByCategory.has(name) ? <button type="button" aria-haspopup="dialog" onClick={() => {
                      setSelected(name);
                      dialog.current?.showModal();
                    }}>
                      <span>{name}</span><StoreIcon name="chevron" />
                    </button> : <Link href={'/categories/' + categoriesByName.get(name)!.id}>{name}</Link>}
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </section>
    )}
    <dialog
      ref={dialog}
      className="sf-catalog-dialog"
      aria-labelledby="sf-catalog-dialog-title"
      onClose={() => setSelected('')}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
    >
      <div className="sf-catalog-dialog-body">
        <header>
          <h2 id="sf-catalog-dialog-title">{selected || 'Catalog products'}</h2>
          <button type="button" aria-label="Close product list" onClick={() => dialog.current?.close()}>
            <StoreIcon name="close" />
          </button>
        </header>
        <ul>
          {productsByCategory.get(selected)?.map(product => (
            <li key={product.id}>
              <Link href={`/catalog/${encodeURIComponent(product.id)}`} onClick={() => dialog.current?.close()}>
                <span>{product.name}</span><StoreIcon name="arrow" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  </>;
}
