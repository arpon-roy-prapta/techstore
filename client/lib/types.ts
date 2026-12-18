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
