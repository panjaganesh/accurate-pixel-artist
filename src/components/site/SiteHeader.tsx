import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { Button } from "@/components/ui/button";
import { features } from "@/lib/content";
import { useUser } from "@/lib/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const links = [
  { to: "/pricing", label: "Pricing" },
  { to: "/stories", label: "Stories" },
  { to: "/faq", label: "FAQ" },
  { to: "/blog", label: "Resources" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { data: user } = useUser();
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="container-site flex h-16 items-center justify-between">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          <DropdownMenu>
            <DropdownMenuTrigger className="flex h-11 items-center gap-1 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:text-foreground">
              Features <ChevronDown className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-72 p-2">
              {features.map((f) => (
                <DropdownMenuItem key={f.slug} asChild>
                  <Link to="/features/$slug" params={{ slug: f.slug }} className="flex items-start gap-3 rounded-lg p-2">
                    <f.icon className="mt-0.5 h-4 w-4 text-primary" />
                    <span>
                      <span className="block text-sm font-medium">{f.name}</span>
                      <span className="block text-xs text-muted-foreground">{f.tagline}</span>
                    </span>
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="flex h-11 items-center rounded-lg px-3 text-sm font-medium text-muted-foreground hover:text-foreground"
              activeProps={{ className: "text-foreground" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <Button asChild><Link to="/app/dashboard">Go to dashboard</Link></Button>
          ) : (
            <>
              <Button variant="ghost" asChild><Link to="/login">Sign in</Link></Button>
              <Button asChild><Link to="/signup">Get started</Link></Button>
            </>
          )}
        </div>
        <button
          className="flex h-11 w-11 items-center justify-center rounded-lg md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" className="border-t border-border bg-background md:hidden" aria-label="Mobile">
          <div className="container-site flex flex-col py-3">
            <span className="eyebrow px-2 pt-2">Features</span>
            {features.map((f) => (
              <Link key={f.slug} to="/features/$slug" params={{ slug: f.slug }} onClick={() => setOpen(false)} className="flex h-11 items-center gap-3 rounded-lg px-2 text-sm">
                <f.icon className="h-4 w-4 text-primary" /> {f.name}
              </Link>
            ))}
            <div className="my-2 h-px bg-border" />
            {links.map((l) => (
              <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="flex h-11 items-center rounded-lg px-2 text-sm font-medium">
                {l.label}
              </Link>
            ))}
            {user ? (
              <Button className="mt-3" asChild><Link to="/app/dashboard">Go to dashboard</Link></Button>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant="outline" asChild><Link to="/login">Sign in</Link></Button>
                <Button asChild><Link to="/signup">Get started</Link></Button>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
