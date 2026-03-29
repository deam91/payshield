import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import {
  DollarSign,
  AlertTriangle,
  CheckCircle,
  Clock,
} from "lucide-react";

interface StatCardsProps {
  outstanding: number;
  overdue: number;
  paidThisMonth: number;
  hoursThisWeek: number;
  currency?: string;
}

const stats = [
  {
    key: "outstanding" as const,
    label: "Outstanding",
    icon: DollarSign,
    color: "text-blue-600",
    bg: "bg-blue-50",
    format: "currency",
  },
  {
    key: "overdue" as const,
    label: "Overdue",
    icon: AlertTriangle,
    color: "text-red-600",
    bg: "bg-red-50",
    format: "currency",
  },
  {
    key: "paidThisMonth" as const,
    label: "Paid This Month",
    icon: CheckCircle,
    color: "text-green-600",
    bg: "bg-green-50",
    format: "currency",
  },
  {
    key: "hoursThisWeek" as const,
    label: "Hours This Week",
    icon: Clock,
    color: "text-purple-600",
    bg: "bg-purple-50",
    format: "hours",
  },
] as const;

export function StatCards({
  outstanding,
  overdue,
  paidThisMonth,
  hoursThisWeek,
  currency = "USD",
}: StatCardsProps) {
  const values = { outstanding, overdue, paidThisMonth, hoursThisWeek };

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        const value = values[stat.key];
        const formatted =
          stat.format === "currency"
            ? formatCurrency(value, currency)
            : `${value.toFixed(1)}h`;

        return (
          <Card key={stat.key}>
            <CardContent className="flex items-center gap-4">
              <div className={`rounded-lg p-2.5 ${stat.bg}`}>
                <Icon className={`size-5 ${stat.color}`} />
              </div>
              <div className="min-w-0">
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="text-2xl font-bold tracking-tight">{formatted}</p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
