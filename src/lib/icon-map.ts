/**
 * Lucide React → Heroicons mapping reference.
 *
 * Style rules:
 *   Outline (24px) — @heroicons/react/24/outline — nav, topbar, form icons, table actions
 *   Solid (24px)   — @heroicons/react/24/solid   — active nav, status indicators, emphasis
 *   Mini (20px)    — @heroicons/react/20/solid    — badges, table cells, dropdown items
 *
 * This file is a reference only. Each component imports directly from @heroicons/react.
 */
export const iconMap = {
  // Lucide name → Heroicons name (import from @heroicons/react/24/outline unless noted)
  AlertTriangle: "ExclamationTriangleIcon",
  Archive: "ArchiveBoxIcon",
  ArrowLeft: "ArrowLeftIcon",
  ArrowRight: "ArrowRightIcon",
  Bell: "BellIcon",
  Briefcase: "BriefcaseIcon",
  Calendar: "CalendarIcon",
  Check: "CheckIcon",
  CheckCircle: "CheckCircleIcon",
  CheckSquare: "ClipboardDocumentCheckIcon",
  ChevronDown: "ChevronDownIcon",
  ChevronLeft: "ChevronLeftIcon",
  ChevronRight: "ChevronRightIcon",
  ChevronUp: "ChevronUpIcon",
  CircleCheck: "CheckCircleIcon",
  Clock: "ClockIcon",
  Copy: "DocumentDuplicateIcon",
  CreditCard: "CreditCardIcon",
  DollarSign: "CurrencyDollarIcon",
  Download: "ArrowDownTrayIcon",
  ExternalLink: "ArrowTopRightOnSquareIcon",
  Eye: "EyeIcon",
  FileSignature: "DocumentTextIcon",
  FileText: "DocumentTextIcon",
  FolderKanban: "RectangleGroupIcon",
  HelpCircle: "QuestionMarkCircleIcon",
  Info: "InformationCircleIcon",
  LayoutDashboard: "Squares2x2Icon",
  Loader2: "ArrowPathIcon", // animate with spin
  LogOut: "ArrowRightStartOnRectangleIcon",
  Mail: "EnvelopeIcon",
  OctagonX: "XCircleIcon",
  Play: "PlayIcon",
  Plus: "PlusIcon",
  Receipt: "ReceiptPercentIcon",
  RefreshCw: "ArrowPathIcon",
  RotateCcw: "ArrowUturnLeftIcon",
  ScrollText: "DocumentTextIcon",
  Search: "MagnifyingGlassIcon",
  Send: "PaperAirplaneIcon",
  Settings: "Cog6ToothIcon",
  Shield: "ShieldCheckIcon",
  ShieldCheck: "ShieldCheckIcon",
  SkipForward: "ForwardIcon",
  Square: "StopIcon",
  Trash2: "TrashIcon",
  TrendingUp: "ArrowTrendingUpIcon",
  TriangleAlert: "ExclamationTriangleIcon",
  Upload: "ArrowUpTrayIcon",
  User: "UserIcon",
  Users: "UserGroupIcon",
  X: "XMarkIcon",
  Zap: "BoltIcon",
} as const;
