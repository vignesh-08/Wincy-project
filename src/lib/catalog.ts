export type SizeStock = { size: string; stock: number };

export type Product = {
  id: string;
  sku: string;
  name: string;
  category: string;
  price: number;
  compareAt?: number;
  image: string;
  images: string[];
  description: string;
  colors: string[];
  sizes: SizeStock[];
  isNew?: boolean;
  isBestseller?: boolean;
  fabric: string;
  createdAt: string;
};

const photo = (id: string, width = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

export const seedProducts: Product[] = [
  { id: "wc101", sku: "WC101", name: "The Sunday Bloom Dress", category: "Dresses", price: 1890, compareAt: 2490, image: photo("photo-1612336307429-8a898d10e223"), images: [photo("photo-1612336307429-8a898d10e223"), photo("photo-1539008835657-9e8e9680c956")], description: "A little sunshine, stitched into a dress. This breezy floral midi is made for slow mornings, spontaneous plans and everything in between.", colors: ["Rose", "Ivory"], sizes: [{ size: "XS", stock: 3 }, { size: "S", stock: 8 }, { size: "M", stock: 12 }, { size: "L", stock: 6 }, { size: "XL", stock: 2 }], isNew: true, isBestseller: true, fabric: "100% breathable cotton", createdAt: "2026-03-16" },
  { id: "wc102", sku: "WC102", name: "Petal Soft Co-ord Set", category: "Western Wear", price: 2290, image: photo("photo-1483985988355-763728e1935b"), images: [photo("photo-1483985988355-763728e1935b")], description: "An easy two-piece set with thoughtful details and a relaxed, flattering fit. Your one-and-done outfit for the days you want to feel put together.", colors: ["Blush", "Sand"], sizes: [{ size: "S", stock: 4 }, { size: "M", stock: 8 }, { size: "L", stock: 6 }, { size: "XL", stock: 4 }], isNew: true, fabric: "Cotton-linen blend", createdAt: "2026-03-14" },
  { id: "wc103", sku: "WC103", name: "Noor Embroidered Kurta", category: "Kurtis", price: 1590, compareAt: 1990, image: photo("photo-1610030469983-98e550d6193c"), images: [photo("photo-1610030469983-98e550d6193c")], description: "Delicate embroidery, a graceful silhouette, and the kind of comfort you will reach for again and again.", colors: ["Ivory", "Sage"], sizes: [{ size: "XS", stock: 2 }, { size: "S", stock: 7 }, { size: "M", stock: 9 }, { size: "L", stock: 5 }], isBestseller: true, fabric: "Cotton cambric", createdAt: "2026-02-26" },
  { id: "wc104", sku: "WC104", name: "Afterglow Satin Slip", category: "Party Wear", price: 2790, image: photo("photo-1566174053879-31528523f8ae"), images: [photo("photo-1566174053879-31528523f8ae")], description: "Soft satin with a liquid drape. Designed to make an entrance, and stay comfortable long after.", colors: ["Midnight", "Rosewood"], sizes: [{ size: "S", stock: 4 }, { size: "M", stock: 5 }, { size: "L", stock: 3 }], isNew: true, fabric: "Recycled satin", createdAt: "2026-03-12" },
  { id: "wc105", sku: "WC105", name: "Everyday Muse Shirt", category: "Tops", price: 1290, compareAt: 1690, image: photo("photo-1485230895905-ec40ba36b9bc"), images: [photo("photo-1485230895905-ec40ba36b9bc")], description: "The wardrobe essential that never feels ordinary. A relaxed button-up cut from soft, airy cotton.", colors: ["White", "Sky"], sizes: [{ size: "S", stock: 10 }, { size: "M", stock: 8 }, { size: "L", stock: 4 }, { size: "XL", stock: 2 }], isBestseller: true, fabric: "100% cotton poplin", createdAt: "2026-02-20" },
  { id: "wc106", sku: "WC106", name: "Gulabi Drape Saree", category: "Sarees", price: 3490, image: photo("photo-1617627143750-d86bc21e42bb"), images: [photo("photo-1617627143750-d86bc21e42bb")], description: "A modern heirloom in the making. This featherlight drape brings a soft, romantic touch to celebrations.", colors: ["Rose", "Gold"], sizes: [{ size: "ONE SIZE", stock: 6 }], isNew: true, fabric: "Art silk with woven border", createdAt: "2026-03-10" },
  { id: "wc107", sku: "WC107", name: "Weekend Ease Trousers", category: "Casual Wear", price: 1490, compareAt: 1890, image: photo("photo-1515886657613-9f3515b0c78f"), images: [photo("photo-1515886657613-9f3515b0c78f")], description: "An easy high-waisted trouser with just the right amount of structure. Made for wherever the day takes you.", colors: ["Oat", "Black"], sizes: [{ size: "XS", stock: 2 }, { size: "S", stock: 5 }, { size: "M", stock: 8 }, { size: "L", stock: 6 }], fabric: "Viscose twill", createdAt: "2026-02-12" },
  { id: "wc108", sku: "WC108", name: "Little Things Gold Hoops", category: "Accessories", price: 790, image: photo("photo-1535632066927-ab7c9ab60908"), images: [photo("photo-1535632066927-ab7c9ab60908")], description: "A softly sculptural finishing touch. Lightweight, versatile and made for everyday wear.", colors: ["Gold"], sizes: [{ size: "ONE SIZE", stock: 15 }], isNew: true, fabric: "18k gold-plated brass", createdAt: "2026-03-08" },
];

export const categories = [
  { name: "Dresses", image: photo("photo-1539008835657-9e8e9680c956", 650), note: "For every lovely plan" },
  { name: "Kurtis", image: photo("photo-1610030469983-98e550d6193c", 650), note: "A little everyday magic" },
  { name: "Tops", image: photo("photo-1485230895905-ec40ba36b9bc", 650), note: "Meet your new favourites" },
  { name: "Sarees", image: photo("photo-1617627143750-d86bc21e42bb", 650), note: "Tradition, softly reimagined" },
];

export const inr = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);