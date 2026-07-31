"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Icon } from "./icons";
import { addProduct as addProductRecord, deleteProduct, updateProduct } from "@/app/(app)/products/actions";
import { DraftHint, useFormDraft } from "@/lib/use-form-draft";

export const PRODUCT_CATEGORIES = ["Tools", "Machines", "Minerals", "Weighing Scales", "Plastic", "Beeds", "Gemstones"] as const;

export type ProductEntry = {
  id: string;
  item: string;
  price: number;
  category: (typeof PRODUCT_CATEGORIES)[number];
  imageUrl?: string;
  stock: number;
  supplier?: string;
  supplierId?: string | null;
  description?: string;
  createdAt: string;
};

const DEFAULT_IMAGE = "/default-product.svg";
const PRODUCTS_PER_PAGE = 10;
type SortOption = "newest" | "oldest" | "price-low" | "price-high" | "category";
const money = (value: number) => `BD ${value.toFixed(3)}`;

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function ProductInventory({ initialRows, supplierOptions, initiallyOpen = false, initialError = "" }: { initialRows: ProductEntry[]; supplierOptions: { id: string; name: string }[]; initiallyOpen?: boolean; initialError?: string }) {
  const [rows, setRows] = useState(initialRows);
  const [open, setOpen] = useState(initiallyOpen);
  const [pendingRemoval, setPendingRemoval] = useState<{ product: ProductEntry; index: number } | null>(null);
  const [viewingImage, setViewingImage] = useState<ProductEntry | null>(null);
  const [editing, setEditing] = useState<ProductEntry | null>(null);
  const [editPrice, setEditPrice] = useState("0");
  const [editStock, setEditStock] = useState("10");
  const [price, setPrice] = useState("0");
  const [stock, setStock] = useState("10");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");
  const [page, setPage] = useState(1);
  const [storageError, setStorageError] = useState(initialError);
  const [saving, setSaving] = useState(false);
  const draft = useFormDraft("manage-mate:draft:product", open, values => {
    if (values.price !== undefined) setPrice(values.price);
    if (values.stock !== undefined) setStock(values.stock);
  });
  const total = useMemo(() => (Number(price) || 0) * (Number(stock) || 0), [price, stock]);
  const visibleRows = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const filtered = !query ? rows.map((product, index) => ({ product, index })) : rows.map((product, index) => ({ product, index })).filter(({ product }) =>
      product.item.toLocaleLowerCase().includes(query) ||
      product.category.toLocaleLowerCase().includes(query) ||
      product.supplier?.toLocaleLowerCase().includes(query) ||
      product.description?.toLocaleLowerCase().includes(query)
    );
    return [...filtered].sort((a, b) => {
      if (sort === "oldest") return a.product.createdAt.localeCompare(b.product.createdAt);
      if (sort === "price-low") return a.product.price - b.product.price || a.product.item.localeCompare(b.product.item);
      if (sort === "price-high") return b.product.price - a.product.price || a.product.item.localeCompare(b.product.item);
      if (sort === "category") return a.product.category.localeCompare(b.product.category) || a.product.item.localeCompare(b.product.item);
      return b.product.createdAt.localeCompare(a.product.createdAt);
    });
  }, [rows, search, sort]);
  const pageCount = Math.max(1, Math.ceil(visibleRows.length / PRODUCTS_PER_PAGE));
  const paginatedRows = visibleRows.slice((page - 1) * PRODUCTS_PER_PAGE, page * PRODUCTS_PER_PAGE);
  useEffect(() => { setPage(1); }, [search, sort]);
  useEffect(() => { if (page > pageCount) setPage(pageCount); }, [page, pageCount]);
  useEffect(() => {
    if (!viewingImage) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setViewingImage(null); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [viewingImage]);

  function closeModal() {
    setOpen(false);
    if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
  }

  async function addProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const image = form.get("image") as File;
    if (image?.size > 2_000_000) {
      setStorageError("Please choose an image smaller than 2 MB.");
      return;
    }
    const imageUrl = image?.size ? await fileToDataUrl(image) : DEFAULT_IMAGE;
    form.set("image_url", imageUrl === DEFAULT_IMAGE ? "" : imageUrl);
    setSaving(true);
    const result = await addProductRecord(form);
    setSaving(false);
    if (result.error || !result.data) { setStorageError(result.error || "Product could not be saved."); return; }
    const supplierId = result.data.supplier_id;
    setRows(current => [{ id: result.data.id, item: result.data.name, price: Number(result.data.price), category: result.data.category, imageUrl: result.data.image_url || DEFAULT_IMAGE, stock: result.data.stock_quantity, supplierId, supplier: supplierOptions.find(option => option.id === supplierId)?.name, description: result.data.description || "", createdAt: result.data.created_at }, ...current]);
    setStorageError("");
    draft.clearDraft();
    formElement.reset();
    setPrice("0");
    setStock("10");
    closeModal();
  }

  async function removeProduct() {
    if (!pendingRemoval) return;
    const result = await deleteProduct(pendingRemoval.product.id);
    if (result.error) { setStorageError(result.error); setPendingRemoval(null); return; }
    setRows(current => current.filter(product => product.id !== pendingRemoval.product.id));
    setPendingRemoval(null);
  }

  function beginEditing(product: ProductEntry) {
    setEditing(product);
    setEditPrice(String(product.price));
    setEditStock(String(product.stock));
    setStorageError("");
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const image = form.get("image") as File;
    if (image?.size > 2_000_000) { setStorageError("Please choose an image smaller than 2 MB."); return; }
    const imageUrl = image?.size ? await fileToDataUrl(image) : editing?.imageUrl || "";
    form.set("image_url", imageUrl === DEFAULT_IMAGE ? "" : imageUrl);
    setSaving(true);
    const result = await updateProduct(form);
    setSaving(false);
    if (result.error || !result.data) { setStorageError(result.error || "Product could not be updated."); return; }
    const supplierId = result.data.supplier_id;
    const updated: ProductEntry = { id: result.data.id, item: result.data.name, price: Number(result.data.price), category: result.data.category, imageUrl: result.data.image_url || DEFAULT_IMAGE, stock: result.data.stock_quantity, supplierId, supplier: supplierOptions.find(option => option.id === supplierId)?.name, description: result.data.description || "", createdAt: result.data.created_at || editing!.createdAt };
    setRows(current => current.map(product => product.id === updated.id ? updated : product));
    setEditing(null);
    setStorageError("");
  }

  return <>
    <div className="product-actions"><button className="primary" onClick={() => setOpen(true)}><Icon name="plus" size={18}/>Add product</button></div>
    <div className="data-toolbar"><div className="local-search"><Icon name="search" size={18}/><input type="search" placeholder="Search products…" value={search} onChange={event => setSearch(event.target.value)} aria-label="Search products"/></div><label className="product-sort"><span>Sort products</span><select value={sort} onChange={event => setSort(event.target.value as SortOption)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="category">Category: A–Z</option></select></label><span>{visibleRows.length}{search.trim() ? ` of ${rows.length}` : ""} records</span></div>
    {storageError && <p className="inventory-error" role="alert">{storageError}</p>}
    <section className="card data-card"><div className="table-wrap"><table><thead><tr><th>Item</th><th>Image</th><th>Price</th><th>Category</th><th>Supplier</th><th>Stock value</th><th>Stock Value</th><th className="description-heading">Description</th><th/></tr></thead><tbody>
      {paginatedRows.map(({ product: row, index }) => <tr key={row.id}><td><div className="primary-cell"><b>{row.item}</b></div></td><td><button className="product-image-button" type="button" onClick={() => setViewingImage(row)} aria-label={`View full-size image of ${row.item}`} title="View full-size image"><img className="product-image" src={row.imageUrl || DEFAULT_IMAGE} alt={row.item}/></button></td><td><b>{money(row.price)}</b></td><td>{row.category}</td><td>{row.supplier || "—"}</td><td>{row.stock} units</td><td><b>{money(row.stock * row.price)}</b></td><td><span className="product-description" title={row.description}>{row.description || "—"}</span></td><td><div className="row-actions"><button className="edit-product" type="button" onClick={() => beginEditing(row)} aria-label={`Edit ${row.item}`} title="Edit product"><Icon name="edit" size={17}/></button><button className="delete-product" type="button" onClick={() => setPendingRemoval({ product: row, index })} aria-label={`Remove ${row.item}`} title="Remove product"><Icon name="trash" size={17}/></button></div></td></tr>)}
      {!visibleRows.length && <tr><td className="empty-products" colSpan={9}>{rows.length ? `No products match “${search.trim()}”.` : "No products in your inventory."}</td></tr>}
    </tbody></table></div></section>
    {visibleRows.length > 0 && <nav className="invoice-pagination product-pagination" aria-label="Product pages"><span>Showing {(page - 1) * PRODUCTS_PER_PAGE + 1}–{Math.min(page * PRODUCTS_PER_PAGE, visibleRows.length)} of {visibleRows.length}</span><div><button className="secondary" type="button" disabled={page === 1} onClick={() => setPage(current => current - 1)}>Previous</button><b>Page {page} of {pageCount}</b><button className="secondary" type="button" disabled={page === pageCount} onClick={() => setPage(current => current + 1)}>Next</button></div></nav>}

    {viewingImage && <div className="modal-backdrop product-image-backdrop" role="dialog" aria-modal="true" aria-label={`${viewingImage.item} image`} onMouseDown={event => event.target === event.currentTarget && setViewingImage(null)}>
      <figure className="product-image-viewer">
        <button type="button" className="modal-close" onClick={() => setViewingImage(null)} aria-label="Close image">×</button>
        <img src={viewingImage.imageUrl || DEFAULT_IMAGE} alt={viewingImage.item}/>
        <figcaption>{viewingImage.item}</figcaption>
      </figure>
    </div>}

    {open && <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && closeModal()}><form ref={draft.formRef} className="modal product-modal" onSubmit={addProduct} onInput={draft.onInput}>
      <button type="button" className="modal-close" onClick={closeModal} aria-label="Close">×</button><span className="eyebrow dark">Inventory</span><h2>Add product</h2><p>Enter the product details. Required fields are marked with an asterisk.</p>
      <DraftHint hasDraft={draft.hasDraft} imageWarning/>
      <label>Item *<input name="item" required autoFocus placeholder="e.g. Digital jewelry scale"/></label>
      <div className="modal-fields"><label>Price (BD) *<input name="price" type="number" min="0" step="0.001" required value={price} onChange={event => setPrice(event.target.value)}/></label><label>Category *<select name="category" required defaultValue=""><option value="" disabled>Select category</option>{PRODUCT_CATEGORIES.map(category => <option key={category}>{category}</option>)}</select></label></div>
      <label>Supplier (optional)<select name="supplier_id" defaultValue=""><option value="">No supplier</option>{supplierOptions.map(supplier => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</select></label>
      <label>Description (optional)<textarea name="description" placeholder="Add product details, specifications, or notes"/></label>
      <div className="modal-fields"><label>Amount in stock *<input name="stock" type="number" min="0" step="1" required value={stock} onChange={event => setStock(event.target.value)}/></label><label>Total value in stock<input value={money(total)} readOnly aria-label="Total value in stock"/></label></div>
      <label>Image (optional)<input className="file-input" name="image" type="file" accept="image/*"/><small>A default product image is used if no image is selected.</small></label>
      <div className="modal-actions"><button type="button" className="secondary" onClick={()=>{draft.clearDraft();draft.formRef.current?.reset();setPrice("0");setStock("10");}}>Discard draft</button><button type="button" className="secondary" onClick={()=>{draft.saveDraft();closeModal();}}>Save & close</button><button className="primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Add product"}</button></div>
    </form></div>}
    {editing && <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && setEditing(null)}><form className="modal product-modal" onSubmit={saveProduct}>
      <button type="button" className="modal-close" onClick={() => setEditing(null)} aria-label="Close">×</button><span className="eyebrow dark">Inventory</span><h2>Edit product</h2><p>Update the product details below.</p>
      <input type="hidden" name="id" value={editing.id}/>
      <label>Item *<input name="item" required autoFocus defaultValue={editing.item}/></label>
      <div className="modal-fields"><label>Price (BD) *<input name="price" type="number" min="0" step="0.001" required value={editPrice} onChange={event => setEditPrice(event.target.value)}/></label><label>Category *<select name="category" required defaultValue={editing.category}>{PRODUCT_CATEGORIES.map(category => <option key={category}>{category}</option>)}</select></label></div>
      <label>Supplier (optional)<select name="supplier_id" defaultValue={editing.supplierId || ""}><option value="">No supplier</option>{supplierOptions.map(supplier => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</select></label>
      <label>Description (optional)<textarea name="description" defaultValue={editing.description}/></label>
      <div className="modal-fields"><label>Amount in stock *<input name="stock" type="number" min="0" step="1" required value={editStock} onChange={event => setEditStock(event.target.value)}/></label><label>Total value in stock<input value={money((Number(editPrice) || 0) * (Number(editStock) || 0))} readOnly/></label></div>
      <label>Replace image (optional)<input className="file-input" name="image" type="file" accept="image/*"/><small>Leave empty to keep the current image.</small></label>
      <div className="modal-actions"><button type="button" className="secondary" onClick={() => setEditing(null)}>Cancel</button><button className="primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button></div>
    </form></div>}
    {pendingRemoval && <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && setPendingRemoval(null)}><section className="modal confirmation-modal" role="alertdialog" aria-modal="true" aria-labelledby="remove-product-title">
      <button type="button" className="modal-close" onClick={() => setPendingRemoval(null)} aria-label="Close">×</button>
      <div className="danger-icon"><Icon name="trash" size={24}/></div><h2 id="remove-product-title">Remove product?</h2>
      <p>Are you sure you want to remove <strong>{pendingRemoval.product.item}</strong>? This action cannot be undone.</p>
      <div className="modal-actions"><button type="button" className="secondary" onClick={() => setPendingRemoval(null)}>Cancel</button><button type="button" className="danger-button" onClick={removeProduct}>Yes, remove product</button></div>
    </section></div>}
  </>;
}
