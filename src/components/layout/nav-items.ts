import {
  Squares2X2Icon,
  DocumentTextIcon,
  UserGroupIcon,
  ClockIcon,
  ClipboardDocumentCheckIcon,
  ReceiptPercentIcon,
  Cog6ToothIcon,
  BoltIcon,
  RectangleGroupIcon,
} from "@heroicons/react/24/outline";

import {
  Squares2X2Icon as Squares2x2SolidIcon,
  DocumentTextIcon as DocumentTextSolidIcon,
  UserGroupIcon as UserGroupSolidIcon,
  ClockIcon as ClockSolidIcon,
  ClipboardDocumentCheckIcon as ClipboardDocumentCheckSolidIcon,
  ReceiptPercentIcon as ReceiptPercentSolidIcon,
  Cog6ToothIcon as Cog6ToothSolidIcon,
  BoltIcon as BoltSolidIcon,
  RectangleGroupIcon as RectangleGroupSolidIcon,
} from "@heroicons/react/24/solid";

export const navItems = [
  { label: "Dashboard", href: "/", icon: Squares2X2Icon, activeIcon: Squares2x2SolidIcon },
  { label: "Invoices", href: "/invoices", icon: DocumentTextIcon, activeIcon: DocumentTextSolidIcon },
  { label: "Clients", href: "/clients", icon: UserGroupIcon, activeIcon: UserGroupSolidIcon },
  { label: "Contracts", href: "/contracts", icon: DocumentTextIcon, activeIcon: DocumentTextSolidIcon },
  { label: "Projects", href: "/projects", icon: RectangleGroupIcon, activeIcon: RectangleGroupSolidIcon },
  { label: "Time", href: "/time", icon: ClockIcon, activeIcon: ClockSolidIcon },
  { label: "Tasks", href: "/tasks", icon: ClipboardDocumentCheckIcon, activeIcon: ClipboardDocumentCheckSolidIcon },
  { label: "Expenses", href: "/expenses", icon: ReceiptPercentIcon, activeIcon: ReceiptPercentSolidIcon },
  { label: "Settings", href: "/settings", icon: Cog6ToothIcon, activeIcon: Cog6ToothSolidIcon },
  { label: "Upgrade", href: "/upgrade", icon: BoltIcon, activeIcon: BoltSolidIcon },
] as const;
