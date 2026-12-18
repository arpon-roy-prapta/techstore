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
  verified: boolean; // reviewer received this product in a delivered order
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
// ---- Seller area ----
export type FormField = {
  key: string;
  label: string;
  type: "number" | "text" | "boolean" | "select" | "multiselect";
  unit?: string;
  options?: string[];
  required?: boolean;
};

export type SellerCategoryOption = {
  id: string;
  label: string; // "Laptops › Gaming Laptops"
  rootSlug: string;
  pcSlot: string | null;
  specFields: FormField[];
  pcFields: FormField[];
};

export type SellerFormOptions = {
  categories: SellerCategoryOption[];
  brands: { id: string; name: string }[];
  lowStock: number;
};

export type SellerProductRow = {
  id: string;
  title: string;
  slug: string;
  model: string;
  isActive: boolean;
  updatedAt: string;
  category: string;
  brand: string;
  image: string | null;
  minPrice: number;
  maxPrice: number;
  variantCount: number;
  totalStock: number;
  lowStockVariants: number;
  outOfStockVariants: number;
};

// A product as the edit form loads it
export type SellerProduct = {
  id: string;
  slug: string;
  title: string;
  model: string;
  description: string;
  categoryId: string;
  brandId: string;
  warrantyMonths: number;
  isActive: boolean;
  specs: Record<string, string | number | boolean>;
  pc: Record<string, string | number | string[] | null>;
  variants: {
    id: string;
    color: string | null;
    storage: string | null;
    sku: string;
    price: number;
    discountPrice: number | null;
    stock: number;
  }[];
  images: { url: string; publicId: string | null }[];
};

export type StockRow = {
  id: string;
  sku: string;
  name: string;
  stock: number;
  price: number;
  productId: string;
  productTitle: string;
  image: string | null;
};

export type SellerDashboard = {
  stats: { products: number; active: number; hidden: number; lowStock: number; outOfStock: number };
  lowStockItems: { id: string; sku: string; name: string; stock: number; product: { id: string; title: string } }[];
};
// ---------------- Cart and wishlist ----------------

export type CartItem = {
  id: string;
  quantity: number;
  maxQuantity: number; // stock, capped at 10 per item
  available: boolean;
  problem: string | null; // e.g. "Only 2 left. Please lower the quantity."
  variant: { id: string; name: string; sku: string };
  product: { id: string; title: string; slug: string; image: string | null; seller: string };
  price: number;
  salePrice: number | null;
  lineTotal: number;
};

export type CartSummary = {
  itemCount: number;
  subtotal: number;
  discount: number;
  delivery: number;
  total: number;
  freeDeliveryAbove: number;
  amountForFreeDelivery: number;
};

export type Cart = { items: CartItem[]; summary: CartSummary; canCheckout: boolean };

export type WishlistItem = {
  id: string;
  title: string;
  slug: string;
  brand: string;
  image: string | null;
  price: number;
  salePrice: number | null;
  hasVariants: boolean;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  available: boolean;
};

// ---------------- Checkout ----------------

export type PaymentMethodKey = "CASH_ON_DELIVERY" | "MOCK_CARD" | "BKASH" | "NAGAD";

export type CheckoutOrder = {
  id: string;
  orderNumber: string;
  status: string;
  seller: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  transactionId: string | null;
  items: {
    id: string;
    title: string;
    variantName: string;
    sku: string;
    imageUrl: string | null;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
};

export type CheckoutSummary = {
  checkoutId: string;
  placedAt: string;
  method: PaymentMethodKey;
  paymentStatus: "PENDING" | "PAID" | "FAILED" | "REFUNDED";
  address: Omit<Address, "id" | "isDefault">;
  orders: CheckoutOrder[];
  total: number;
  shippingFee: number;
};

// ---------------- Orders ----------------

export type OrderStatus = "PENDING" | "CONFIRMED" | "PACKED" | "SHIPPED" | "DELIVERED" | "CANCELLED";

export type OrderRow = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
  seller: string;
  customer: string;
  paymentMethod: PaymentMethodKey | null;
  paymentStatus: string | null;
  items: { title: string; quantity: number; imageUrl: string | null }[];
  itemCount: number;
};

export type OrderList = {
  orders: OrderRow[];
  statusCounts: Partial<Record<OrderStatus, number>>;
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
};

export type OrderDetail = {
  id: string;
  orderNumber: string;
  checkoutId: string;
  status: OrderStatus;
  createdAt: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  seller: { storeName: string; phone: string | null };
  customer: { name: string; email?: string; phone?: string | null };
  address: Omit<Address, "id" | "isDefault">;
  payment: {
    method: PaymentMethodKey;
    status: "PENDING" | "PAID" | "FAILED" | "REFUNDED";
    transactionId: string | null;
    amount: number;
    paidAt: string | null;
  } | null;
  items: {
    id: string;
    title: string;
    variantName: string;
    sku: string;
    imageUrl: string | null;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
    productSlug: string | null;
  }[];
  history: { id: string; status: OrderStatus; note: string | null; createdAt: string; by: string | null }[];
  nextStatuses: OrderStatus[];
  canCancel: boolean;
};
