import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";

interface DisclaimerBannerProps {
  title: string;
  children: React.ReactNode;
}

export function DisclaimerBanner({ title, children }: DisclaimerBannerProps) {
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
      <div className="flex items-center gap-2 font-medium mb-2">
        <ExclamationTriangleIcon className="h-4 w-4" />
        {title}
      </div>
      <div className="text-xs leading-relaxed">{children}</div>
    </div>
  );
}
