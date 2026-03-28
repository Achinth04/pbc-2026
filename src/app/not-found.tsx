import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center h-64 gap-4">
      <h2 className="text-xl font-bold">404 — Page not found</h2>
      <p className="text-muted-foreground">This page does not exist.</p>
      <Link href="/" className="text-primary hover:underline">Back to Dashboard</Link>
    </div>
  );
}
