import {
  BanknotesIcon,
  BriefcaseIcon,
  ChatBubbleBottomCenterTextIcon,
  CheckCircleIcon,
  ClipboardDocumentListIcon,
  ClockIcon,
  Cog6ToothIcon,
  CreditCardIcon,
  DocumentCheckIcon,
  HomeIcon,
  LifebuoyIcon,
  ShieldCheckIcon,
  UserCircleIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";

import {
  BanknotesIcon as BanknotesSolidIcon,
  BriefcaseIcon as BriefcaseSolidIcon,
  ChatBubbleBottomCenterTextIcon as ChatBubbleBottomCenterTextSolidIcon,
  CheckCircleIcon as CheckCircleSolidIcon,
  ClipboardDocumentListIcon as ClipboardDocumentListSolidIcon,
  ClockIcon as ClockSolidIcon,
  Cog6ToothIcon as Cog6ToothSolidIcon,
  CreditCardIcon as CreditCardSolidIcon,
  DocumentCheckIcon as DocumentCheckSolidIcon,
  HomeIcon as HomeSolidIcon,
  LifebuoyIcon as LifebuoySolidIcon,
  ShieldCheckIcon as ShieldCheckSolidIcon,
  UserCircleIcon as UserCircleSolidIcon,
  UserGroupIcon as UserGroupSolidIcon,
} from "@heroicons/react/24/solid";

import type { ComponentType, SVGProps } from "react";

export type BadgeKey = "overdue-invoices" | "pending-tasks";

export interface NavItem {
  label: string;
  href: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  activeIcon: ComponentType<SVGProps<SVGSVGElement>>;
  badge?: BadgeKey;
  onClick?: () => void;
}

export const mainNavItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: HomeIcon, activeIcon: HomeSolidIcon },
  { label: "Profile", href: "/profile", icon: UserCircleIcon, activeIcon: UserCircleSolidIcon },
  { label: "Invoices", href: "/invoices", icon: BanknotesIcon, activeIcon: BanknotesSolidIcon, badge: "overdue-invoices" },
  { label: "Clients", href: "/clients", icon: UserGroupIcon, activeIcon: UserGroupSolidIcon },
  { label: "Contracts", href: "/contracts", icon: DocumentCheckIcon, activeIcon: DocumentCheckSolidIcon },
  { label: "Proposals", href: "/proposals", icon: ClipboardDocumentListIcon, activeIcon: ClipboardDocumentListSolidIcon },
  { label: "Projects", href: "/projects", icon: BriefcaseIcon, activeIcon: BriefcaseSolidIcon },
  { label: "Time", href: "/time", icon: ClockIcon, activeIcon: ClockSolidIcon },
  { label: "Tasks", href: "/tasks", icon: CheckCircleIcon, activeIcon: CheckCircleSolidIcon, badge: "pending-tasks" },
  { label: "Expenses", href: "/expenses", icon: CreditCardIcon, activeIcon: CreditCardSolidIcon },
];

export const feedbackNavItem: NavItem = {
  label: "Feedback",
  href: "#",
  icon: ChatBubbleBottomCenterTextIcon,
  activeIcon: ChatBubbleBottomCenterTextSolidIcon,
};

export const adminNavItem: NavItem = {
  label: "Admin",
  href: "/admin",
  icon: ShieldCheckIcon,
  activeIcon: ShieldCheckSolidIcon,
};

export const bottomNavItems: NavItem[] = [
  { label: "Settings", href: "/settings", icon: Cog6ToothIcon, activeIcon: Cog6ToothSolidIcon },
  { label: "Help", href: "/help", icon: LifebuoyIcon, activeIcon: LifebuoySolidIcon },
];
