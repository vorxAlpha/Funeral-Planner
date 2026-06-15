'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { STEPS } from '@/lib/steps';

export default function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="fixed left-4 top-4 z-40 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-textMain shadow-calm md:hidden"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
      >
        {open ? 'Close menu' : 'Open menu'}
      </button>

      <aside
        className={[
          'fixed inset-y-0 left-0 z-30 flex w-72 flex-col border-r border-border bg-card/95 p-5 backdrop-blur-sm transition-transform md:static md:w-auto md:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        ].join(' ')}
      >
        <div className="mb-6 mt-12 md:mt-0">
          <h1 className="text-lg font-semibold tracking-tight text-textMain">Family Coordination Hub</h1>
          <p className="mt-1 text-sm text-textSubtle">Shared planning space for funeral coordination.</p>
        </div>

        <nav className="space-y-1">
          <Link
            href="/your-tasks"
            onClick={() => setOpen(false)}
            className={[
              'mb-2 block rounded-md px-3 py-2 text-sm font-medium transition-colors',
              pathname === '/your-tasks' ? 'bg-accent text-white' : 'border border-border text-textMain hover:bg-accentSoft'
            ].join(' ')}
          >
            Your tasks
          </Link>

          {STEPS.map((step) => {
            const href = `/step/${step.id}`;
            const isActive = pathname === href;

            return (
              <Link
                key={step.id}
                href={href}
                onClick={() => setOpen(false)}
                className={[
                  'block rounded-md px-3 py-2 text-sm transition-colors',
                  isActive ? 'bg-accent text-white' : 'text-textMain hover:bg-accentSoft'
                ].join(' ')}
              >
                <span className="mr-2 inline-block w-5 text-right">{step.id}.</span>
                {step.title}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto pt-4">
          <Link
            href="/admins"
            onClick={() => setOpen(false)}
            className={[
              'mb-2 block rounded-md px-3 py-2 text-sm font-medium transition-colors',
              pathname === '/admins' ? 'bg-accent text-white' : 'border border-border text-textMain hover:bg-accentSoft'
            ].join(' ')}
          >
            Admins
          </Link>

          <Link
            href="/guest-list"
            onClick={() => setOpen(false)}
            className={[
              'block rounded-md px-3 py-2 text-sm font-medium transition-colors',
              pathname === '/guest-list' ? 'bg-accent text-white' : 'border border-border text-textMain hover:bg-accentSoft'
            ].join(' ')}
          >
            Guest list
          </Link>
        </div>
      </aside>

      {open ? (
        <div
          className="fixed inset-0 z-20 bg-slate-900/25 md:hidden"
          aria-hidden="true"
          onClick={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
