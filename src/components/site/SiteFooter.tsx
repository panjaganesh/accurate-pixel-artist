import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";
import { features } from "@/lib/content";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="container-site grid gap-10 py-14 md:grid-cols-5">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">
            An AI-assisted job search platform that helps you find fitting roles, prepare stronger applications and stay organized.
          </p>
          <p className="mt-4 text-sm text-muted-foreground">hello@careerpilot.app</p>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Product</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {features.map((f) => (
              <li key={f.slug}><Link to="/features/$slug" params={{ slug: f.slug }} className="hover:text-foreground">{f.name}</Link></li>
            ))}
            <li><Link to="/pricing" className="hover:text-foreground">Pricing</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Resources</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li><Link to="/blog" className="hover:text-foreground">Blog</Link></li>
            <li><Link to="/stories" className="hover:text-foreground">Stories</Link></li>
            <li><Link to="/faq" className="hover:text-foreground">FAQ</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Company</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li><Link to="/about" className="hover:text-foreground">About</Link></li>
            <li><Link to="/contact" className="hover:text-foreground">Contact</Link></li>
            <li><Link to="/privacy" className="hover:text-foreground">Privacy</Link></li>
            <li><Link to="/terms" className="hover:text-foreground">Terms</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="container-site py-6 text-xs text-muted-foreground">© {new Date().getFullYear()} CareerPilot. All rights reserved.</div>
      </div>
    </footer>
  );
}
