// Shapes of the data the API sends back. Kept in one place so every page agrees.

export type Role = "CUSTOMER" | "SELLER" | "ADMIN";
export type SellerStatus = "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";

export type User = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  avatarUrl: string | null;
  role: Role;
  createdAt: string;
  sellerProfile: { id: string; storeName: string; slug: string; status: SellerStatus } | null;
};

export type Address = {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string | null;
  postalCode: string;
  country: string;
  isDefault: boolean;
};

export type SellerApplication = {
  id: string;
  storeName: string;
  slug: string;
  phone: string | null;
  address: string | null;
  description: string | null;
  status: SellerStatus;
  approvedAt: string | null;
  createdAt: string;
  user?: { id: string; name: string; email: string };
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  children: { id: string; name: string; slug: string }[];
};

// ---------------- Catalog ----------------

// A product as shown in a grid card
export type ProductCard = {
  id: string;
  title: string;
  slug: string;
  brand: string;
  image: string | null;
  imageAlt: string;
  price: number; // regular price of the cheapest variant
  salePrice: number | null; // discounted price, if on sale
  discountPercent: number;
  rating: number;
  reviewCount: number;
  stock: number; // total of all variants
  hasVariants: boolean;
};

export type Pagination = { page: number; limit: number; total: number; totalPages: number };

export type FilterOption = { value: string; count: number };

export type SpecFilter = {
  key: string;
  label: string;
  type: "number" | "text" | "boolean";
  unit: string | null;
  options: FilterOption[];
};

// GET /api/products/filters
export type FilterOptions = {
  category: {
    name: string;
    slug: string;
    description: string | null;
    parent: { name: string; slug: string } | null;
    children: { id: string; name: string; slug: string }[];
  } | null;
  brands: { name: string; slug: string; count: number }[];
  price: { min: number; max: number };
  specs: SpecFilter[];
};

// ---- Product page ----
export type Variant = {
  id: string;
  name: string;
  color: string | null;
  storage: string | null;
  price: number;
  salePrice: number | null;
  stock: number;
  isDefault: boolean;
};

export type SpecRow = { key: string; label: string; value: string };

export type ProductDetail = {
  id: string;
  title: string;
  slug: string;
  model: string;
  description: string;
  warrantyMonths: number;
  rating: number;
  reviewCount: number;
  brand: { name: string; slug: string };
  category: { name: string; slug: string; parent: { name: string; slug: string } | null };
  seller: { storeName: string; slug: string };
  images: { id: string; url: string; altText: string | null }[];
  variants: Variant[];
  specs: SpecRow[];
};

export type ProductPageData = {
  product: ProductDetail;
  ratingBreakdown: { stars: number; count: number }[];
  related: ProductCard[];
};

export type Review = {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  createdAt: string;
  author: string;
};

// ---- Compare page ----
export type CompareData = {
  category: { name: string; slug: string };
  products: {
    id: string;
    slug: string;
    title: string;
    image: string | null;
    price: number;
    salePrice: number | null;
    hasVariants: boolean;
    rating: number;
    reviewCount: number;
    stock: number;
  }[];
  rows: { label: string; values: (string | null)[]; different: boolean }[];
};