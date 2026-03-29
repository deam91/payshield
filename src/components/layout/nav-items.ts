import {
  LayoutDashboard,
  FileText,
  Users,
  ScrollText,
  FolderKanban,
  Clock,
  CheckSquare,
  Receipt,
  Settings,
  Zap,
} from "lucide-react";

export const navItems = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Invoices", href: "/invoices", icon: FileText },
  { label: "Clients", href: "/clients", icon: Users },
  { label: "Contracts", href: "/contracts", icon: ScrollText },
  { label: "Projects", href: "/projects", icon: FolderKanban },
  { label: "Time", href: "/time", icon: Clock },
  { label: "Tasks", href: "/tasks", icon: CheckSquare },
  { label: "Expenses", href: "/expenses", icon: Receipt },
  { label: "Settings", href: "/settings", icon: Settings },
  { label: "Upgrade", href: "/upgrade", icon: Zap },
] as const;
