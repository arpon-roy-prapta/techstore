// The account menu links for each role, used by the desktop dropdown and
// the mobile menu so both always show the same links.
import type { User } from "@/lib/types";

export type NavLink = { href: string; label: string };

export function accountLinks(user: User | null): NavLink[] {
  if (!user) {
    return [
      { href: "/login", label: "Log in" },
      { href: "/register", label: "Create account" },
    ];
  }

  if (user.role === "ADMIN") {
    return [
      { href: "/admin", label: "Admin dashboard" },
      { href: "/admin/orders", label: "All orders" },
      { href: "/admin/messages", label: "Support inbox" },
      { href: "/admin/sellers", label: "Seller approvals" },
      { href: "/admin/users", label: "Users" },
      { href: "/admin/catalog", label: "Categories & brands" },
      { href: "/account", label: "My profile" },
    ];
  }

  if (user.role === "SELLER") {
    return [
      { href: "/seller", label: "Seller dashboard" },
      { href: "/seller/products", label: "My products" },
      { href: "/seller/stock", label: "Stock" },
      { href: "/seller/orders", label: "Shop orders" },
      { href: "/seller/messages", label: "Messages" },
      { href: "/orders", label: "My orders" },
      { href: "/wishlist", label: "Wishlist" },
      { href: "/account", label: "My profile" },
    ];
  }

  // Customer
  const links: NavLink[] = [
    { href: "/account", label: "My profile" },
    { href: "/orders", label: "My orders" },
    { href: "/messages", label: "Messages" },
    { href: "/wishlist", label: "Wishlist" },
  ];
  const status = user.sellerProfile?.status;
  if (status === "PENDING") links.push({ href: "/account/become-seller", label: "Seller application (pending)" });
  else links.push({ href: "/account/become-seller", label: "Become a seller" });
  return links;
}
