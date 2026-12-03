/**
 * Turns post markdown + LaTeX into short readable plain text for places that can't render
 * KaTeX (grid tiles, notifications, titles). It only rewrites notation — it never changes
 * what the text says.
 */

const GREEK: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", zeta: "ζ", eta: "η",
  theta: "θ", vartheta: "θ", iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π",
  rho: "ρ", sigma: "σ", tau: "τ", upsilon: "υ", phi: "φ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω",
  Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
};

const SYMBOLS: Record<string, string> = {
  times: "×", cdot: "·", pm: "±", mp: "∓", approx: "≈", neq: "≠", ne: "≠", leq: "≤", le: "≤", geq: "≥", ge: "≥",
  infty: "∞", partial: "∂", nabla: "∇", int: "∫", oint: "∮", sum: "Σ", prod: "Π", to: "→", rightarrow: "→",
  Rightarrow: "⇒", leftarrow: "←", propto: "∝", degree: "°", circ: "°", ldots: "…", cdots: "⋯", dots: "…",
  in: "∈", forall: "∀", exists: "∃", sim: "~", equiv: "≡", perp: "⊥", parallel: "∥", angle: "∠", hbar: "ħ", ell: "ℓ",
};

const SUP: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻", "+": "⁺", n: "ⁿ" };
const SUB: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "-": "₋", "+": "₊" };

const mapAll = (s: string, table: Record<string, string>) => ([...s].every((c) => table[c]) ? [...s].map((c) => table[c]).join("") : null);

/** Reads one brace group starting at `i` (which must be "{"); returns [content, indexAfter]. */
function braceGroup(s: string, i: number): [string, number] | null {
  if (s[i] !== "{") return null;
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === "{") depth++;
    else if (s[j] === "}" && --depth === 0) return [s.slice(i + 1, j), j + 1];
  }
  return null;
}

const FUNCTIONS = /^(sin|cos|tan|sec|csc|cot|sinh|cosh|tanh|ln|log|exp|lim|max|min|det)$/;
// Relations and binary operators read better with spaces around them.
const SPACED = new Set(["times", "cdot", "pm", "mp", "approx", "neq", "ne", "leq", "le", "geq", "ge", "to", "rightarrow", "Rightarrow", "leftarrow", "propto", "equiv", "in", "sim", "parallel"]);

const wrap = (x: string) => (/^[\w.α-ωΑ-Ω⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿ₀-₉]+$/.test(x) || /^√\([^()]*\)$/.test(x) ? x : `(${x})`);

/** Converts a LaTeX math fragment to readable Unicode text. */
export function latexToPlain(tex: string): string {
  let s = tex;
  // \frac{a}{b}, \dfrac, \tfrac → a/b (innermost first so nested fractions work)
  for (let guard = 0; guard < 20 && /\\[dt]?frac\s*\{/.test(s); guard++) {
    const m = /\\[dt]?frac\s*/.exec(s)!;
    const num = braceGroup(s, m.index + m[0].length);
    const den = num && braceGroup(s, num[1]);
    if (!num || !den) break;
    s = s.slice(0, m.index) + `${wrap(latexToPlain(num[0]))}/${wrap(latexToPlain(den[0]))}` + s.slice(den[1]);
  }
  for (let guard = 0; guard < 20 && /\\sqrt\s*\{/.test(s); guard++) {
    const m = /\\sqrt\s*/.exec(s)!;
    const g = braceGroup(s, m.index + m[0].length);
    if (!g) break;
    const inner = latexToPlain(g[0]);
    s = s.slice(0, m.index) + (inner.length > 1 ? `√(${inner})` : `√${inner}`) + s.slice(g[1]);
  }
  s = s
    .replace(/\\(?:text|mathrm|mathbf|mathit|operatorname|vec|hat|bar|overline|boldsymbol)\s*\{([^{}]*)\}/g, "$1")
    .replace(/\\(?:vec|hat|bar|mathbf|boldsymbol)\s+(?=\S)/g, "")
    .replace(/\\left|\\right|\\big|\\Big|\\displaystyle/g, "")
    .replace(/\\[,;:! ]|~/g, " ")
    .replace(/\\%/g, "%")
    // Σ/Π/∫ with limits: "\sum_{n=1}^{\infty}" → "Σ(n=1 to ∞)"
    .replace(/\\(sum|prod|int)\s*_\{([^{}]*)\}\s*\^\{?([^{}\s]*)\}?/g, (_, op: string, lo: string, hi: string) => `${SYMBOLS[op]}(${lo} to ${hi}) `)
    // A command swallows the one space that terminated it ("\omega t" → "ωt"); function names and
    // binary operators get their own spacing back below.
    .replace(/\\([A-Za-z]+)(?: (?=[A-Za-z]))?/g, (all, name: string) => {
      if (FUNCTIONS.test(name)) return ` ${name} `;
      if (GREEK[name]) return GREEK[name];
      if (SYMBOLS[name]) return SPACED.has(name) ? ` ${SYMBOLS[name]} ` : SYMBOLS[name];
      return "";
    });
  // superscripts / subscripts
  s = s.replace(/\^\{([^{}]*)\}|\^(\S)/g, (_, g: string | undefined, c: string | undefined) => {
    const v = g ?? c ?? "";
    return mapAll(v, SUP) ?? (v.length > 1 ? `^(${v})` : `^${v}`);
  });
  s = s.replace(/_\{([^{}]*)\}|_([A-Za-z0-9])/g, (_, g: string | undefined, c: string | undefined) => {
    const v = g ?? c ?? "";
    return mapAll(v, SUB) ?? `_${v}`;
  });
  return s
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .replace(/\b(sin|cos|tan|sec|csc|cot|sinh|cosh|tanh|ln|log|exp|lim|max|min|det)\s+\(/g, "$1(")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .replace(/\s+([,;])/g, "$1")
    .trim();
}

/** Markdown + inline/display math → one line of plain text. Blanks ("____") are kept. */
export function toPlainText(md: string): string {
  const BLANK = "\u0000";
  return md
    .replace(/_{3,}/g, BLANK)
    .replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, (_, a: string | undefined, b: string | undefined) => latexToPlain(a ?? b ?? ""))
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/(\*\*|__|\*|`)/g, "")
    .replace(/(^|\s)_(\S[^_]*?)_(?=\s|$|[.,;:!?])/g, "$1$2")
    .replace(/\s+/g, " ")
    .replace(new RegExp(BLANK, "g"), "____")
    .trim();
}
