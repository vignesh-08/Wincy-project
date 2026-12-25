"use client";

import Image from "next/image";
import Link from "next/link";
import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, ArrowDownRight, ArrowLeft, ArrowUpRight, Boxes, Check, ChevronDown, ChevronRight, CircleHelp, LayoutDashboard, LogOut, MessageCircle, Package, Plus, Search, Settings, ShoppingBag, SlidersHorizontal, Sparkles, Tag, Trash2, TrendingUp, X } from "lucide-react";
import { inr, Product, seedProducts, SizeStock } from "@/lib/catalog";
import { useStore } from "@/components/store-provider";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type Tab = "overview" | "products" | "inventory" | "categories" | "inquiries" | "settings";
type Inquiry = { id: string; databaseId?: string; customer: string; phone: string; item: string; size: string; quantity: number; total: number; status: "Pending" | "Confirmed" | "Shipped" | "Completed"; date: string; kind: "WhatsApp inquiry" | "Manual entry" };
type StoreSettings = { whatsapp: string; announcement: string; lowStock: number; email: string; instagram: string; returnPolicy: string };
const navItems: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [{ id: "overview", label: "Overview", icon: LayoutDashboard }, { id: "products", label: "Products", icon: Package }, { id: "inventory", label: "Inventory", icon: Boxes }, { id: "categories", label: "Categories", icon: Tag }, { id: "inquiries", label: "Order inquiries", icon: MessageCircle }, { id: "settings", label: "Store settings", icon: Settings }];
const newProduct = (): Product => ({ id: `wc${Date.now()}`, sku: "", name: "", category: "Dresses", price: 0, image: "https://images.unsplash.com/photo-1539008835657-9e8e9680c956?auto=format&fit=crop&w=900&q=85", images: [], description: "", colors: ["Rose"], sizes: [{ size: "S", stock: 0 }, { size: "M", stock: 0 }, { size: "L", stock: 0 }], fabric: "Cotton", createdAt: new Date().toISOString().slice(0, 10) });
const initialSettings: StoreSettings = { whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919876543210", announcement: "A softer kind of style — now 15% off your first order", lowStock: 4, email: "hello@wishecloset.com", instagram: "@wishecloset", returnPolicy: "Unworn items may be returned within 7 days of delivery." };

export default function AdminWorkspace({ demoMode }: { demoMode: boolean }) {
  const { products, setProducts } = useStore();
  const [tab, setTab] = useState<Tab>("overview");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [notice, setNotice] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  const [newCategory, setNewCategory] = useState("");
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);
  const [inquiryForm, setInquiryForm] = useState(false);
  const [inquiryDraft, setInquiryDraft] = useState({ customer: "", phone: "", item: "", size: "M", quantity: 1 });
  const [busy, setBusy] = useState(false);
  const [remoteLoaded, setRemoteLoaded] = useState(false);

  useEffect(() => {
    setCategories(JSON.parse(localStorage.getItem("wishe-categories") || "null") ?? [...new Set([...seedProducts.map((item) => item.category), "Ethnic Wear", "Western Wear", "Party Wear", "Accessories"])]);
    setInquiries(JSON.parse(localStorage.getItem("wishe-inquiries") || "[]"));
    setSettings({ ...initialSettings, ...JSON.parse(localStorage.getItem("wishe-settings") || "{}") });
  }, []);
  useEffect(() => {
    if (demoMode) { setRemoteLoaded(true); return; }
    let active = true;
    Promise.all([fetch("/api/categories").then((response) => response.ok ? response.json() : null), fetch("/api/settings").then((response) => response.ok ? response.json() : null), fetch("/api/inquiries").then((response) => response.ok ? response.json() : null)]).then(([categoryResult, settingsResult, inquiryResult]) => {
      if (!active) return;
      if (categoryResult?.categories?.length) setCategories(categoryResult.categories.map((item: { name: string }) => item.name));
      if (settingsResult?.settings) {
        const remote = settingsResult.settings as Record<string, unknown>;
        setSettings((current) => ({ ...current, whatsapp: String(remote.whatsapp ?? current.whatsapp), announcement: String(remote.announcement ?? current.announcement), lowStock: Number(remote.low_stock_threshold ?? current.lowStock), email: String(remote.contact_email ?? current.email), instagram: String(remote.instagram ?? current.instagram), returnPolicy: String(remote.return_policy ?? current.returnPolicy) }));
      }
      if (inquiryResult?.inquiries) setInquiries(inquiryResult.inquiries);
      setRemoteLoaded(true);
    }).catch(() => { if (active) setRemoteLoaded(true); });
    return () => { active = false; };
  }, [demoMode]);
  useEffect(() => { if (categories.length) localStorage.setItem("wishe-categories", JSON.stringify(categories)); }, [categories]);
  useEffect(() => { localStorage.setItem("wishe-inquiries", JSON.stringify(inquiries)); }, [inquiries]);
  useEffect(() => { localStorage.setItem("wishe-settings", JSON.stringify(settings)); }, [settings]);
  useEffect(() => {
    if (demoMode || !remoteLoaded) return;
    void fetch("/api/categories", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(categories) }).then((response) => { if (!response.ok) notify("Could not save categories to the store."); });
  }, [categories, demoMode, remoteLoaded]);
  useEffect(() => {
    if (demoMode || !remoteLoaded) return;
    const timer = window.setTimeout(() => {
      void fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings) }).then((response) => { if (!response.ok) notify("Could not save store settings."); });
    }, 500);
    return () => window.clearTimeout(timer);
  }, [settings, demoMode, remoteLoaded]);

  const totalStock = products.reduce((sum, product) => sum + product.sizes.reduce((sizeSum, size) => sizeSum + size.stock, 0), 0);
  const outOfStock = products.filter((product) => product.sizes.every((size) => size.stock <= 0)).length;
  const lowStock = products.filter((product) => product.sizes.some((size) => size.stock > 0 && size.stock <= settings.lowStock));
  const filteredProducts = useMemo(() => products.filter((item) => `${item.name} ${item.sku} ${item.category}`.toLowerCase().includes(query.toLowerCase())), [products, query]);
  const notify = (text: string) => { setNotice(text); window.setTimeout(() => setNotice(""), 3000); };

  const saveProduct = async (product: Product) => {
    if (!product.name.trim() || !product.sku.trim() || product.price <= 0 || !product.sizes.length) { notify("Add a name, SKU, price, and at least one size."); return; }
    if (products.some((item) => item.sku.toLowerCase() === product.sku.toLowerCase() && item.id !== product.id)) { notify("That SKU is already in use."); return; }
    const exists = products.some((item) => item.id === product.id);
    setBusy(true);
    if (!demoMode) {
      const response = await fetch(exists ? `/api/products/${product.id}` : "/api/products", { method: exists ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(product) });
      if (!response.ok) { const result = await response.json().catch(() => null); notify(result?.error || "Could not save product to the store."); setBusy(false); return; }
    }
    setProducts(exists ? products.map((item) => item.id === product.id ? product : item) : [product, ...products]);
    setEditing(null); setBusy(false); notify(exists ? "Your changes are saved." : "New little love added to the collection.");
  };

  const deleteProduct = async () => {
    if (!deleteTarget) return;
    if (!demoMode) { const response = await fetch(`/api/products/${deleteTarget.id}`, { method: "DELETE" }); if (!response.ok) { notify("Could not remove product from the store."); return; } }
    setProducts(products.filter((item) => item.id !== deleteTarget.id)); setDeleteTarget(null); notify("Product removed from the collection.");
  };

  const updateStock = async (productId: string, sizeName: string, change: number) => {
    const updated = products.map((product) => product.id !== productId ? product : { ...product, sizes: product.sizes.map((size) => size.size === sizeName ? { ...size, stock: Math.max(0, size.stock + change) } : size) });
    setProducts(updated);
    if (!demoMode) {
      const response = await fetch("/api/inventory", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, size: sizeName, change }) });
      if (!response.ok) {
        const result = await response.json().catch(() => null); notify(result?.error || "Could not adjust inventory.");
        const catalog = await fetch("/api/products").then((value) => value.ok ? value.json() : null).catch(() => null);
        if (catalog?.products) setProducts(catalog.products);
      }
    }
  };

  const addInquiry = async (event: FormEvent) => {
    event.preventDefault(); const product = products.find((item) => item.id === inquiryDraft.item); if (!product) return;
    let inquiryId = `WI-${Date.now().toString().slice(-6)}`;
    if (!demoMode) {
      const response = await fetch("/api/inquiries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ customer: inquiryDraft.customer, phone: inquiryDraft.phone, productId: product.id, size: inquiryDraft.size, quantity: inquiryDraft.quantity }) });
      if (!response.ok) { const result = await response.json().catch(() => null); notify(result?.error || "Could not save this inquiry."); return; }
      const result = await response.json().catch(() => null) as { id?: string } | null;
      inquiryId = result?.id ?? inquiryId;
    }
    const inquiry: Inquiry = { id: inquiryId, customer: inquiryDraft.customer, phone: inquiryDraft.phone, item: product.name, size: inquiryDraft.size, quantity: inquiryDraft.quantity, total: product.price * inquiryDraft.quantity, status: "Pending", date: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }), kind: "Manual entry" };
    setInquiries([inquiry, ...inquiries]); setInquiryForm(false); setInquiryDraft({ customer: "", phone: "", item: "", size: "M", quantity: 1 }); notify("Inquiry added. Remember, this is not yet a confirmed order.");
  };

  const updateInquiry = async (inquiry: Inquiry, status: Inquiry["status"]) => {
    if (!demoMode) {
      const response = await fetch(`/api/inquiries/${encodeURIComponent(inquiry.id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      if (!response.ok) { notify("Could not update inquiry status."); return; }
    }
    setInquiries(inquiries.map((item) => item.id === inquiry.id ? { ...item, status } : item));
  };

  const removeInquiry = async (inquiry: Inquiry) => {
    if (!demoMode) {
      const response = await fetch(`/api/inquiries/${encodeURIComponent(inquiry.id)}`, { method: "DELETE" });
      if (!response.ok) { notify("Could not remove inquiry."); return; }
    }
    setInquiries(inquiries.filter((item) => item.id !== inquiry.id));
  };

  const signOut = async () => { const client = createSupabaseBrowserClient(); if (client) await client.auth.signOut(); window.location.href = "/"; };
  const title = navItems.find((item) => item.id === tab)?.label ?? "Overview";

  return <div className="admin-shell"><aside className="admin-sidebar"><Link className="admin-brand" href="/"><span>WISHE</span><i>CLOSET</i><small>STUDIO</small></Link><span className="admin-side-caption">YOUR STUDIO</span><nav>{navItems.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => setTab(id)} className={tab === id ? "active" : ""}><Icon size={17} />{label}{id === "inquiries" && inquiries.length > 0 && <span className="side-badge">{inquiries.length}</span>}</button>)}</nav><div className="admin-sidebar-bottom"><div className="admin-user"><span className="admin-avatar">W</span><span><b>Wishe Studio</b><small>{demoMode ? "Local demo mode" : "Store administrator"}</small></span><ChevronDown size={14} /></div><button className="admin-back" onClick={signOut}><LogOut size={15} /> Sign out</button><Link className="admin-back" href="/"><ArrowLeft size={15} /> Back to the store</Link></div></aside>
    <main className="admin-main"><header className="admin-topbar"><div><span className="admin-date">WISHE CLOSET &nbsp; / &nbsp; STUDIO</span><h1>{title}<span>.</span></h1></div><div className="admin-top-actions"><span className="studio-status"><i /> STORE IS OPEN</span><Link href="/" className="admin-view-store">View store <ArrowUpRight size={14} /></Link><button className="admin-mobile-back" onClick={signOut}><LogOut size={15} /></button></div></header>{demoMode && <div className="demo-notice"><Sparkles size={15} /><span><b>Local demo mode.</b> Changes save in this browser. Add Supabase keys to enable shared store data and secure admin access.</span><button onClick={() => setTab("settings")}>SET UP STORE <ChevronRight size={13} /></button></div>}{notice && <div className="admin-toast"><Check size={15} />{notice}<button onClick={() => setNotice("")}><X size={14} /></button></div>}
    {tab === "overview" && <section className="admin-content"><div className="admin-welcome"><div><span className="eyebrow">A LOVELY DAY TO MAKE LOVELY THINGS</span><h2>Here’s your little corner<br />of the world.</h2><p>A calm look at what’s happening at WISHE CLOSET.</p></div><div className="welcome-flower">✳</div><span className="welcome-date">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</span></div><div className="stat-grid"><StatCard label="ALL PRODUCTS" value={products.length} icon={<Package />} note={`${products.filter((item) => item.isNew).length} fresh arrivals`} tone="rose" /><StatCard label="ACTIVE PRODUCTS" value={products.length - outOfStock} icon={<Sparkles />} note="Available to shop" tone="sage" /><StatCard label="INVENTORY UNITS" value={totalStock} icon={<Boxes />} note={`${outOfStock} products out of stock`} tone="sand" /><StatCard label="CATEGORIES" value={categories.length} icon={<Tag />} note="In your collection" tone="plum" /></div><div className="admin-overview-grid"><section className="admin-panel inventory-panel"><div className="panel-heading"><div><span className="eyebrow">A QUICK PULSE CHECK</span><h3>Inventory at a glance</h3></div><button className="small-link" onClick={() => setTab("inventory")}>FULL INVENTORY <ArrowUpRight size={13} /></button></div><div className="inventory-chart"><div className="chart-y"><span>16</span><span>12</span><span>8</span><span>4</span><span>0</span></div><div className="chart-bars">{products.slice(0, 8).map((product, index) => { const stock = product.sizes.reduce((sum, size) => sum + size.stock, 0); return <div className="chart-column" key={product.id}><div className={`chart-bar ${stock <= settings.lowStock ? "bar-low" : ""}`} style={{ height: `${Math.max(5, Math.min(stock, 16) / 16 * 100)}%` }} title={`${product.name}: ${stock} units`} /><small>{index + 1}</small></div>; })}</div></div><div className="chart-caption"><span><i className="chart-dot" /> UNITS IN STOCK</span><span>LOW STOCK AT {settings.lowStock} OR LESS</span></div></section><section className="admin-panel alerts-panel"><div className="panel-heading"><div><span className="eyebrow">A LITTLE HEADS-UP</span><h3>Low stock notes</h3></div><button className="alert-count" onClick={() => setTab("inventory")}>{lowStock.length}</button></div>{lowStock.length ? lowStock.slice(0, 4).map((product) => <button className="low-stock-row" key={product.id} onClick={() => { setTab("inventory"); setQuery(product.sku); }}><span className="alert-icon"><AlertTriangle size={15} /></span><span><b>{product.name}</b><small>{product.sku} · {product.sizes.filter((size) => size.stock > 0).map((size) => `${size.size}: ${size.stock}`).join(", ")}</small></span><ChevronRight size={15} /></button>) : <div className="admin-empty"><Check size={18} /><p>All stocked up. Lovely.</p></div>}<button className="small-link alerts-link" onClick={() => setTab("inventory")}>CHECK ALL STOCK <ArrowRightSmall /></button></section></div><section className="admin-panel recent-products"><div className="panel-heading"><div><span className="eyebrow">FRESH FROM THE STUDIO</span><h3>Recently added</h3></div><button className="small-link" onClick={() => setTab("products")}>ALL PRODUCTS <ArrowUpRight size={13} /></button></div><div className="recent-row">{products.slice(0, 4).map((product) => <button key={product.id} className="recent-item" onClick={() => { setEditing(product); setTab("products"); }}><span className="recent-image"><Image src={product.image} alt="" fill sizes="56px" /></span><span className="recent-name"><b>{product.name}</b><small>{product.sku} · {product.category}</small></span><strong>{inr(product.price)}</strong><ArrowUpRight size={14} /></button>)}</div></section></section>}
    {tab === "products" && <section className="admin-content"><div className="admin-page-intro"><div><span className="eyebrow">THE LOVELY THINGS YOU SELL</span><h2>Your products</h2><p>Keep the collection feeling fresh and unmistakably you.</p></div><button className="admin-primary" onClick={() => setEditing(newProduct())}><Plus size={16} /> ADD A PRODUCT</button></div><div className="table-toolbar"><div className="admin-search"><Search size={16} /><input placeholder="Search name, SKU or category" value={query} onChange={(e) => setQuery(e.target.value)} /><SlidersHorizontal size={15} /></div><span>{filteredProducts.length} products in your collection</span></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>PRODUCT</th><th>SKU</th><th>CATEGORY</th><th>PRICE</th><th>STOCK</th><th>STATUS</th><th></th></tr></thead><tbody>{filteredProducts.map((product) => { const stock = product.sizes.reduce((sum, item) => sum + item.stock, 0); return <tr key={product.id}><td><button className="table-product" onClick={() => setEditing(product)}><span><Image src={product.image} alt="" fill sizes="48px" /></span><b>{product.name}</b></button></td><td>{product.sku}</td><td>{product.category}</td><td>{inr(product.price)}</td><td><span className={stock <= settings.lowStock ? "stock-badge low" : "stock-badge"}>{stock} units</span></td><td><span className={stock > 0 ? "status-pill live" : "status-pill out"}><i />{stock > 0 ? "Active" : "Out of stock"}</span></td><td><div className="table-actions"><button onClick={() => setEditing(product)} aria-label="Edit product"><Settings size={15} /></button><button onClick={() => setDeleteTarget(product)} aria-label="Delete product"><Trash2 size={15} /></button></div></td></tr>; })}</tbody></table>{filteredProducts.length === 0 && <div className="admin-empty"><Search size={20} /><p>No products found. Try another search.</p></div>}</div></section>}
    {tab === "inventory" && <section className="admin-content"><div className="admin-page-intro"><div><span className="eyebrow">EVERY SIZE, EVERY LITTLE DETAIL</span><h2>Inventory</h2><p>{totalStock} pieces across {products.length} styles. Low stock threshold: {settings.lowStock}.</p></div><button className="admin-secondary" onClick={() => setTab("settings")}><Settings size={15} /> STOCK SETTINGS</button></div><div className="table-toolbar"><div className="admin-search"><Search size={16} /><input placeholder="Search by product or SKU" value={query} onChange={(e) => setQuery(e.target.value)} /></div><span>{lowStock.length} styles need a little restock</span></div><div className="inventory-list">{filteredProducts.map((product) => <article className="inventory-product" key={product.id}><div className="inventory-product-head"><span className="inventory-thumb"><Image src={product.image} alt="" fill sizes="54px" /></span><span className="inventory-product-name"><b>{product.name}</b><small>{product.sku} · {product.category}</small></span><span className="inventory-total">{product.sizes.reduce((sum, item) => sum + item.stock, 0)} <small>total units</small></span></div><div className="size-stock-grid">{product.sizes.map((size) => <div className={`size-stock-cell ${size.stock === 0 ? "is-zero" : size.stock <= settings.lowStock ? "is-low" : ""}`} key={size.size}><span>{size.size}</span><b>{size.stock}</b><div><button onClick={() => updateStock(product.id, size.size, -1)} aria-label={`Decrease ${size.size} stock`}><ArrowDownRight size={13} /></button><button onClick={() => updateStock(product.id, size.size, 1)} aria-label={`Increase ${size.size} stock`}><Plus size={13} /></button></div></div>)}<button className="add-size-cell" onClick={() => setEditing(product)}><Plus size={15} /> ADD SIZE</button></div></article>)}</div></section>}
    {tab === "categories" && <section className="admin-content"><div className="admin-page-intro"><div><span className="eyebrow">GIVE EVERYTHING ITS PLACE</span><h2>Categories</h2><p>Keep your shop easy to explore, one little collection at a time.</p></div></div><form className="category-add-form" onSubmit={(event) => { event.preventDefault(); const value = newCategory.trim(); if (value && !categories.includes(value)) { setCategories([...categories, value]); setNewCategory(""); notify("Your new category is ready."); } }}><Tag size={18} /><input required value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Name a new category…" /><button className="admin-primary"><Plus size={15} /> ADD CATEGORY</button></form><div className="category-admin-grid">{categories.map((category, index) => { const count = products.filter((item) => item.category === category).length; return <article className="category-admin-card" key={category}><div className="category-admin-img"><span>0{index + 1}</span><Tag size={20} /></div><div><b>{category}</b><small>{count} {count === 1 ? "style" : "styles"} · Visible in shop</small></div><button aria-label={`Remove ${category}`} onClick={() => { if (products.some((p) => p.category === category)) { notify("Move or remove products in this category first."); return; } setCategories(categories.filter((item) => item !== category)); }}><Trash2 size={15} /></button></article>; })}</div></section>}
    {tab === "inquiries" && <section className="admin-content"><div className="admin-page-intro"><div><span className="eyebrow">A CONVERSATION, NOT A CONFIRMED ORDER</span><h2>Order inquiries</h2><p>Keep track of WhatsApp conversations and follow-ups, all in one place.</p></div><button className="admin-primary" onClick={() => setInquiryForm(true)}><Plus size={16} /> ADD AN INQUIRY</button></div><div className="inquiry-disclaimer"><CircleHelp size={17} /><span>WhatsApp messages are <b>inquiries</b>, not confirmed sales. Only mark an inquiry Confirmed once your team has agreed on stock, delivery and payment.</span></div><div className="inquiry-list">{inquiries.length ? inquiries.map((inquiry) => <article className="inquiry-row" key={inquiry.id}><div className="inquiry-id"><span>{inquiry.kind === "WhatsApp inquiry" ? <MessageCircle size={16} /> : <ShoppingBag size={16} />}</span><b>{inquiry.id}</b><small>{inquiry.kind}</small></div><div className="inquiry-customer"><b>{inquiry.customer}</b><small>{inquiry.phone} · {inquiry.date}</small></div><div className="inquiry-item"><b>{inquiry.item}</b><small>Size {inquiry.size} · Qty {inquiry.quantity}</small></div><strong>{inr(inquiry.total)}</strong><select aria-label={`Update status for ${inquiry.id}`} value={inquiry.status} onChange={(event) => updateInquiry(inquiry, event.target.value as Inquiry["status"])}>{["Pending", "Confirmed", "Shipped", "Completed"].map((status) => <option key={status}>{status}</option>)}</select><button className="inquiry-delete" onClick={() => removeInquiry(inquiry)} aria-label="Remove inquiry"><Trash2 size={14} /></button></article>) : <div className="admin-empty inquiry-empty"><MessageCircle size={23} /><h3>No inquiries just yet.</h3><p>When a conversation starts, keep a little note of it here.</p><button className="admin-secondary" onClick={() => setInquiryForm(true)}><Plus size={14} /> ADD AN INQUIRY</button></div>}</div></section>}
    {tab === "settings" && <section className="admin-content"><div className="admin-page-intro"><div><span className="eyebrow">THE LITTLE DETAILS THAT MAKE IT YOURS</span><h2>Store settings</h2><p>Make sure your customers know just how to find you.</p></div><span className="settings-saved"><Check size={14} /> Saved automatically</span></div><div className="settings-layout"><section className="admin-panel settings-panel"><span className="settings-icon"><MessageCircle size={19} /></span><h3>WhatsApp & contact</h3><p>Where your customers go to say hello — and place their orders.</p><label>WHATSAPP BUSINESS NUMBER<input value={settings.whatsapp} onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value.replace(/\D/g, "") })} placeholder="919876543210" /><small>Include country code, without + or spaces. This number is used to create order links.</small></label><label>STORE EMAIL<input type="email" value={settings.email} onChange={(e) => setSettings({ ...settings, email: e.target.value })} /></label><label>INSTAGRAM HANDLE<input value={settings.instagram} onChange={(e) => setSettings({ ...settings, instagram: e.target.value })} /></label></section><section className="admin-panel settings-panel"><span className="settings-icon"><SlidersHorizontal size={19} /></span><h3>A few shop preferences</h3><p>The quiet little details that keep things feeling right.</p><label>ANNOUNCEMENT BAR TEXT<input value={settings.announcement} onChange={(e) => setSettings({ ...settings, announcement: e.target.value })} /></label><label>LOW-STOCK ALERT THRESHOLD<input type="number" min="1" max="100" value={settings.lowStock} onChange={(e) => setSettings({ ...settings, lowStock: Number(e.target.value) })} /><small>We’ll give you a heads-up when size stock dips to this number.</small></label><label>RETURN POLICY<textarea rows={3} value={settings.returnPolicy} onChange={(e) => setSettings({ ...settings, returnPolicy: e.target.value })} /></label></section><section className="admin-panel settings-panel settings-wide"><span className="settings-icon"><Activity size={19} /></span><h3>Connect your store data</h3><p>For live shared product data, sign-in and secure staff access, add your Supabase project details to .env.local and apply the database migration.</p><div className="integration-status"><span className={demoMode ? "status-dot not-connected" : "status-dot"} />{demoMode ? "Supabase is not connected · changes are saved in this browser only" : "Supabase connection is ready"}</div><Link href="/README.md" className="small-link">OPEN SETUP NOTES <ArrowUpRight size={13} /></Link></section></div></section>}
    </main>
    {editing && <ProductEditor product={editing} categories={categories} busy={busy} onClose={() => setEditing(null)} onSave={saveProduct} />}
    {deleteTarget && <div className="admin-modal-backdrop" onClick={() => setDeleteTarget(null)}><div className="admin-confirm-modal" onClick={(event) => event.stopPropagation()}><span className="confirm-icon"><Trash2 size={19} /></span><h2>Let this one go?</h2><p>“{deleteTarget.name}” will be removed from your collection. There’s no undo, so make sure you’re sure.</p><div><button className="admin-secondary" onClick={() => setDeleteTarget(null)}>KEEP IT</button><button className="admin-danger" onClick={deleteProduct}>YES, REMOVE IT</button></div></div></div>}
    {inquiryForm && <div className="admin-modal-backdrop" onClick={() => setInquiryForm(false)}><form className="admin-form-modal inquiry-form-modal" onSubmit={addInquiry} onClick={(event) => event.stopPropagation()}><div className="admin-modal-heading"><div><span className="eyebrow">A LITTLE NOTE TO FOLLOW UP</span><h2>New inquiry</h2></div><button type="button" className="admin-icon-close" onClick={() => setInquiryForm(false)}><X size={18} /></button></div><label>Customer name<input required value={inquiryDraft.customer} onChange={(e) => setInquiryDraft({ ...inquiryDraft, customer: e.target.value })} /></label><label>Phone<input required value={inquiryDraft.phone} onChange={(e) => setInquiryDraft({ ...inquiryDraft, phone: e.target.value })} /></label><label>Product<select required value={inquiryDraft.item} onChange={(e) => setInquiryDraft({ ...inquiryDraft, item: e.target.value })}><option value="">Choose a product</option>{products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><div className="form-two-col"><label>Size<input value={inquiryDraft.size} onChange={(e) => setInquiryDraft({ ...inquiryDraft, size: e.target.value })} /></label><label>Quantity<input type="number" min="1" value={inquiryDraft.quantity} onChange={(e) => setInquiryDraft({ ...inquiryDraft, quantity: Number(e.target.value) })} /></label></div><button className="admin-primary full-button"><Plus size={15} /> SAVE AS PENDING INQUIRY</button><small className="inquiry-form-note">Saving an inquiry does not confirm the purchase.</small></form></div>}
  </div>;
}

function ArrowRightSmall() { return <ArrowUpRight size={13} />; }

function StatCard({ label, value, icon, note, tone }: { label: string; value: number; icon: React.ReactNode; note: string; tone: string }) {
  return <article className="stat-card"><span className={`stat-icon ${tone}`}>{icon}</span><span className="stat-label">{label}</span><strong>{value}</strong><small>{note}</small><span className="stat-trend"><TrendingUp size={12} /> TODAY</span></article>;
}

function ProductEditor({ product, categories, busy, onClose, onSave }: { product: Product; categories: string[]; busy: boolean; onClose: () => void; onSave: (product: Product) => void }) {
  const [form, setForm] = useState<Product>(() => structuredClone(product));
  const [sizeDraft, setSizeDraft] = useState("");
  const [colorDraft, setColorDraft] = useState("");
  const [imageDraft, setImageDraft] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const updateSize = (index: number, patch: Partial<SizeStock>) => setForm((current) => ({ ...current, sizes: current.sizes.map((size, itemIndex) => itemIndex === index ? { ...size, ...patch } : size) }));
  const save = (event: FormEvent) => { event.preventDefault(); onSave(form); };
  const uploadImages = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;
    if (files.some((file) => !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type))) { setUploadMessage("Please choose a JPG, PNG, WebP or AVIF image."); return; }
    setUploading(true); setUploadMessage("");
    const client = createSupabaseBrowserClient();
    try {
      let urls: string[];
      if (client) {
        urls = [];
        for (const file of files) {
          const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
          const path = `products/${crypto.randomUUID()}-${cleanName}`;
          const { error } = await client.storage.from("product-images").upload(path, file, { upsert: false, contentType: file.type });
          if (error) throw new Error(error.message);
          urls.push(client.storage.from("product-images").getPublicUrl(path).data.publicUrl);
        }
      } else {
        if (files.some((file) => file.size > 1024 * 1024)) throw new Error("In local demo mode, each image must be under 1 MB. Connect Supabase Storage for larger images.");
        urls = await Promise.all(files.map((file) => new Promise<string>((resolve, reject) => {
          const reader = new FileReader(); reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read the image.")); reader.onerror = () => reject(new Error("Could not read the image.")); reader.readAsDataURL(file);
        })));
      }
      setForm((current) => ({ ...current, image: current.image || urls[0], images: [...current.images, ...urls] }));
      setUploadMessage(`${urls.length} image${urls.length === 1 ? "" : "s"} added.`);
    } catch (error) { setUploadMessage(error instanceof Error ? error.message : "Image upload failed."); }
    setUploading(false); event.target.value = "";
  };
  return <div className="admin-modal-backdrop" onClick={onClose}><form className="admin-form-modal product-form-modal" onSubmit={save} onClick={(event) => event.stopPropagation()}><div className="admin-modal-heading"><div><span className="eyebrow">{product.name ? "MAKE IT JUST RIGHT" : "MAKE SOMETHING LOVELY"}</span><h2>{product.name ? "Edit product" : "Add a product"}</h2></div><button type="button" className="admin-icon-close" onClick={onClose}><X size={18} /></button></div><div className="admin-form-scroll"><div className="form-two-col"><label>Product name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="A lovely name" /></label><label>SKU<input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })} placeholder="WC109" /></label></div><label>Description<textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Tell us what makes it lovely…" /></label><div className="form-three-col"><label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{[...new Set([...categories, form.category])].map((item) => <option key={item}>{item}</option>)}</select></label><label>Price (₹)<input type="number" min="1" required value={form.price || ""} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} /></label><label>Original price (₹)<input type="number" min="0" value={form.compareAt || ""} onChange={(e) => setForm({ ...form, compareAt: Number(e.target.value) || undefined })} /></label></div><label>Cover image URL<input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="https://…" /></label><label className="upload-field">OR UPLOAD PRODUCT PHOTOS<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={uploadImages} disabled={uploading} /><small>{uploadMessage || (uploading ? "Adding your images…" : "Choose multiple JPG, PNG, WebP or AVIF files. Supabase uploads are stored in the product-images bucket.")}</small></label><div className="admin-image-preview"><div>{form.image && <Image src={form.image} alt="Product preview" fill sizes="95px" unoptimized />}</div><span>IMAGE PREVIEW · Add a URL or upload a file.</span></div><label>More image URLs<div className="inline-add"><input value={imageDraft} onChange={(e) => setImageDraft(e.target.value)} placeholder="https://…" /><button type="button" onClick={() => { if (imageDraft.trim()) setForm({ ...form, images: [...form.images, imageDraft.trim()] }); setImageDraft(""); }}><Plus size={14} /></button></div></label><label>Fabric & material<input value={form.fabric} onChange={(e) => setForm({ ...form, fabric: e.target.value })} /></label><div className="admin-subsection-title">SIZE-WISE STOCK <span>Each size has its own availability</span></div><div className="editor-sizes">{form.sizes.map((size, index) => <div key={`${size.size}-${index}`}><input aria-label="Size name" value={size.size} onChange={(e) => updateSize(index, { size: e.target.value.toUpperCase() })} /><input aria-label={`Stock for ${size.size}`} type="number" min="0" value={size.stock} onChange={(e) => updateSize(index, { stock: Number(e.target.value) })} /><button type="button" onClick={() => setForm({ ...form, sizes: form.sizes.filter((_, itemIndex) => index !== itemIndex) })} aria-label="Remove size"><X size={14} /></button></div>)}</div><div className="inline-add size-add"><input value={sizeDraft} onChange={(e) => setSizeDraft(e.target.value.toUpperCase())} placeholder="New size (e.g. XL)" /><button type="button" onClick={() => { if (sizeDraft.trim() && !form.sizes.some((item) => item.size === sizeDraft.trim())) setForm({ ...form, sizes: [...form.sizes, { size: sizeDraft.trim(), stock: 0 }] }); setSizeDraft(""); }}><Plus size={14} /> ADD SIZE</button></div><div className="admin-subsection-title">COLOURS <span>Colour names shown to shoppers</span></div><div className="color-admin-list">{form.colors.map((color) => <button type="button" key={color} onClick={() => setForm({ ...form, colors: form.colors.filter((item) => item !== color) })}>{color} <X size={12} /></button>)}<div className="inline-add"><input value={colorDraft} onChange={(e) => setColorDraft(e.target.value)} placeholder="Add a colour" /><button type="button" onClick={() => { if (colorDraft.trim()) setForm({ ...form, colors: [...form.colors, colorDraft.trim()] }); setColorDraft(""); }}><Plus size={14} /></button></div></div><div className="product-flags"><label><input type="checkbox" checked={!!form.isNew} onChange={(e) => setForm({ ...form, isNew: e.target.checked })} /> Mark as a new arrival</label><label><input type="checkbox" checked={!!form.isBestseller} onChange={(e) => setForm({ ...form, isBestseller: e.target.checked })} /> Mark as a bestseller</label></div></div><div className="admin-form-footer"><button type="button" className="admin-secondary" onClick={onClose}>CANCEL</button><button className="admin-primary" disabled={busy || uploading}><Check size={15} /> {busy ? "SAVING…" : "SAVE PRODUCT"}</button></div></form></div>;
}