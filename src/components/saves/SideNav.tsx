import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";
import { CircleDollarSign, Package } from "lucide-react";

const SECTIONS = [
  { id: "progression", label: "Progression", icon: CircleDollarSign },
  { id: "inventory", label: "Inventory", icon: Package },
] as const;

type SideNavProps = {
  fileName: string;
  section: string;
  onSectionChange: (section: string) => void;
};

export default function SideNav({
  fileName,
  section,
  onSectionChange,
}: SideNavProps) {
  return (
    <aside className="flex shrink-0 flex-col gap-3 border-b bg-card/50 p-3 md:w-56 md:border-r md:border-b-0">
      <p
        className="truncate px-2.5 text-xs text-muted-foreground"
        title={fileName}
      >
        {fileName}
      </p>
      <nav
        aria-label="Save sections"
        className="flex gap-1 overflow-x-auto overflow-y-hidden md:flex-col md:overflow-visible"
      >
        {SECTIONS.map(({ id, label, icon: Icon }) => {
          const isActive = id === section;

          return (
            <button
              key={id}
              type="button"
              aria-current={isActive ? "true" : undefined}
              onClick={() => onSectionChange(id)}
              className={cn(
                buttonVariants({ variant: "ghost", size: "lg" }),
                "justify-start text-muted-foreground hover:cursor-pointer",
                isActive &&
                  "bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary dark:hover:bg-primary/10 hover:cursor-auto",
              )}
            >
              <Icon />
              {label}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
