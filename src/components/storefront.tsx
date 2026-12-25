"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Heart, Instagram, Menu, Minus, Plus, Search, ShoppingBag, Sparkles, X } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { categories as seedCategories, inr, Product } from "@/lib/catalog";
import { useStore } from "@/components/store-provider";
import { getWhatsAppNumber } from "@/lib/store-config";

export function Header() {
  const { cart, wishlist, products } = useStore();
  const [bagOpen, setBagOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [announcement, setAnnouncement] = useState("A softer kind of style — now 15% off your first order");
  useEffect(() => {
    try { const saved = JSON.parse(localStorage.getItem("wishe-settings") || "{}") as { announcement?: string }; if (saved.announcement) setAnnouncement(saved.announcement); } catch { /* Use the boutique default announcement. */ }
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) void fetch("/api/settings").then((response) => response.ok ? response.json() : null).then((result) => {
      const remote = result?.settings as Record<string, unknown> | undefined;
      if (!remote) return;
      const current = JSON.parse(localStorage.getItem("wishe-settings") || "{}") as Record<string, unknown>;
      const next = { ...current, ...(remote.whatsapp ? { whatsapp: String(remote.whatsapp) } : {}), ...(remote.announcement ? { announcement: String(remote.announcement) } : {}) };
      localStorage.setItem("wishe-settings", JSON.stringify(next));
      if (typeof next.announcement === "string") setAnnouncement(next.announcement);
    }).catch(() => { /* Keep locally cached store settings. */ });
  }, []);
  const results = query.trim() ? products.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()) || p.category.toLowerCase().includes(query.toLowerCase())).slice(0, 4) : [];
  const count = cart.reduce((total, item) => total + item.quantity, 0);

  return <>
    <div className="announcement"><span>GOOD THINGS, A LITTLE CLOSER</span><span className="announcement-center">{announcement}</span><a href="#new-arrivals">SHOP THE EDIT <ArrowRight size={12} /></a></div>
    <header className="site-header">
      <button className="icon-button mobile-menu" aria-label="Open menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
      <nav className={`main-nav ${menuOpen ? "is-open" : ""}`} aria-label="Main navigation">
        <Link href="/">Home</Link><Link href="/shop">Shop</Link><Link href="/#new-arrivals">New arrivals</Link><Link href="/#categories">Categories</Link><Link href="/#our-story">Our story</Link>
      </nav>
      <Link className="brand-mark" href="/" aria-label="Wishe Closet home"><span>WISHE</span><i>CLOSET</i><small>MADE FOR YOUR MOMENTS</small></Link>
      <div className="header-actions">
        <button className="icon-button search-action" aria-label="Search products" onClick={() => setSearchOpen(!searchOpen)}><Search /></button>
        <Link className="icon-button wishlist-action" href="/shop?view=wishlist" aria-label="Wishlist"><Heart />{wishlist.length > 0 && <b className="icon-count">{wishlist.length}</b>}</Link>
        <Link className="icon-button account-action" href="/account" aria-label="Your account"><span className="account-initial">W</span></Link>
        <button onClick={() => setBagOpen(true)} className="icon-button bag-action" aria-label={`Shopping bag, ${count} items`}><ShoppingBag />{count > 0 && <b className="icon-count">{count}</b>}</button>
      </div>
    </header>
    <AnimatePresence>{searchOpen && <motion.div className="search-panel" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}><div className="search-field"><Search size={18} /><input autoFocus placeholder="Search for something lovely…" value={query} onChange={(e) => setQuery(e.target.value)} /><button className="icon-button" onClick={() => { setSearchOpen(false); setQuery(""); }} aria-label="Close search"><X size={18} /></button></div>{results.length > 0 && <div className="search-results">{results.map((product) => <Link key={product.id} href={`/product/${product.id}`} onClick={() => setSearchOpen(false)}><Image src={product.image} alt="" width={44} height={54} /><span>{product.name}<small>{inr(product.price)}</small></span><ArrowUpRight size={16} /></Link>)}</div>}{query && results.length === 0 && <p className="search-empty">No little loves found for “{query}”.</p>}</motion.div>}</AnimatePresence>
    <AnimatePresence>{bagOpen && <CartDrawer onClose={() => setBagOpen(false)} />}</AnimatePresence>
  </>;
}

export function Footer() {
  return <footer className="footer">
    <div className="footer-main">
      <div className="footer-brand"><Link className="brand-mark brand-mark-footer" href="/"><span>WISHE</span><i>CLOSET</i></Link><p>Thoughtful pieces for the way you feel.<br />Made with love, worn your way.</p><a className="footer-social" href="https://instagram.com" target="_blank" rel="noreferrer"><Instagram size={16} /> Come say hello</a></div>
      <div className="footer-col"><h4>A LITTLE WISHE</h4><Link href="/#our-story">Our story</Link><Link href="/shop">The collection</Link><Link href="/#newsletter">Journal & notes</Link><Link href="/admin">Studio login</Link></div>
      <div className="footer-col"><h4>HERE TO HELP</h4><a href="mailto:hello@wishecloset.com">Contact us</a><Link href="/policies">Shipping & returns</Link><Link href="/policies">FAQs</Link><a href={`https://wa.me/${getWhatsAppNumber()}`} target="_blank" rel="noreferrer">WhatsApp us</a></div>
      <div className="footer-note"><span>THE WISHE LETTER</span><p>A little note from us, now and then. Never too much.</p><Link href="/#newsletter">Sign me up <ArrowRight size={14} /></Link></div>
    </div>
    <div className="footer-bottom"><span>© 2026 WISHE CLOSET. MADE WITH A LITTLE EXTRA LOVE.</span><span>INDIA · ₹ INR</span><span>PRIVACY &nbsp; · &nbsp; TERMS</span></div>
  </footer>;
}

function ProductCard({ product, onQuickView }: { product: Product; onQuickView: (product: Product) => void }) {
  const { wishlist, toggleWishlist, addToCart } = useStore();
  const [added, setAdded] = useState(false);
  const firstInStock = product.sizes.find((size) => size.stock > 0);
  const discount = product.compareAt ? Math.round((1 - product.price / product.compareAt) * 100) : 0;
  const add = () => {
    if (!firstInStock) return;
    addToCart({ productId: product.id, size: firstInStock.size, color: product.colors[0] ?? "Default", quantity: 1 });
    setAdded(true); window.setTimeout(() => setAdded(false), 1700);
  };
  return <article className="product-card">
    <div className="product-image-wrap"><Link href={`/product/${product.id}`} className="product-image-link" aria-label={`View ${product.name}`}><Image src={product.image} alt={product.name} fill sizes="(max-width: 640px) 48vw, (max-width: 1024px) 31vw, 23vw" className="product-image" /></Link>
      <div className="product-labels">{product.isNew && <span className="label-new">JUST IN</span>}{discount > 0 && <span className="label-sale">-{discount}%</span>}{!product.isNew && product.isBestseller && <span className="label-best">LOVED</span>}</div>
      <button className={`wish-button ${wishlist.includes(product.id) ? "is-active" : ""}`} onClick={() => toggleWishlist(product.id)} aria-label={wishlist.includes(product.id) ? "Remove from wishlist" : "Add to wishlist"}><Heart size={17} fill={wishlist.includes(product.id) ? "currentColor" : "none"} /></button>
      <div className="product-hover-actions"><button onClick={() => onQuickView(product)}>Quick view</button><button onClick={add} disabled={!firstInStock}>{added ? <><Check size={14} /> Added to bag</> : <><Plus size={14} /> Quick add</>}</button></div>
    </div>
    <div className="product-info"><div className="product-name-line"><Link href={`/product/${product.id}`}>{product.name}</Link><span className="product-colors" aria-label={`${product.colors.length} colors`}>{product.colors.slice(0, 3).map((color) => <i key={color} title={color} className={`swatch swatch-${color.toLowerCase().replaceAll(" ", "-")}`} />)}</span></div><p>{product.category}</p><div className="product-price"><strong>{inr(product.price)}</strong>{product.compareAt && <del>{inr(product.compareAt)}</del>}</div>
    </div>
  </article>;
}

function QuickView({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { addToCart } = useStore();
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [notice, setNotice] = useState("");
  if (!product) return null;
  const add = () => {
    if (!size) { setNotice("Please choose your size first."); return; }
    if (!color) { setNotice("Please choose a colour first."); return; }
    addToCart({ productId: product.id, size, color, quantity: 1 }); setNotice("A little love added to your bag!");
  };
  return <div className="modal-backdrop" onClick={onClose}><motion.div className="quick-modal" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 18 }} onClick={(event) => event.stopPropagation()}><button className="modal-close icon-button" onClick={onClose} aria-label="Close"><X /></button><div className="quick-image"><Image src={product.image} alt={product.name} fill sizes="(max-width: 720px) 90vw, 40vw" /></div><div className="quick-details"><span className="eyebrow">A WISHE LITTLE FIND</span><h2>{product.name}</h2><div className="product-price"><strong>{inr(product.price)}</strong>{product.compareAt && <del>{inr(product.compareAt)}</del>}</div><p className="quick-description">{product.description}</p><label className="selector-label">COLOUR <span>{color || "Choose one"}</span></label><div className="color-options">{product.colors.map((item) => <button key={item} className={`color-pill ${color === item ? "selected" : ""}`} onClick={() => setColor(item)}>{item}</button>)}</div><label className="selector-label">SIZE <a href="#size-guide">Size guide</a></label><div className="size-options">{product.sizes.map((item) => <button key={item.size} disabled={item.stock < 1} className={size === item.size ? "selected" : ""} onClick={() => setSize(item.size)}>{item.size}</button>)}</div>{notice && <p className="form-notice">{notice}</p>}<button className="button button-dark full-button" onClick={add}><ShoppingBag size={16} /> ADD TO BAG — {inr(product.price)}</button><Link className="text-link" href={`/product/${product.id}`} onClick={onClose}>View all the details <ArrowRight size={14} /></Link></div></motion.div></div>;
}

function CartDrawer({ onClose }: { onClose: () => void }) {
  const { cart, products, setQuantity, removeFromCart } = useStore();
  const [customer, setCustomer] = useState({ name: "", phone: "", address: "" });
  const [error, setError] = useState("");
  const lines = cart.map((line) => ({ ...line, product: products.find((item) => item.id === line.productId) })).filter((line) => line.product);
  const total = lines.reduce((sum, line) => sum + line.product!.price * line.quantity, 0);
  const checkout = (event: FormEvent) => {
    event.preventDefault();
    if (!lines.length) { setError("Your bag is waiting for a little love."); return; }
    const unavailable = lines.find((line) => (line.product!.sizes.find((size) => size.size === line.size)?.stock ?? 0) < line.quantity);
    if (unavailable) { setError(`${unavailable.product!.name} in size ${unavailable.size} is no longer available in that quantity.`); return; }
    if (!customer.name.trim() || !customer.phone.trim() || !customer.address.trim()) { setError("Please add your name, phone and delivery address."); return; }
    const items = lines.map((line) => `${line.product!.name} (${line.product!.sku})\nSize: ${line.size} · Colour: ${line.color}\nQty: ${line.quantity} × ${inr(line.product!.price)} = ${inr(line.quantity * line.product!.price)}\nProduct: ${typeof window !== "undefined" ? `${window.location.origin}/product/${line.productId}` : `/product/${line.productId}`}\nImage: ${line.product!.image}`).join("\n\n");
    const message = `Hello WISHE CLOSET! 👋\n\nI would love to place an order.\n\n${items}\n\nSubtotal: ${inr(total)}\n\nName: ${customer.name}\nPhone: ${customer.phone}\nDelivery address: ${customer.address}\n\nPlease confirm availability and delivery details. Thank you!`;
    window.open(`https://wa.me/${getWhatsAppNumber()}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };
  return <div className="drawer-backdrop" onClick={onClose}><motion.aside className="cart-drawer" id="bag" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "tween", duration: .28 }} onClick={(event) => event.stopPropagation()}><div className="drawer-heading"><div><span className="eyebrow">YOUR LITTLE FINDS</span><h2>Your bag <span>({cart.reduce((sum, item) => sum + item.quantity, 0)})</span></h2></div><button className="icon-button" onClick={onClose} aria-label="Close bag"><X /></button></div>{lines.length === 0 ? <div className="empty-bag"><ShoppingBag size={30} /><h3>Your bag is taking a little breather.</h3><p>Let’s find something that feels like you.</p><button className="button button-dark" onClick={onClose}>EXPLORE THE COLLECTION</button></div> : <><div className="cart-lines">{lines.map((line) => <div className="cart-line" key={`${line.productId}-${line.size}`}><Link href={`/product/${line.productId}`} onClick={onClose} className="cart-thumb"><Image src={line.product!.image} alt={line.product!.name} fill sizes="84px" /></Link><div className="cart-line-info"><Link href={`/product/${line.productId}`} onClick={onClose}>{line.product!.name}</Link><span>{line.color} · {line.size}</span><strong>{inr(line.product!.price)}</strong><div className="quantity-control"><button onClick={() => line.quantity > 1 ? setQuantity(line.productId, line.size, line.quantity - 1) : removeFromCart(line.productId, line.size)} aria-label="Decrease quantity"><Minus size={13} /></button><span>{line.quantity}</span><button onClick={() => setQuantity(line.productId, line.size, Math.min(line.quantity + 1, line.product!.sizes.find((s) => s.size === line.size)?.stock ?? line.quantity))} aria-label="Increase quantity"><Plus size={13} /></button><button className="remove-line" onClick={() => removeFromCart(line.productId, line.size)}>Remove</button></div></div></div>)}</div><form className="checkout-form" onSubmit={checkout}><div className="cart-subtotal"><span>Subtotal</span><strong>{inr(total)}</strong></div><p>Shipping is calculated with our team after you order.</p><input required aria-label="Your name" placeholder="Your name" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} /><input required aria-label="Phone number" placeholder="Phone number with country code" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} /><textarea required aria-label="Delivery address" placeholder="Delivery address" rows={2} value={customer.address} onChange={(e) => setCustomer({ ...customer, address: e.target.value })} />{error && <span className="form-notice">{error}</span>}<button className="button button-dark full-button" type="submit"><span>ORDER VIA WHATSAPP</span><ArrowRight size={16} /></button><small className="checkout-caption">No payment just yet — we’ll confirm the details with you on WhatsApp.</small></form></>}</motion.aside></div>;
}

export function Storefront({ mode = "home", initialCategory = "", initialView = "all" }: { mode?: "home" | "shop"; initialCategory?: string; initialView?: "all" | "wishlist" }) {
  const { products, cart } = useStore();
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState("featured");
  const [priceMax, setPriceMax] = useState(5000);
  const [selectedSize, setSelectedSize] = useState("");
  const [view, setView] = useState<"all" | "wishlist">(initialView);
  const [quickProduct, setQuickProduct] = useState<Product | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [categoryCards, setCategoryCards] = useState(seedCategories);
  const store = useStore();
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("wishe-categories") || "[]") as string[];
      if (saved.length) setCategoryCards(saved.map((name, index) => ({ name, image: seedCategories.find((item) => item.name === name)?.image ?? seedCategories[index % seedCategories.length].image, note: "A little something lovely" })));
    } catch { /* Use the sample categories. */ }
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) void fetch("/api/categories").then((response) => response.ok ? response.json() : null).then((result) => {
      if (!result?.categories?.length) return;
      setCategoryCards(result.categories.map((item: { name: string; image_url?: string | null }, index: number) => ({ name: item.name, image: item.image_url ?? seedCategories.find((category) => category.name === item.name)?.image ?? seedCategories[index % seedCategories.length].image, note: "A little something lovely" })));
    }).catch(() => { /* Keep locally cached category cards. */ });
  }, []);
  useEffect(() => {
    if (!subscribed || !email) return;
    try {
      const saved = JSON.parse(localStorage.getItem("wishe-newsletter") || "[]") as string[];
      if (!saved.includes(email.toLowerCase())) localStorage.setItem("wishe-newsletter", JSON.stringify([...saved, email.toLowerCase()]));
    } catch { /* Newsletter form remains usable if browser storage is unavailable. */ }
  }, [subscribed, email]);
  const isShop = mode === "shop";
  const allSorted = useMemo(() => {
    const filtered = products.filter((p) => (!category || p.category === category) && p.price <= priceMax && (!selectedSize || p.sizes.some((s) => s.size === selectedSize && s.stock > 0)) && (view !== "wishlist" || store.wishlist.includes(p.id)));
    if (sort === "newest") filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (sort === "price-low") filtered.sort((a, b) => a.price - b.price);
    if (sort === "price-high") filtered.sort((a, b) => b.price - a.price);
    if (sort === "discount") filtered.sort((a, b) => ((b.compareAt ?? b.price) - b.price) / (b.compareAt ?? b.price) - ((a.compareAt ?? a.price) - a.price) / (a.compareAt ?? a.price));
    return filtered;
  }, [products, category, priceMax, selectedSize, sort, view, store.wishlist]);
  const visible = isShop ? allSorted : products.filter((product) => product.isNew).slice(0, 4);
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 2400); };

  return <>
    <Header />
    {isShop ? <main className="shop-page"><div className="shop-hero"><div className="shop-breadcrumb"><Link href="/">HOME</Link><span>/</span><span>THE COLLECTION</span></div><span className="eyebrow">A LITTLE SOMETHING FOR EVERY DAY</span><h1>The collection<span>.</span></h1><p>Thoughtful pieces, made for however you feel.</p><div className="shop-hero-line" /></div><div className="shop-layout"><aside className="shop-filters"><h3>Find your fit</h3><label className="filter-label">CATEGORY</label><button className={!category ? "filter-choice active" : "filter-choice"} onClick={() => setCategory("")}>Everything <span>{products.length}</span></button>{[...new Set(products.map((p) => p.category))].map((item) => <button key={item} className={category === item ? "filter-choice active" : "filter-choice"} onClick={() => setCategory(item)}>{item}</button>)}<label className="filter-label filter-gap">SIZE</label><div className="filter-size-list">{["XS", "S", "M", "L", "XL", "XXL", "ONE SIZE"].map((size) => <button key={size} className={selectedSize === size ? "selected" : ""} onClick={() => setSelectedSize(selectedSize === size ? "" : size)}>{size}</button>)}</div><label className="filter-label filter-gap" htmlFor="price-filter">PRICE UP TO <span>{inr(priceMax)}</span></label><input id="price-filter" className="price-range" type="range" min="500" max="5000" step="100" value={priceMax} onChange={(e) => setPriceMax(Number(e.target.value))} /><label className="filter-label filter-gap">SHOW ME</label><button className={view === "wishlist" ? "filter-choice active" : "filter-choice"} onClick={() => setView(view === "wishlist" ? "all" : "wishlist")}>♡ My wishlist</button></aside><section className="shop-results"><div className="shop-toolbar"><span>{allSorted.length} lovely {allSorted.length === 1 ? "thing" : "things"}</span><select aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value)}><option value="featured">Sort: featured</option><option value="newest">Newest first</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="discount">Biggest discount</option></select></div>{allSorted.length ? <div className="product-grid">{allSorted.map((product) => <ProductCard key={product.id} product={product} onQuickView={setQuickProduct} />)}</div> : <div className="empty-results"><Sparkles /><h3>Nothing here just yet.</h3><p>Try a different size or let go of a filter.</p><button className="text-link" onClick={() => { setCategory(""); setSelectedSize(""); setView("all"); setPriceMax(5000); }}>Clear all filters <ArrowRight size={14} /></button></div>}</section></div></main> : <main>
      <section className="hero-section"><div className="hero-photo"><Image src="https://images.unsplash.com/photo-1539008835657-9e8e9680c956?auto=format&fit=crop&w=1900&q=90" alt="A woman wearing a soft floral summer dress" fill priority sizes="100vw" /></div><div className="hero-wash" /><div className="hero-copy"><span className="hero-kicker"><i /> THE SPRING / SUMMER EDIT <i /></span><h1>Feel like<br /><em>yourself.</em></h1><p>Clothes for the little moments<br />that turn into everything.</p><div className="hero-buttons"><Link href="/shop" className="button button-dark">SHOP THE COLLECTION <ArrowRight size={15} /></Link><a href="#our-story" className="hero-text-link">A note from us <ArrowDown size={14} /></a></div></div><div className="hero-aside">MADE FOR YOUR MOMENTS · MADE FOR YOUR MOMENTS ·</div><div className="hero-index"><span>01</span><i /> 03</div></section>
      <div className="marquee-strip"><span>MADE FOR YOUR MOMENTS <i>✳</i> A LITTLE MORE YOU <i>✳</i> DRESSED IN JOY <i>✳</i> MADE FOR YOUR MOMENTS <i>✳</i> A LITTLE MORE YOU <i>✳</i></span></div>
      <section className="category-section section-pad" id="categories"><div className="section-heading"><div><span className="eyebrow">FIND YOUR FEELING</span><h2>A little world of <em>lovely.</em></h2></div><Link className="text-link" href="/shop">EXPLORE EVERYTHING <ArrowRight size={14} /></Link></div><div className="category-grid">{categoryCards.slice(0, 8).map((item, index) => <button key={item.name} className={`category-card category-card-${index + 1}`} onClick={() => { window.location.href = `/shop?category=${encodeURIComponent(item.name)}`; }}><Image src={item.image} alt={`${item.name} collection`} fill sizes="(max-width: 700px) 45vw, 25vw" /><span className="category-number">{String(index + 1).padStart(2, "0")}</span><span className="category-meta"><span><b>{item.name}</b><small>{item.note}</small></span><i><ArrowUpRight size={17} /></i></span></button>)}</div></section>
      <section className="arrival-section section-pad" id="new-arrivals"><div className="section-heading"><div><span className="eyebrow">FRESH FROM THE STUDIO</span><h2>New little <em>loves.</em></h2></div><Link className="text-link" href="/shop">MEET THEM ALL <ArrowRight size={14} /></Link></div><div className="product-grid">{visible.map((product) => <ProductCard key={product.id} product={product} onQuickView={setQuickProduct} />)}</div><Link href="/shop" className="button button-outline center-button">SEE THE WHOLE COLLECTION <ArrowRight size={15} /></Link></section>
      <section className="story-banner" id="our-story"><div className="story-image"><Image src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1100&q=85" alt="A sunlit fashion moment" fill sizes="(max-width: 700px) 100vw, 50vw" /></div><div className="story-copy"><span className="eyebrow">A NOTE FROM THE STUDIO</span><h2>Less getting dressed.<br /><em>More feeling like you.</em></h2><p>We believe the best outfit is the one you forget you’re wearing — because you’re too busy being exactly who you are. Wishe is a small love letter to that feeling.</p><Link className="text-link" href="/shop">GET TO KNOW US <ArrowRight size={14} /></Link><span className="story-scribble">with love, W</span></div></section>
      <section className="best-section section-pad"><div className="section-heading"><div><span className="eyebrow">THE ONES YOU KEEP COMING BACK TO</span><h2>Already <em>loved.</em></h2></div><Link className="text-link" href="/shop">SHOP BESTSELLERS <ArrowRight size={14} /></Link></div><div className="product-grid">{products.filter((product) => product.isBestseller).slice(0, 4).map((product) => <ProductCard key={product.id} product={product} onQuickView={setQuickProduct} />)}</div></section>
      <section className="offer-band"><div><span className="eyebrow">A LITTLE WELCOME GIFT</span><h2>Good things, <em>a little closer.</em></h2><p>Take 15% off your first order. Just a little something from us to you.</p><Link href="/shop" className="button button-light">FIND YOUR FIRST WISHE <ArrowRight size={15} /></Link></div><span className="offer-stamp">A LITTLE<br />LOVE NOTE<br /><b>15% OFF</b></span></section>
      <section className="testimonial-section section-pad"><span className="eyebrow">KIND WORDS, FROM LOVELY PEOPLE</span><div className="quote-mark">“</div><blockquote>Every single piece feels like it was made for me. I wore the Noor kurta all day and forgot I had plans after — that’s how comfortable it is.</blockquote><div className="quote-author"><span className="avatar">A</span><span><b>Ananya R.</b><small>Verified Wishe woman · Bengaluru</small></span><span className="stars">★★★★★</span></div><div className="quote-dots"><i className="active" /><i /><i /></div></section>
      <section className="insta-section"><div className="insta-head"><span className="eyebrow">LIFE LATELY, THROUGH YOUR EYES</span><a href="https://instagram.com" target="_blank" rel="noreferrer">@WISHECLOSET <ArrowUpRight size={14} /></a></div><div className="insta-grid">{["photo-1539008835657-9e8e9680c956", "photo-1529139574466-a303027c1d8b", "photo-1483985988355-763728e1935b", "photo-1515886657613-9f3515b0c78f", "photo-1485230895905-ec40ba36b9bc", "photo-1566174053879-31528523f8ae"].map((id, i) => <a href="https://instagram.com" target="_blank" rel="noreferrer" className="insta-tile" key={id}><Image src={`https://images.unsplash.com/${id}?auto=format&fit=crop&w=500&q=80`} alt={`WISHE CLOSET community style ${i + 1}`} fill sizes="16vw" /><span><Instagram size={18} /></span></a>)}</div></section>
      <section className="newsletter-section" id="newsletter"><div className="newsletter-flower">✳</div><span className="eyebrow">A LETTER, NOT A NEWSLETTER</span><h2>A little note from <em>us to you.</em></h2><p>First dibs, small joys, and a 15% thank-you for joining us.</p><form className="newsletter-form" onSubmit={(event) => { event.preventDefault(); if (email.includes("@")) { setSubscribed(true); notify("You’re on the list. We’re glad you’re here!"); } }}><input type="email" required placeholder="Your email address" value={email} onChange={(event) => setEmail(event.target.value)} aria-label="Email address" /><button type="submit">{subscribed ? "YOU’RE ON THE LIST ✓" : "COUNT ME IN"} <ArrowRight size={14} /></button></form><small>Only the lovely things. Unsubscribe whenever.</small></section>
    </main>}
    <Footer />
    <button className="floating-whatsapp" aria-label="Contact us on WhatsApp" onClick={() => window.open(`https://wa.me/${getWhatsAppNumber()}?text=${encodeURIComponent("Hello WISHE CLOSET! I would love some help with an order.")}`, "_blank", "noopener,noreferrer")}><span className="whatsapp-dot">◉</span><span>NEED A HAND?</span></button>
    <button className="floating-bag" onClick={() => setBagOpen(true)} aria-label={`Open bag, ${cart.reduce((n, item) => n + item.quantity, 0)} items`}><ShoppingBag size={18} /><span>BAG</span>{cart.length > 0 && <b>{cart.reduce((n, item) => n + item.quantity, 0)}</b>}</button>
    <AnimatePresence>{quickProduct && <QuickView product={quickProduct} onClose={() => setQuickProduct(null)} />}{bagOpen && <CartDrawer onClose={() => setBagOpen(false)} />}{toast && <motion.div className="toast-message" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 15 }}><Check size={16} />{toast}</motion.div>}</AnimatePresence>
  </>;
}