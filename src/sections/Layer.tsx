import type { ReactNode } from 'react';

export default function Layer({
  n,
  id,
  title,
  children,
  className = 'justify-center',
}: {
  n: number;
  id: string;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      data-layer={n}
      className={`relative mx-auto flex min-h-screen max-w-5xl scroll-mt-0 flex-col px-6 py-24 sm:px-10 ${className}`}
    >
      <p className="reveal flex items-center gap-4 text-[11px] tracking-[0.4em] text-cyan">
        <span className="h-px w-10 bg-cyan/60" />
        {String(n).padStart(2, '0')} — {title}
      </p>
      {children}
    </section>
  );
}
