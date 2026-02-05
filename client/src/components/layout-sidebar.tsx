import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Truck,
  Users,
  FileText,
  LogOut,
  Menu,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";

const sidebarItems = [
  {
    title: "Dashboard",
    href: "/",
    icon: LayoutDashboard,
    roles: ["admin", "sales_executive", "purchase_manager", "inventory_manager", "accountant"],
  },
  {
    title: "Inventory",
    href: "/products",
    icon: Package,
    roles: ["admin", "inventory_manager", "purchase_manager"],
  },
  {
    title: "Sales Orders",
    href: "/sales",
    icon: ShoppingCart,
    roles: ["admin", "sales_executive"],
  },
  {
    title: "Purchase Orders",
    href: "/purchases",
    icon: Truck,
    roles: ["admin", "purchase_manager"],
  },
  {
    title: "Customers",
    href: "/customers",
    icon: Users,
    roles: ["admin", "sales_executive"],
  },
  {
    title: "Suppliers",
    href: "/suppliers",
    icon: Users,
    roles: ["admin", "purchase_manager"],
  },
  {
    title: "Invoices",
    href: "/invoices",
    icon: FileText,
    roles: ["admin", "sales_executive", "accountant"],
  },
];

interface SidebarProps extends React.HTMLAttributes<HTMLDivElement> {}

export function Sidebar({ className }: SidebarProps) {
  const { user, logoutMutation } = useAuth();
  const [location] = useLocation();

  if (!user) return null;

  const filteredItems = sidebarItems.filter((item) =>
    item.roles.includes(user.role)
  );

  return (
    <div className={cn("pb-12 bg-slate-900 text-slate-100 min-h-screen border-r border-slate-800", className)}>
      <div className="space-y-4 py-4">
        <div className="px-3 py-2">
          <h2 className="mb-2 px-4 text-2xl font-display font-bold tracking-tight text-white">
            Nexus ERP
          </h2>
          <p className="px-4 text-xs text-slate-400 font-medium uppercase tracking-wider mb-6">
            {user.role.replace("_", " ")}
          </p>
          <div className="space-y-1">
            {filteredItems.map((item) => (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={location === item.href ? "secondary" : "ghost"}
                  className={cn(
                    "w-full justify-start gap-3 mb-1",
                    location === item.href 
                      ? "bg-primary text-primary-foreground hover:bg-primary/90" 
                      : "text-slate-300 hover:text-white hover:bg-slate-800"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.title}
                </Button>
              </Link>
            ))}
          </div>
        </div>
      </div>
      <div className="px-3 py-2 absolute bottom-4 w-full">
        <div className="border-t border-slate-800 pt-4 px-4 mb-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
              {user.fullName.charAt(0)}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium truncate text-white">{user.fullName}</p>
              <p className="text-xs text-slate-400 truncate">@{user.username}</p>
            </div>
          </div>
          <Button 
            variant="outline" 
            className="w-full justify-start gap-2 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 hover:border-slate-600"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </div>
    </div>
  );
}

export function MobileNav() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  if (!user) return null;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" className="md:hidden">
          <Menu className="h-6 w-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="p-0 w-72 bg-slate-900 border-r-slate-800">
        <Sidebar className="w-full border-none" />
      </SheetContent>
    </Sheet>
  );
}
