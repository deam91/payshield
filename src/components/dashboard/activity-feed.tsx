import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Send,
  Eye,
  CheckCircle,
  Activity,
} from "lucide-react";
import type { Invoice } from "@/types";

interface ActivityFeedProps {
  invoices: Invoice[];
}

function getRelativeTime(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

interface ActivityItem {
  id: string;
  icon: typeof Send;
  iconColor: string;
  description: string;
  invoiceId: string;
  invoiceNumber: string;
  time: string;
}

function deriveActivities(invoices: Invoice[]): ActivityItem[] {
  const items: ActivityItem[] = [];

  for (const inv of invoices) {
    if (inv.status === "paid" && inv.paid_date) {
      items.push({
        id: `${inv.id}-paid`,
        icon: CheckCircle,
        iconColor: "text-green-500",
        description: `Invoice ${inv.invoice_number} was paid`,
        invoiceId: inv.id,
        invoiceNumber: inv.invoice_number,
        time: inv.paid_date,
      });
    }

    if (inv.first_viewed_at) {
      items.push({
        id: `${inv.id}-viewed`,
        icon: Eye,
        iconColor: "text-purple-500",
        description: `Invoice ${inv.invoice_number} was viewed`,
        invoiceId: inv.id,
        invoiceNumber: inv.invoice_number,
        time: inv.last_viewed_at ?? inv.first_viewed_at,
      });
    }

    if (
      inv.status !== "draft" &&
      inv.created_at
    ) {
      items.push({
        id: `${inv.id}-sent`,
        icon: Send,
        iconColor: "text-blue-500",
        description: `Invoice ${inv.invoice_number} was sent`,
        invoiceId: inv.id,
        invoiceNumber: inv.invoice_number,
        time: inv.created_at,
      });
    }
  }

  items.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());

  return items.slice(0, 10);
}

export function ActivityFeed({ invoices }: ActivityFeedProps) {
  const activities = deriveActivities(invoices);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="size-4 text-muted-foreground" />
          Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No recent activity. Send an invoice to get started.
          </p>
        ) : (
          <div className="space-y-3">
            {activities.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.id} className="flex items-start gap-3">
                  <div className="mt-0.5">
                    <Icon className={`size-4 ${item.iconColor}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">
                      <Link
                        href={`/invoices/${item.invoiceId}`}
                        className="font-medium text-[#4C6FFF] hover:underline"
                      >
                        {item.invoiceNumber}
                      </Link>{" "}
                      {item.description.replace(
                        `Invoice ${item.invoiceNumber} `,
                        ""
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {getRelativeTime(item.time)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
