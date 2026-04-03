import Link from "next/link";

export default function ProfileNotFound() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="text-center max-w-sm">
        <p className="text-5xl font-bold text-foreground mb-3">404</p>
        <h1 className="text-xl font-semibold text-foreground mb-2">Profile not found</h1>
        <p className="text-sm text-muted-foreground mb-6">
          The freelancer profile you&apos;re looking for doesn&apos;t exist or has been removed.
        </p>
        <Link
          href="/"
          className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/80 transition-colors"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}
