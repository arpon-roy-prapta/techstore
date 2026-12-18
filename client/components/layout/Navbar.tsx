"use client";

// Top navigation bar: logo, search, categories menu, messages, cart and account menu.
// On small screens the menus move into a slide-down panel (hamburger button).
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Cpu, LayoutGrid, LogOut, Menu, MessageCircle, ShoppingCart, User as UserIcon, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/context/ChatContext";
import { messagesHref } from "@/lib/chat";
import { api } from "@/lib/api";
import type { Category } from "@/lib/types";
import { accountLinks } from "./navLinks";
import { useClickOutside } from "./useClickOutside";
import SearchBox from "./SearchBox";

// ---------------- Search ----------------
// The search box reads ?q= from the URL, so it needs a Suspense boundary.
function SearchBar({ onSearch }: { onSearch?: () => void }) {
  return (
    <Suspense fallback={<div className="h-9 w-full rounded-full border border-zinc-300 bg-zinc-50" />}>
      <SearchBox onSearch={onSearch} />
    </Suspense>
  );
}

// ---------------- Categories dropdown (desktop) ----------------
function CategoriesMenu({ categories }: { categories: Category[] }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useClickOutside<HTMLDivElement>(open, close);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
      >
        <LayoutGrid className="h-4 w-4" /> Categories <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-[560px] columns-2 gap-x-6 rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl">
          {categories.map((cat) => (
            <div key={cat.id} className="mb-3 break-inside-avoid">
              <Link href={`/products?category=${cat.slug}`} onClick={close} className="text-sm font-semibold text-zinc-900 hover:text-blue-600">
                {cat.name}
              </Link>
              {cat.children.length > 0 && (
                <ul className="mt-1 space-y-0.5">
                  {cat.children.map((child) => (
                    <li key={child.id}>
                      <Link href={`/products?category=${child.slug}`} onClick={close} className="text-sm text-zinc-500 hover:text-blue-600">
                        {child.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------- Account dropdown (desktop) ----------------
function AccountMenu() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useClickOutside<HTMLDivElement>(open, close);

  if (loading) return <div className="h-9 w-24 animate-pulse rounded-lg bg-zinc-100" />;

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100">
          Log in
        </Link>
        <Link href="/register" className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700">
          Sign up
        </Link>
      </div>
    );
  }

  async function handleLogout() {
    close();
    await logout();
    router.push("/");
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <span className="max-w-[120px] truncate">{user.name.split(" ")[0]}</span>
        <ChevronDown className="h-4 w-4" />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-zinc-200 bg-white py-2 shadow-xl">
          <div className="border-b border-zinc-100 px-4 pb-2">
            <p className="truncate text-sm font-semibold text-zinc-900">{user.name}</p>
            <p className="truncate text-xs text-zinc-500">{user.email}</p>
            <p className="mt-1 text-xs font-medium text-blue-600">{user.role.charAt(0) + user.role.slice(1).toLowerCase()}</p>
          </div>
          {accountLinks(user).map((link) => (
            <Link key={link.href} href={link.href} onClick={close} className="block px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50">
              {link.label}
            </Link>
          ))}
          <button onClick={handleLogout} className="flex w-full items-center gap-2 border-t border-zinc-100 px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50">
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

// ---------------- Cart icon with count ----------------
function CartButton() {
  const { user, cartCount } = useAuth();
  if (user?.role === "ADMIN") return null; // admins don't shop
  return (
    <Link href="/cart" aria-label={`Cart, ${cartCount} items`} className="relative rounded-lg p-2 text-zinc-700 hover:bg-zinc-100">
      <ShoppingCart className="h-5 w-5" />
      {cartCount > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[11px] font-bold text-white">
          {cartCount > 99 ? "99+" : cartCount}
        </span>
      )}
    </Link>
  );
}

// ---------------- Messages icon with unread count ----------------
// The count updates live: ChatContext refreshes it when a message arrives or is read.
function MessagesButton() {
  const { user } = useAuth();
  const { unread } = useChat();
  if (!user) return null;
  return (
    <Link
      href={messagesHref(user.role)}
      aria-label={`Messages, ${unread} unread`}
      className="relative rounded-lg p-2 text-zinc-700 hover:bg-zinc-100"
    >
      <MessageCircle className="h-5 w-5" />
      {unread > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}

// ---------------- Mobile menu panel ----------------
function MobileMenu({ categories, onClose }: { categories: Category[]; onClose: () => void }) {
  const { user, logout } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    onClose();
    await logout();
    router.push("/");
  }

  return (
    <div className="border-t border-zinc-200 bg-white px-4 pb-6 pt-4 lg:hidden">
      {user && (
        <div className="mb-4 flex items-center gap-3">
          <UserIcon className="h-9 w-9 rounded-full bg-blue-50 p-2 text-blue-600" />
          <div>
            <p className="text-sm font-semibold text-zinc-900">{user.name}</p>
            <p className="text-xs text-zinc-500">{user.email}</p>
          </div>
        </div>
      )}
      <nav className="grid gap-1">
        {accountLinks(user).map((link) => (
          <Link key={link.href} href={link.href} onClick={onClose} className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-100">
            {link.label}
          </Link>
        ))}
        {user && (
          <button onClick={handleLogout} className="rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50">
            Log out
          </button>
        )}
      </nav>
      <p className="mb-2 mt-5 px-3 text-xs font-semibold uppercase tracking-wide text-zinc-400">Categories</p>
      <nav className="grid grid-cols-2 gap-1">
        {categories.map((cat) => (
          <Link key={cat.id} href={`/products?category=${cat.slug}`} onClick={onClose} className="rounded-lg px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-100">
            {cat.name}
          </Link>
        ))}
      </nav>
    </div>
  );
}

// ---------------- The navbar itself ----------------
export default function Navbar() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  // Load the categories once for the menus
  useEffect(() => {
    api<{ categories: Category[] }>("/categories")
      .then((data) => setCategories(data.categories))
      .catch(() => setCategories([])); // the menu just stays empty if the API is down
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2" onClick={closeMobile}>
          <Cpu className="h-7 w-7 text-blue-600" />
          <span className="text-lg font-bold tracking-tight text-zinc-900">TechStore</span>
        </Link>

        <div className="hidden lg:block">
          <CategoriesMenu categories={categories} />
        </div>

        <div className="mx-2 hidden flex-1 md:block">
          <SearchBar />
        </div>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <MessagesButton />
          <CartButton />
          <div className="hidden lg:block">
            <AccountMenu />
          </div>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="rounded-lg p-2 text-zinc-700 hover:bg-zinc-100 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* On phones the search bar gets its own row */}
      <div className="px-4 pb-3 md:hidden">
        <SearchBar onSearch={closeMobile} />
      </div>

      {mobileOpen && <MobileMenu categories={categories} onClose={closeMobile} />}
    </header>
  );
}
