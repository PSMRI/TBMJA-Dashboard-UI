import { clsx } from "clsx";
import type { ReactNode } from "react";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={clsx(
        "bg-white rounded-xl border border-line shadow-sm",
        className
      )}
    >
      {children}
    </div>
  );
}
