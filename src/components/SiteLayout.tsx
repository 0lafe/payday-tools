import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";
import { Link, NavLink, Outlet } from "react-router";

const PAGES = [{ to: "/", label: "Save Editor" }];

export default function SiteLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-10 border-b bg-card">
        <div className="flex h-14 items-center gap-6 px-6">
          <Link to="/" className="font-heading font-semibold tracking-tight">
            <span className="text-primary">PAYDAY 2</span> Tools
          </Link>
          <nav aria-label="Main" className="flex h-full items-center gap-1">
            {PAGES.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end
                className={({ isActive }) =>
                  cn(
                    buttonVariants({ variant: "ghost" }),
                    "relative text-muted-foreground",
                    isActive &&
                      "text-foreground after:absolute after:inset-x-2.5 after:-bottom-[13px] after:h-0.5 after:bg-primary",
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
