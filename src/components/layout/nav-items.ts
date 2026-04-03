import {
  HomeIcon,
  BanknotesIcon,
  UserGroupIcon,
  DocumentCheckIcon,
  ClipboardDocumentListIcon,
  BriefcaseIcon,
  ClockIcon,
  CheckCircleIcon,
  CreditCardIcon,
  Cog6ToothIcon,
  LifebuoyIcon,
  UserCircleIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";

import {
  HomeIcon as HomeSolidIcon,
  BanknotesIcon as BanknotesSolidIcon,
  UserGroupIcon as UserGroupSolidIcon,
  DocumentCheckIcon as DocumentCheckSolidIcon,
  ClipboardDocumentListIcon as ClipboardDocumentListSolidIcon,
  BriefcaseIcon as BriefcaseSolidIcon,
  ClockIcon as ClockSolidIcon,
  CheckCircleIcon as CheckCircleSolidIcon,
  CreditCardIcon as CreditCardSolidIcon,
  Cog6ToothIcon as Cog6ToothSolidIcon,
  LifebuoyIcon as LifebuoySolidIcon,
  UserCircleIcon as UserCircleSolidIcon,
  SparklesIcon as SparklesSolidIcon,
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
  { label: "Dashboard", href: "/", icon: HomeIcon, activeIcon: HomeSolidIcon },
  { label: "Profile", href: "/profile", icon: UserCircleIcon, activeIcon: UserCircleSolidIcon },
  { label: "Matches", href: "/matches", icon: SparklesIcon, activeIcon: SparklesSolidIcon },
  { label: "Invoices", href: "/invoices", icon: BanknotesIcon, activeIcon: BanknotesSolidIcon, badge: "overdue-invoices" },
  { label: "Clients", href: "/clients", icon: UserGroupIcon, activeIcon: UserGroupSolidIcon },
  { label: "Contracts", href: "/contracts", icon: DocumentCheckIcon, activeIcon: DocumentCheckSolidIcon },
  { label: "Proposals", href: "/proposals", icon: ClipboardDocumentListIcon, activeIcon: ClipboardDocumentListSolidIcon },
  { label: "Projects", href: "/projects", icon: BriefcaseIcon, activeIcon: BriefcaseSolidIcon },
  { label: "Time", href: "/time", icon: ClockIcon, activeIcon: ClockSolidIcon },
  { label: "Tasks", href: "/tasks", icon: CheckCircleIcon, activeIcon: CheckCircleSolidIcon, badge: "pending-tasks" },
  { label: "Expenses", href: "/expenses", icon: CreditCardIcon, activeIcon: CreditCardSolidIcon },
];

export const bottomNavItems: NavItem[] = [
  { label: "Settings", href: "/settings", icon: Cog6ToothIcon, activeIcon: Cog6ToothSolidIcon },
  { label: "Help", href: "/help", icon: LifebuoyIcon, activeIcon: LifebuoySolidIcon },
];
