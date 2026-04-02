import {
  Squares2X2Icon,
  DocumentTextIcon,
  UserGroupIcon,
  ClockIcon,
  ClipboardDocumentCheckIcon,
  ReceiptPercentIcon,
  Cog6ToothIcon,
  RectangleGroupIcon,
  QuestionMarkCircleIcon,
} from "@heroicons/react/24/outline";

import {
  Squares2X2Icon as Squares2x2SolidIcon,
  DocumentTextIcon as DocumentTextSolidIcon,
  UserGroupIcon as UserGroupSolidIcon,
  ClockIcon as ClockSolidIcon,
  ClipboardDocumentCheckIcon as ClipboardDocumentCheckSolidIcon,
  ReceiptPercentIcon as ReceiptPercentSolidIcon,
  Cog6ToothIcon as Cog6ToothSolidIcon,
  RectangleGroupIcon as RectangleGroupSolidIcon,
  QuestionMarkCircleIcon as QuestionMarkCircleSolidIcon,
} from "@heroicons/react/24/solid";

import type { ComponentType, SVGProps } from "react";

export type BadgeKey = "overdue-invoices" | "pending-tasks";

export interface NavItem {
  label: string;
  href: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  activeIcon: ComponentType<SVGProps<SVGSVGElement>>;
  badge?: BadgeKey;
}

export const mainNavItems: NavItem[] = [
  { label: "Dashboard", href: "/", icon: Squares2X2Icon, activeIcon: Squares2x2SolidIcon },
  { label: "Invoices", href: "/invoices", icon: DocumentTextIcon, activeIcon: DocumentTextSolidIcon, badge: "overdue-invoices" },
  { label: "Clients", href: "/clients", icon: UserGroupIcon, activeIcon: UserGroupSolidIcon },
  { label: "Contracts", href: "/contracts", icon: DocumentTextIcon, activeIcon: DocumentTextSolidIcon },
  { label: "Projects", href: "/projects", icon: RectangleGroupIcon, activeIcon: RectangleGroupSolidIcon },
  { label: "Time", href: "/time", icon: ClockIcon, activeIcon: ClockSolidIcon },
  { label: "Tasks", href: "/tasks", icon: ClipboardDocumentCheckIcon, activeIcon: ClipboardDocumentCheckSolidIcon, badge: "pending-tasks" },
  { label: "Expenses", href: "/expenses", icon: ReceiptPercentIcon, activeIcon: ReceiptPercentSolidIcon },
];

export const bottomNavItems: NavItem[] = [
  { label: "Settings", href: "/settings", icon: Cog6ToothIcon, activeIcon: Cog6ToothSolidIcon },
  { label: "Help", href: "/help", icon: QuestionMarkCircleIcon, activeIcon: QuestionMarkCircleSolidIcon },
];
