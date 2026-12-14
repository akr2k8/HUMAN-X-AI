import type { ReactNode } from 'react';

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex flex-1 items-center justify-center px-6">{children}</main>
      <footer className="py-6 text-center text-xs text-white/50">
        AKR Genesis © All Rights Reserved.
      </footer>
    </div>
  );
}
