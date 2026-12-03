import { Check } from "lucide-react";

/** Static marketing visual for the auth pages: a mock phone with a study post. */
export function AuthShowcase() {
  return (
    <div className="relative hidden h-[600px] w-[380px] shrink-0 lg:block" aria-hidden>
      <div className="absolute left-0 top-6 h-[560px] w-[270px] rotate-[-6deg] overflow-hidden rounded-[38px] border-[10px] border-neutral-900 bg-neutral-900 shadow-2xl">
        <div className="flex h-full flex-col justify-center gap-4 px-6 text-white" style={{ background: "radial-gradient(120% 80% at 20% 0%, #7c3aed 0%, #07070d 75%)" }}>
          <div className="flex gap-1">
            {[1, 1, 0.4, 0, 0].map((o, i) => (
              <span key={i} className="h-[3px] flex-1 rounded-full bg-white" style={{ opacity: 0.25 + o * 0.75 }} />
            ))}
          </div>
          <div className="mt-10 text-4xl">🧲</div>
          <div className="text-2xl font-extrabold leading-tight">A changing magnetic flux makes a current.</div>
          <div className="rounded-xl bg-white/10 px-3 py-2 text-center font-serif text-xl italic">ε = −dΦ/dt</div>
          <div className="mt-auto pb-6 text-xs text-white/60">Reel · Physics II · Faraday&apos;s Law</div>
        </div>
      </div>
      <div className="absolute right-0 top-20 w-[250px] rotate-[4deg] overflow-hidden rounded-[30px] border-[8px] border-neutral-900 bg-white shadow-2xl dark:bg-neutral-950">
        <div className="space-y-3 p-4 text-sm text-neutral-900 dark:text-neutral-100">
          <div className="text-[10px] font-bold uppercase tracking-wider text-violet-600">Multiple choice</div>
          <div className="font-semibold">Which change does NOT induce an emf in a loop?</div>
          {["Rotating the loop in a uniform B field", "Moving the loop parallel to a uniform field", "Increasing the field strength"].map((o, i) => (
            <div key={i} className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-xs ${i === 1 ? "border-green-500 bg-green-50 dark:bg-green-950" : "border-neutral-200 dark:border-neutral-800"}`}>
              <span className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] ${i === 1 ? "bg-green-500 text-white" : "bg-neutral-100 dark:bg-neutral-800"}`}>{i === 1 ? <Check className="h-2.5 w-2.5" /> : "ABC"[i]}</span>
              {o}
            </div>
          ))}
          <div className="rounded-lg bg-green-50 px-2 py-1.5 text-xs font-bold text-green-700 dark:bg-green-950 dark:text-green-400">Correct · +14 XP · next review in 4 days</div>
        </div>
      </div>
    </div>
  );
}
