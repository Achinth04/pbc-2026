'use client';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <html lang="en" className="dark">
      <body className="antialiased bg-background text-foreground min-h-screen flex flex-col items-center justify-center gap-4">
        <h2 className="text-xl font-bold text-loss">Something went wrong</h2>
        <p className="text-sm text-muted-foreground max-w-md text-center">{error.message}</p>
        <Button onClick={reset} variant="outline">Try again</Button>
      </body>
    </html>
  );
}
