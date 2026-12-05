"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  BookHeart,
  ChevronsUpDown,
  LayoutGrid,
  Menu,
  MessageCircle,
  Mic,
  Plus,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Plate } from "@/components/shared/plate";
import { Logo } from "@/components/shared/ui";
import { memorialActions, useActiveMemorial, useSharedState } from "@/lib/memory-service/store";
import { useHydrated } from "@/lib/utilities/persisted-store";
import { cn } from "@/lib/utilities";

const NAV = [
  { href: "/app", label: "Overview", icon: LayoutGrid },
  { href: "/app/memories", label: "Memories", icon: BookHeart },
  { href: "/app/people", label: "People", icon: Users },
  { href: "/app/conversations", label: "Conversations", icon: MessageCircle },
  { href: "/app/voice", label: "Voice", icon: Mic },
  { href: "/app/privacy", label: "Privacy & Access", icon: ShieldCheck },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

const isActive = (pathname: string, href: string) => (href === "/app" ? pathname === "/app" : pathname.startsWith(href));

const MemorialSwitcher = () => {
  const state = useSharedState();
  const memorial = useActiveMemorial();
  const [open, setOpen] = useState(false);
  if (!memorial) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="flex w-full items-center gap-3 rounded-2xl border border-line-soft bg-ink p-2.5 text-left transition hover:border-line"
      >
        {memorial.portrait ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={memorial.portrait} alt="" className="size-11 shrink-0 rounded-xl object-cover grayscale-[40%]" />
        ) : (
          <Plate seed={memorial.plateSeed} className="size-11 shrink-0 rounded-xl" label={`Portrait illustration for ${memorial.name}`} />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-serif text-[15px] text-cream">{memorial.name}</p>
          <p className="truncate text-[11px] text-muted">
            {memorial.kind === "legacy" ? "Legacy archive" : memorial.died ? `${memorial.born} – ${memorial.died}` : `Born ${memorial.born}`}
          </p>
        </div>
        <ChevronsUpDown className="size-3.5 shrink-0 text-muted" aria-hidden />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl border border-line bg-ink-2 p-1.5 shadow-2xl shadow-black"
          >
            {state.memorials.map((m) => (
              <li key={m.id}>
                <button
                  role="option"
                  aria-selected={m.id === memorial.id}
                  onClick={() => {
                    memorialActions.setActive(m.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition hover:bg-white/[0.04]",
                    m.id === memorial.id ? "text-gold" : "text-cream-dim",
                  )}
                >
                  <Plate seed={m.plateSeed} className="size-7 rounded-lg" />
                  <span className="truncate">{m.name}</span>
                </button>
              </li>
            ))}
            <li className="mt-1 border-t border-line-soft pt-1">
              <Link
                href="/begin"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm text-cream-dim transition hover:bg-white/[0.04] hover:text-cream"
              >
                <Plus className="size-4" /> Create a memorial
              </Link>
            </li>
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
};

const SidebarContent = ({ onNavigate }: { onNavigate?: () => void }) => {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Link href="/" onClick={onNavigate} aria-label="Back to the I AM HERE story">
          <Logo />
        </Link>
      </div>
      <div className="px-3">
        <MemorialSwitcher />
      </div>
      <nav className="mt-6 flex-1 px-3" aria-label="App">
        <ul className="space-y-0.5">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                    active ? "text-cream" : "text-muted hover:bg-white/[0.03] hover:text-cream",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-0 rounded-xl border border-line bg-ink-3"
                      transition={{ type: "spring", stiffness: 400, damping: 34 }}
                    />
                  )}
                  <Icon className={cn("relative size-4", active && "text-gold")} aria-hidden />
                  <span className="relative">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="space-y-3 p-4">
        <Link
          href="/begin"
          onClick={onNavigate}
          className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-line py-2.5 text-xs text-cream-dim transition hover:border-gold/40 hover:text-gold"
        >
          <Plus className="size-3.5" /> New memorial
        </Link>
        <p className="text-[10px] leading-relaxed text-muted-2">
          Prototype · fictional data · stored only in this browser. No AI model is connected.
        </p>
      </div>
    </div>
  );
};

const LoadingVeil = () => (
  <div className="flex min-h-dvh items-center justify-center" role="status">
    <div className="text-center">
      <motion.div
        className="mx-auto h-px w-24 bg-gold"
        animate={{ scaleX: [0.2, 1, 0.2], opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 1.6, repeat: Infinity }}
      />
      <p className="mt-4 text-xs uppercase tracking-[0.3em] text-muted">Opening the archive</p>
    </div>
  </div>
);

const NoMemorial = () => (
  <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
    <p className="font-serif text-3xl text-cream">There are no memorials yet.</p>
    <p className="mt-3 max-w-sm text-sm text-muted">Create one to begin, or restore the fictional demo from Settings.</p>
    <Link href="/begin" className="mt-8 rounded-full bg-gold px-6 py-3 text-sm font-medium text-ink">
      Create a memorial
    </Link>
  </div>
);

export const AppShell = ({ children }: { children: ReactNode }) => {
  const hydrated = useHydrated();
  const [drawer, setDrawer] = useState(false);
  const pathname = usePathname();
  const memorial = useActiveMemorial();

  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
  }, [drawer]);

  if (!hydrated)
    return (
      <>
        <LoadingVeil />
        {children}
      </>
    );

  const needsMemorial = !memorial && !pathname.startsWith("/app/settings");

  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line-soft bg-ink-2/60 backdrop-blur lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line-soft bg-ink/85 px-4 backdrop-blur-xl lg:hidden">
        <button onClick={() => setDrawer(true)} className="-ml-2 rounded-lg p-2 text-cream-dim" aria-label="Open navigation">
          <Menu className="size-5" />
        </button>
        <p className="truncate px-3 font-serif text-[15px] text-cream">{memorial?.name ?? "I AM HERE"}</p>
        <Link href="/" aria-label="Back to the story">
          <Logo className="[&>span]:hidden" />
        </Link>
      </header>

      <AnimatePresence>
        {drawer && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setDrawer(false)} aria-hidden />
            <motion.aside
              className="absolute inset-y-0 left-0 w-[82%] max-w-xs border-r border-line bg-ink-2"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 340, damping: 36 }}
            >
              <button onClick={() => setDrawer(false)} className="absolute right-3 top-4 rounded-lg p-2 text-muted" aria-label="Close navigation">
                <X className="size-4" />
              </button>
              <SidebarContent onNavigate={() => setDrawer(false)} />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-8 lg:pt-10">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} key={pathname}>
          {needsMemorial ? <NoMemorial /> : children}
        </motion.div>
      </main>
    </div>
  );
};

export const PageHeader = ({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) => (
  <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
    <div className="max-w-2xl">
      {eyebrow && <p className="text-[11px] uppercase tracking-[0.28em] text-gold">{eyebrow}</p>}
      <h1 className="mt-2 font-serif text-3xl text-cream sm:text-4xl">{title}</h1>
      {description && <div className="mt-3 text-sm leading-relaxed text-muted">{description}</div>}
    </div>
    {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
  </div>
);
