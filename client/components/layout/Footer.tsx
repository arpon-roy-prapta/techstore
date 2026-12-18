import Link from "next/link";
import { Cpu, Mail, MapPin, Phone } from "lucide-react";
import ApiStatus from "@/components/ApiStatus";

const shopLinks = [
  { href: "/products?category=phones", label: "Phones" },
  { href: "/products?category=laptops", label: "Laptops" },
  { href: "/products?category=gpus", label: "Graphics cards" },
  { href: "/products?category=accessories", label: "Accessories" },
];

const accountLinks = [
  { href: "/account", label: "My profile" },
  { href: "/orders", label: "Track my orders" },
  { href: "/cart", label: "Cart" },
  { href: "/account/become-seller", label: "Sell on TechStore" },
];

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-zinc-200 bg-white">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link href="/" className="flex items-center gap-2">
            <Cpu className="h-6 w-6 text-blue-600" />
            <span className="font-bold text-zinc-900">TechStore</span>
          </Link>
          <p className="mt-3 text-sm text-zinc-500">
            Phones, laptops and PC parts from trusted sellers, with a Smart PC Builder that checks compatibility for you.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-zinc-900">Shop</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {shopLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-zinc-500 hover:text-blue-600">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-zinc-900">Account</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {accountLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-zinc-500 hover:text-blue-600">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-zinc-900">Customer support</h3>
          <ul className="mt-3 space-y-2 text-sm text-zinc-500">
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4" /> 16xxx (10am to 8pm)
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4" /> support@techstore.test
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4" /> Dhaka, Bangladesh
            </li>
          </ul>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 border-t border-zinc-100 px-4 py-4 text-xs text-zinc-400 sm:flex-row">
        <span>© 2026 TechStore. A university project.</span>
        <ApiStatus />
      </div>
    </footer>
  );
}
