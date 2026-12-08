"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { loadDB, currentUser } from "../lib/db";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/report", label: "Report a Leak" },
  { href: "/hash-vault", label: "Hash Vault" },
  { href: "/monitoring", label: "Monitoring" },
  { href: "/pricing", label: "Pricing" },
  { href: "/agency", label: "Agency" },
  { href: "/admin", label: "Admin" },
  { href: "/help", label: "Help" },
];

export default function Nav() {
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  useEffect(() => {
    const db = loadDB();
    setUser(currentUser(db));
    const onStorage = () => setUser(currentUser(loadDB()));
    window.addEventListener("hh-auth", onStorage);
    return () => window.removeEventListener("hh-auth", onStorage);
  }, [pathname]);
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" className="logo">Her<span>Honour</span></Link>
        <nav className="topnav">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={pathname === l.href ? "active" : ""}>{l.label}</Link>
          ))}
          {user ? (
            <Link href="/dashboard">Hi, {user.name.split(" ")[0]}</Link>
          ) : (
            <Link href="/auth" className="active">Sign up / Login</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
