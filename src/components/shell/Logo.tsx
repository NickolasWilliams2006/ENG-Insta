import clsx from "clsx";

export function Logo({ iconOnly, className }: { iconOnly?: boolean; className?: string }) {
  if (iconOnly) {
    return (
      <span className={clsx("brand-gradient flex h-8 w-8 items-center justify-center rounded-[10px] text-lg font-black text-white", className)} aria-hidden>
        S
      </span>
    );
  }
  return <span className={clsx("wordmark text-[26px] leading-none", className)}>Synapse</span>;
}
