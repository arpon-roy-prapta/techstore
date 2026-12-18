"use client";

// Wrap a page's content to make it visible only to certain roles.
//
//   <RequireRole roles={["ADMIN"]}>...admin page...</RequireRole>
//
// proxy.ts already redirects most visitors before the page loads; this is
// the second check, in the browser, using the user data from the API.
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import type { Role, User } from "@/lib/types";
import { Spinner } from "./ui";

type Props = {
  roles?: Role[]; // leave out = any logged-in user
  children: (user: User) => React.ReactNode;
};

export default function RequireRole({ roles, children }: Props) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const allowed = !!user && (!roles || roles.includes(user.role));

  useEffect(() => {
    if (loading || allowed) return;
    router.replace(user ? "/" : `/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, allowed, user, router, pathname]);

  if (!allowed || !user) {
    return (
      <div className="flex flex-1 items-center justify-center py-24">
        <Spinner />
      </div>
    );
  }
  return <>{children(user)}</>;
}
