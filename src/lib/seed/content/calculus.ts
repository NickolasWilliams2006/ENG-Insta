import type { SeedCourse } from "../types";

const course: SeedCourse = {
  key: "calculus",
  name: "Calculus I",
  code: "MATH 1225",
  subject: "math",
  color: "#2563eb",
  emoji: "📈",
  description:
    "Limits, derivatives, and integrals — the core tools for describing how quantities change and accumulate.",
  topics: [
    {
      key: "limits",
      name: "Limits & Continuity",
      description: "What it means for a function to approach a value, and when a function has no breaks.",
    },
    {
      key: "derivative-basics",
      name: "Derivative Definition & Basic Rules",
      description: "The derivative as a limit of secant slopes, plus the power, constant, and trig rules.",
    },
    {
      key: "product-quotient",
      name: "Product & Quotient Rules",
      description: "Differentiating products and quotients of functions, and deciding which rule applies first.",
    },
    {
      key: "chain-rule",
      name: "Chain Rule & Implicit Differentiation",
      description: "Differentiating compositions of functions and curves that are not solved for y.",
    },
    {
      key: "applications",
      name: "Related Rates & Optimization",
      description: "Using derivatives to connect changing quantities and to find maximum and minimum values.",
    },
    {
      key: "integrals",
      name: "Integrals & the FTC",
      description: "Antiderivatives, definite integrals, and the Fundamental Theorem linking them to derivatives.",
    },
  ],
  documents: [
    {
      key: "lec9",
      title: "Lecture 9 — The Chain Rule & Implicit Differentiation",
      filename: "Lecture 9 - Chain Rule.pdf",
      kind: "notes",
      sections: [
        {
          locator: "p. 1",
          heading: "Why We Need the Chain Rule",
          text: "Many functions we meet are compositions: one function applied to the output of another. For example, h(x) = (3x + 1)^5 is the outer function u^5 applied to the inner function u = 3x + 1. Expanding the power is possible but painful, and for functions like sin(x^2) or e^(4x) there is no expansion that helps. The chain rule gives a direct way to differentiate any composition using the derivatives of its pieces. The key idea is that rates of change multiply: if u changes 3 times as fast as x, and y changes 5u^4 times as fast as u, then y changes (5u^4)(3) times as fast as x.",
        },
        {
          locator: "p. 2",
          heading: "Composition of Functions",
          text: "A composite function (f ∘ g)(x) = f(g(x)) feeds the output of g into f. We call g the inner function and f the outer function. To decompose a function, ask: what is computed last? In sqrt(x^2 + 9), the last operation is the square root, so the outer function is f(u) = sqrt(u) and the inner function is g(x) = x^2 + 9. Decomposition is not unique, but choosing the inner function as the expression inside the outermost operation almost always works best. Practice identifying the layers before differentiating, because most chain rule errors come from misidentifying the inner function.",
        },
        {
          locator: "p. 3",
          heading: "Statement of the Chain Rule",
          text: "If g is differentiable at x and f is differentiable at g(x), then the composite function f(g(x)) is differentiable at x and its derivative is f'(g(x)) · g'(x). In words: differentiate the outer function, leave the inside alone, then multiply by the derivative of the inside. A useful phrase is 'derivative of the outside, evaluated at the inside, times the derivative of the inside.' Both factors are required; dropping the factor g'(x) is the single most common chain rule mistake.",
        },
        {
          locator: "p. 4",
          heading: "Leibniz Notation",
          text: "If y = f(u) and u = g(x), the chain rule can be written dy/dx = (dy/du)(du/dx). This form looks like fractions cancelling, which makes it easy to remember, although dy/du and du/dx are not actually fractions. Leibniz notation is especially helpful in applied problems where variables carry units: if dy/du is measured in meters per second and du/dx in seconds per kilogram, the product has units of meters per kilogram. Always write the final answer in terms of x by substituting u = g(x) back in.",
        },
        {
          locator: "p. 5",
          heading: "Worked Example: Powers of Functions",
          text: "Differentiate h(x) = (3x + 1)^5. The outer function is u^5 and the inner function is u = 3x + 1. The derivative of the outer function is 5u^4 and the derivative of the inner function is 3. Therefore h'(x) = 5(3x + 1)^4 · 3 = 15(3x + 1)^4. This pattern is called the general power rule: the derivative of [g(x)]^n is n[g(x)]^(n-1) g'(x). For example, the derivative of sqrt(x^2 + 9) = (x^2 + 9)^(1/2) is (1/2)(x^2 + 9)^(-1/2) · 2x = x / sqrt(x^2 + 9).",
        },
        {
          locator: "p. 6",
          heading: "Worked Example: Trig and Exponential Compositions",
          text: "For y = sin(x^2), the outer function is sin u and the inner function is u = x^2, so dy/dx = cos(x^2) · 2x. For y = e^(4x), the derivative is e^(4x) · 4 = 4e^(4x). In general, the derivative of e^(g(x)) is e^(g(x)) g'(x), and the derivative of sin(g(x)) is cos(g(x)) g'(x). Notice that cos(x^2) · 2x is not the same as cos(2x); the inner function stays unchanged inside the outer derivative. Similarly, the derivative of cos(5x) is -5 sin(5x), not -sin(5).",
        },
        {
          locator: "p. 7",
          heading: "Nested Chains",
          text: "Some functions have three or more layers. To differentiate y = sin^3(4x) = [sin(4x)]^3, peel the layers from the outside in. The outermost layer is a cube, the middle layer is sine, and the innermost layer is 4x. Differentiating each layer and multiplying gives dy/dx = 3[sin(4x)]^2 · cos(4x) · 4 = 12 sin^2(4x) cos(4x). Each layer contributes exactly one factor. A good check is to count the layers before you start and confirm your answer has the same number of factors.",
        },
        {
          locator: "p. 8",
          heading: "Combining the Chain Rule with Other Rules",
          text: "The chain rule often appears inside the product or quotient rule. To differentiate f(x) = x^2 e^(3x), use the product rule first: f'(x) = 2x · e^(3x) + x^2 · 3e^(3x) = e^(3x)(2x + 3x^2). The chain rule is used only on the factor e^(3x). Decide which rule applies at the top level by asking what operation is performed last, apply that rule, and then use the chain rule on any composite pieces that appear.",
        },
        {
          locator: "p. 9",
          heading: "Implicit Differentiation",
          text: "Some curves, such as the circle x^2 + y^2 = 25, are not given in the form y = f(x). Implicit differentiation treats y as an unknown function of x and differentiates both sides of the equation with respect to x. Every time we differentiate an expression containing y, the chain rule produces a factor of dy/dx. For the circle, 2x + 2y(dy/dx) = 0, so dy/dx = -x/y. At the point (3, 4), the slope of the tangent line is -3/4. Always solve for dy/dx after differentiating both sides.",
        },
        {
          locator: "p. 10",
          heading: "Implicit Differentiation with Products",
          text: "Terms that multiply x and y require the product rule. For x^3 + xy + y^3 = 7, differentiating gives 3x^2 + (y + x dy/dx) + 3y^2 dy/dx = 0. Collect the dy/dx terms on one side: (x + 3y^2) dy/dx = -3x^2 - y. Therefore dy/dx = -(3x^2 + y)/(x + 3y^2). A common error is differentiating xy as 1 · dy/dx or forgetting the dy/dx attached to y^3. The answer may contain both x and y, which is expected for implicit curves.",
        },
        {
          locator: "p. 11",
          heading: "Derivatives of Inverse Functions and Logarithms",
          text: "Implicit differentiation explains the derivative of ln x. If y = ln x, then e^y = x. Differentiating both sides gives e^y (dy/dx) = 1, so dy/dx = 1/e^y = 1/x. Combining with the chain rule, the derivative of ln(g(x)) is g'(x)/g(x). For example, the derivative of ln(x^2 + 1) is 2x/(x^2 + 1). The same strategy gives the derivative of arctan x: if y = arctan x, then tan y = x, so sec^2(y) dy/dx = 1 and dy/dx = 1/(1 + x^2).",
        },
        {
          locator: "p. 12",
          heading: "Preview: Related Rates",
          text: "Related rates problems apply the chain rule to quantities that change with time. If a spherical balloon has volume V = (4/3)πr^3, differentiating with respect to time t gives dV/dt = 4πr^2 (dr/dt). If air is pumped in at 100 cubic centimeters per second, then when r = 5 cm we have 100 = 4π(25)(dr/dt), so dr/dt = 1/π ≈ 0.318 cm/s. The strategy is: draw a picture, write an equation relating the quantities, differentiate with respect to t, and only then substitute the known values.",
        },
      ],
    },
  ],
  posts: [
    // ───────────────────────────── Concepts ─────────────────────────────
    {
      type: "concept",
      title: "What the chain rule really says",
      topic: "chain-rule",
      difficulty: 2,
      caption: "Compositions are everywhere — the chain rule is how you differentiate them. 🔗 #chainrule",
      tags: ["chain rule", "composition"],
      payload: {
        headline: "Rates of change multiply through every layer of a function",
        points: [
          "A composition applies one function to another's output: $f(g(x))$",
          "Derivative = outer derivative (inside untouched) × inner derivative",
          "If $u$ moves 3× as fast as $x$ and $y$ moves $5u^4$× as fast as $u$, multiply",
        ],
        explanation:
          "Think of $h(x) = (3x+1)^5$ as two machines in a row: first $u = 3x + 1$, then $y = u^5$. A small nudge in $x$ gets amplified by $\\frac{du}{dx} = 3$ in the first machine and by $\\frac{dy}{du} = 5u^4$ in the second, so the total amplification is the product $5u^4 \\cdot 3 = 15(3x+1)^4$. That multiplication of rates *is* the chain rule.",
        example: "$\\frac{d}{dx}(3x+1)^5 = 5(3x+1)^4 \\cdot 3 = 15(3x+1)^4$",
        realWorld:
          "If temperature changes 2 °C per km of altitude and a balloon rises 0.5 km per minute, the temperature it feels changes $2 \\times 0.5 = 1$ °C per minute.",
        check: {
          question: "If $\\frac{dy}{du} = 4$ and $\\frac{du}{dx} = 3$, what is $\\frac{dy}{dx}$?",
          options: ["$7$", "$12$", "$\\frac{4}{3}$", "$1$"],
          correctIndex: 1,
          explanation: "Rates multiply: $\\frac{dy}{dx} = \\frac{dy}{du}\\cdot\\frac{du}{dx} = 4 \\cdot 3 = 12$.",
        },
      },
      source: { doc: "lec9", locator: "p. 1", excerpt: "The key idea is that rates of change multiply" },
    },
    {
      type: "concept",
      title: "Spotting the inner function",
      topic: "chain-rule",
      difficulty: 1,
      caption: "Most chain rule errors start here. Find the layers first 🧅",
      tags: ["chain rule"],
      payload: {
        headline: "Ask “what's computed last?” — that's the outer function",
        points: [
          "In $\\sqrt{x^2+9}$ the last step is the square root → outer $f(u)=\\sqrt{u}$",
          "Whatever sits inside the outermost operation is the inner function",
          "Name the layers before you differentiate anything",
        ],
        explanation:
          "To decompose $h(x) = f(g(x))$, imagine evaluating it on a calculator. For $\\sqrt{x^2 + 9}$ you would square $x$, add 9, and take the square root *last*. The last operation is the outer function $f(u) = \\sqrt{u}$, and everything fed into it, $g(x) = x^2 + 9$, is the inner function. Decomposition isn't unique, but this habit picks the right split almost every time.",
        example: "$e^{\\sin x}$: the last step is $e^{(\\cdot)}$, so outer $= e^u$ and inner $= \\sin x$.",
        check: {
          question: "In $\\cos(5x^3)$, what is the inner function?",
          options: ["$\\cos u$", "$5x^3$", "$x^3$", "$5x$"],
          correctIndex: 1,
          explanation: "The cosine is applied last, so the inner function is everything inside it: $5x^3$.",
        },
      },
      source: {
        doc: "lec9",
        locator: "p. 2",
        excerpt: "most chain rule errors come from misidentifying the inner function",
      },
    },
    {
      type: "concept",
      title: "The derivative is a slope",
      topic: "derivative-basics",
      difficulty: 2,
      caption: "Every derivative rule comes from this one limit. 📐 #derivatives",
      tags: ["derivative", "tangent line"],
      payload: {
        headline: "The derivative is the slope of the tangent line",
        points: [
          "Secant slope: $\\frac{f(x+h)-f(x)}{h}$ over a small interval",
          "Shrink $h \\to 0$ and the secant line becomes the tangent line",
          "$f'(a)$ is the instantaneous rate of change at $x=a$",
        ],
        explanation:
          "The average rate of change of $f$ between $x$ and $x+h$ is the slope of the secant line through those two points. As $h$ shrinks toward 0, the secant line pivots into the tangent line, and its slope approaches a single number: the derivative $$f'(x) = \\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h}.$$ For $f(x) = x^2$ this gives $\\frac{(x+h)^2 - x^2}{h} = 2x + h \\to 2x$.",
        realWorld:
          "A speedometer shows the derivative of position: your speed right now, not your average over the trip.",
        check: {
          question: "Using the limit definition, what is $f'(x)$ for $f(x) = x^2$?",
          options: ["$x$", "$2x$", "$x^2$", "$2x + h$"],
          correctIndex: 1,
          explanation: "$\\frac{(x+h)^2-x^2}{h} = 2x + h$, and as $h \\to 0$ this approaches $2x$.",
        },
      },
    },
    {
      type: "concept",
      title: "What a limit really means",
      topic: "limits",
      difficulty: 1,
      caption: "Limits are the foundation of all of calculus 🧱",
      tags: ["limits"],
      payload: {
        headline: "A limit is where f(x) is heading, not where it is",
        points: [
          "$\\lim_{x\\to a} f(x) = L$: outputs get arbitrarily close to $L$ as $x \\to a$",
          "$f(a)$ can be undefined — or different — and the limit still exists",
          "Left and right limits must agree for the limit to exist",
        ],
        explanation:
          "Consider $f(x) = \\frac{x^2 - 4}{x - 2}$. At $x = 2$ it's undefined ($\\frac{0}{0}$), but for every other $x$ it simplifies to $x + 2$. As $x$ approaches 2 from either side, $f(x)$ approaches 4, so $\\lim_{x\\to 2} f(x) = 4$ even though $f(2)$ does not exist. Limits describe behavior *near* a point, not *at* it.",
        check: {
          question: "What is $\\lim_{x\\to 3} \\frac{x^2-9}{x-3}$?",
          options: ["$0$", "$3$", "$6$", "Does not exist"],
          correctIndex: 2,
          explanation: "Factor: $\\frac{(x-3)(x+3)}{x-3} = x + 3 \\to 6$ as $x \\to 3$.",
        },
      },
    },
    {
      type: "concept",
      title: "Implicit differentiation in one idea",
      topic: "chain-rule",
      difficulty: 3,
      caption: "No need to solve for y first. Just differentiate everything. ✨ #implicit",
      tags: ["implicit differentiation", "chain rule"],
      payload: {
        headline: "Treat y as a function of x — every y-term earns a dy/dx",
        points: [
          "Differentiate both sides of the equation with respect to $x$",
          "Chain rule: $\\frac{d}{dx}\\,y^2 = 2y\\,\\frac{dy}{dx}$",
          "Collect the $\\frac{dy}{dx}$ terms, then solve for $\\frac{dy}{dx}$",
        ],
        explanation:
          "Curves like $x^2 + y^2 = 25$ aren't written as $y = f(x)$, but locally $y$ still depends on $x$. So when you differentiate $y^2$, you're really differentiating $[y(x)]^2$, and the chain rule gives $2y\\frac{dy}{dx}$. For the circle: $2x + 2y\\frac{dy}{dx} = 0$, so $\\frac{dy}{dx} = -\\frac{x}{y}$. The answer can contain both $x$ and $y$.",
        example: "At $(3,4)$ on $x^2+y^2=25$: $\\frac{dy}{dx} = -\\frac{3}{4}$.",
      },
      source: {
        doc: "lec9",
        locator: "p. 9",
        excerpt: "Every time we differentiate an expression containing y, the chain rule produces a factor of dy/dx.",
      },
    },
    {
      type: "concept",
      title: "The Fundamental Theorem of Calculus",
      topic: "integrals",
      difficulty: 3,
      caption: "The bridge between the two halves of calculus 🌉 #FTC",
      tags: ["FTC", "integrals"],
      payload: {
        headline: "Differentiation and integration undo each other",
        points: [
          "Part 1: $\\frac{d}{dx}\\int_a^x f(t)\\,dt = f(x)$",
          "Part 2: $\\int_a^b f(x)\\,dx = F(b) - F(a)$ where $F' = f$",
          "Areas become easy once you can find an antiderivative",
        ],
        explanation:
          "The definite integral $\\int_a^b f(x)\\,dx$ is defined as a limit of Riemann sums — a total accumulation. The FTC says you don't have to compute those sums: find any antiderivative $F$ (so $F' = f$) and evaluate $F(b) - F(a)$. Part 1 says the accumulation function $A(x) = \\int_a^x f(t)\\,dt$ changes at rate $f(x)$.",
        example: "$\\int_0^3 x^2\\,dx = \\left[\\frac{x^3}{3}\\right]_0^3 = 9 - 0 = 9$",
        realWorld:
          "Integrate a velocity curve from $t=a$ to $t=b$ and you get the net change in position over that time.",
        check: {
          question: "What is $\\frac{d}{dx}\\int_1^x \\cos(t^2)\\,dt$?",
          options: ["$\\cos(x^2)$", "$\\sin(x^2)$", "$2x\\cos(x^2)$", "$\\cos(x^2) - \\cos(1)$"],
          correctIndex: 0,
          explanation:
            "By FTC Part 1, differentiating the accumulation function returns the integrand evaluated at $x$: $\\cos(x^2)$.",
        },
      },
    },

    // ───────────────────────────── Equations ─────────────────────────────
    {
      type: "equation",
      title: "The Chain Rule",
      topic: "chain-rule",
      difficulty: 2,
      caption: "Save this one. You'll use it in every chapter after this. 🔖",
      tags: ["chain rule", "formula"],
      payload: {
        name: "Chain Rule",
        latex: "\\frac{d}{dx}\\,f\\big(g(x)\\big) = f'\\big(g(x)\\big)\\cdot g'(x)",
        variables: [
          { symbol: "f", meaning: "Outer function (the operation applied last)" },
          { symbol: "g", meaning: "Inner function (what's fed into f)" },
          {
            symbol: "f'\\big(g(x)\\big)",
            meaning: "Derivative of the outer function, evaluated at the inner function",
          },
          { symbol: "g'(x)", meaning: "Derivative of the inner function" },
        ],
        explanation:
          "Differentiate the outer function, leave the inside alone, then multiply by the derivative of the inside. Requires $g$ differentiable at $x$ and $f$ differentiable at $g(x)$.",
        whenToUse:
          "Any time one function is plugged into another: powers of expressions, $\\sin(\\text{stuff})$, $e^{\\text{stuff}}$, $\\ln(\\text{stuff})$.",
        pitfalls:
          "Don't drop $g'(x)$, and don't change the inside: $\\frac{d}{dx}\\sin(x^2) = \\cos(x^2)\\cdot 2x$, not $\\cos(2x)$.",
      },
      source: {
        doc: "lec9",
        locator: "p. 3",
        excerpt:
          "differentiate the outer function, leave the inside alone, then multiply by the derivative of the inside",
      },
    },
    {
      type: "equation",
      title: "Chain rule in Leibniz notation",
      topic: "chain-rule",
      difficulty: 2,
      caption: "The version that makes units (and related rates) click. ⚙️",
      payload: {
        name: "Chain Rule (Leibniz form)",
        latex: "\\frac{dy}{dx} = \\frac{dy}{du}\\cdot\\frac{du}{dx}",
        variables: [
          { symbol: "y", meaning: "Output, written as a function of u: y = f(u)" },
          { symbol: "u", meaning: "Intermediate variable, u = g(x)" },
          { symbol: "x", meaning: "Input variable" },
        ],
        explanation:
          "It looks like fractions cancelling — great for remembering, but $\\frac{dy}{du}$ and $\\frac{du}{dx}$ aren't actually fractions. Units multiply the same way, which makes this form ideal for applied problems.",
        whenToUse:
          "Related rates and applied problems with units; chains of three or more variables, e.g. $\\frac{dy}{dx} = \\frac{dy}{du}\\frac{du}{dv}\\frac{dv}{dx}$.",
        pitfalls: "Finish by substituting $u = g(x)$ back in so the answer is written in terms of $x$.",
      },
      source: { doc: "lec9", locator: "p. 4", excerpt: "although dy/du and du/dx are not actually fractions" },
    },
    {
      type: "equation",
      title: "The General Power Rule",
      topic: "chain-rule",
      difficulty: 2,
      caption: "Power rule + chain rule = the rule you'll use most. 💪",
      payload: {
        name: "General Power Rule",
        latex: "\\frac{d}{dx}\\big[g(x)\\big]^n = n\\big[g(x)\\big]^{n-1}\\, g'(x)",
        variables: [
          { symbol: "g(x)", meaning: "Inner function being raised to a power" },
          { symbol: "n", meaning: "Any real exponent (roots work too: n = 1/2)" },
          { symbol: "g'(x)", meaning: "Derivative of the inner function — the chain rule factor" },
        ],
        explanation:
          "The power rule plus the chain rule. Example: $\\frac{d}{dx}\\sqrt{x^2+9} = \\frac{1}{2}(x^2+9)^{-1/2}\\cdot 2x = \\frac{x}{\\sqrt{x^2+9}}$.",
        whenToUse: "Powers and roots of expressions: $(3x+1)^5$, $\\sqrt{1-x^2}$, $\\frac{1}{(x^2+1)^3}$.",
        pitfalls: "Lower the exponent by one but keep the inside unchanged — then multiply by $g'(x)$.",
      },
      source: { doc: "lec9", locator: "p. 5", excerpt: "This pattern is called the general power rule" },
    },
    {
      type: "equation",
      title: "Limit definition of the derivative",
      topic: "derivative-basics",
      difficulty: 2,
      caption: "Where every derivative rule comes from. 🧪",
      payload: {
        name: "Definition of the Derivative",
        latex: "f'(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}",
        variables: [
          { symbol: "h", meaning: "Width of the interval; shrinks to 0" },
          { symbol: "f(x+h)-f(x)", meaning: "Change in output (the rise)" },
          { symbol: "f'(x)", meaning: "Instantaneous rate of change / slope of the tangent line at x" },
        ],
        explanation:
          "The slope of the secant line through $(x, f(x))$ and $(x+h, f(x+h))$, in the limit as the two points merge. Every differentiation rule is derived from this definition.",
        whenToUse: "Proving rules, differentiating from first principles, or when a problem says “use the definition”.",
        pitfalls: "Expand and simplify *before* letting $h \\to 0$; plugging in $h = 0$ immediately gives $\\frac{0}{0}$.",
      },
    },

    // ───────────────────────────── Multiple choice ─────────────────────────────
    {
      type: "mcq",
      title: "Derivative of sin(x²)",
      topic: "chain-rule",
      difficulty: 2,
      caption: "Quick one 👀 Can you get it in under 10 seconds?",
      payload: {
        question: "What is $\\frac{d}{dx}\\sin(x^2)$?",
        options: ["$\\cos(x^2)$", "$2x\\cos(x^2)$", "$\\cos(2x)$", "$-2x\\cos(x^2)$"],
        correctIndex: 1,
        explanation:
          "Outer function $\\sin u$, inner $u = x^2$. Outer derivative evaluated at the inside: $\\cos(x^2)$. Times the inner derivative $2x$: $2x\\cos(x^2)$.",
        optionExplanations: [
          "Missing the inner derivative $2x$ — the most common chain rule slip.",
          "Correct: $\\cos(x^2)\\cdot 2x$.",
          "The inside must stay $x^2$; you multiply by its derivative, you don't replace it.",
          "The derivative of $\\sin$ is $+\\cos$; the minus sign belongs to the derivative of $\\cos$.",
        ],
        hint: "Outer: $\\sin u$. Inner: $u = x^2$.",
      },
      source: {
        doc: "lec9",
        locator: "p. 6",
        excerpt: "the inner function stays unchanged inside the outer derivative",
      },
    },
    {
      type: "mcq",
      title: "Differentiate (3x + 1)⁵",
      topic: "chain-rule",
      difficulty: 1,
      caption: "General power rule warm-up 🔥",
      payload: {
        question: "Find $h'(x)$ for $h(x) = (3x+1)^5$.",
        options: ["$5(3x+1)^4$", "$3(3x+1)^5$", "$15(3x+1)^4$", "$15(3x)^4$"],
        correctIndex: 2,
        explanation:
          "Outer $u^5 \\to 5u^4$; inner $3x+1 \\to 3$. So $h'(x) = 5(3x+1)^4 \\cdot 3 = 15(3x+1)^4$.",
        optionExplanations: [
          "You forgot to multiply by the inner derivative, 3.",
          "The exponent must drop by one, and the 5 comes down in front.",
          "Correct.",
          "The inside is $3x+1$ — the $+1$ can't disappear.",
        ],
      },
      source: {
        doc: "lec9",
        locator: "p. 5",
        excerpt: "The derivative of the outer function is 5u^4 and the derivative of the inner function is 3.",
      },
    },
    {
      type: "mcq",
      title: "Tangent slope on a circle",
      topic: "chain-rule",
      difficulty: 3,
      caption: "Implicit differentiation in action ⭕",
      payload: {
        question: "On the circle $x^2 + y^2 = 25$, what is the slope of the tangent line at $(3, 4)$?",
        options: ["$\\frac{3}{4}$", "$-\\frac{4}{3}$", "$0$", "$-\\frac{3}{4}$"],
        correctIndex: 3,
        explanation:
          "Differentiate implicitly: $2x + 2y\\frac{dy}{dx} = 0 \\Rightarrow \\frac{dy}{dx} = -\\frac{x}{y}$. At $(3,4)$: $-\\frac{3}{4}$.",
        optionExplanations: [
          "Sign error — on the upper-right part of the circle the curve is falling.",
          "That's $-\\frac{y}{x}$ — you swapped $x$ and $y$.",
          "The tangent is horizontal only at $(0, \\pm 5)$.",
          "Correct: $-\\frac{x}{y} = -\\frac{3}{4}$.",
        ],
        hint: "Differentiate both sides; $\\frac{d}{dx}y^2 = 2y\\frac{dy}{dx}$.",
      },
      source: {
        doc: "lec9",
        locator: "p. 9",
        excerpt: "At the point (3, 4), the slope of the tangent line is -3/4.",
      },
    },
    {
      type: "mcq",
      title: "Derivative of ln(x² + 1)",
      topic: "chain-rule",
      difficulty: 2,
      payload: {
        question: "What is $\\frac{d}{dx}\\ln(x^2+1)$?",
        options: ["$\\frac{2x}{x^2+1}$", "$\\frac{1}{x^2+1}$", "$\\frac{1}{2x}$", "$2x\\ln(x^2+1)$"],
        correctIndex: 0,
        explanation:
          "$\\frac{d}{dx}\\ln(g(x)) = \\frac{g'(x)}{g(x)}$. With $g(x) = x^2+1$: $\\frac{2x}{x^2+1}$.",
        optionExplanations: [
          "Correct: inner derivative over inner function.",
          "You forgot the inner derivative $2x$.",
          "That's $\\frac{1}{g'(x)}$ — the derivative goes in the numerator and $g$ in the denominator.",
          "Treats $\\ln$ like a product; the derivative of $\\ln u$ is a reciprocal, $\\frac{1}{u}$.",
        ],
      },
      source: { doc: "lec9", locator: "p. 11", excerpt: "the derivative of ln(g(x)) is g'(x)/g(x)" },
    },
    {
      type: "mcq",
      title: "Product rule: x³ cos x",
      topic: "product-quotient",
      difficulty: 2,
      caption: "Two factors → two terms. ✌️",
      payload: {
        question: "Which is $\\frac{d}{dx}\\left[x^3\\cos x\\right]$?",
        options: [
          "$-3x^2\\sin x$",
          "$3x^2\\cos x - x^3\\sin x$",
          "$3x^2\\cos x + x^3\\sin x$",
          "$x^3\\cos x - 3x^2\\sin x$",
        ],
        correctIndex: 1,
        explanation:
          "Product rule $(fg)' = f'g + fg'$ with $f = x^3$, $g = \\cos x$: $3x^2\\cos x + x^3(-\\sin x)$.",
        optionExplanations: [
          "That's the product of the derivatives — not the product rule.",
          "Correct.",
          "Sign error: $(\\cos x)' = -\\sin x$.",
          "The derivatives are attached to the wrong factors.",
        ],
      },
    },
    {
      type: "mcq",
      title: "The famous sin x / x limit",
      topic: "limits",
      difficulty: 2,
      author: "emma.r",
      caption: "this limit shows up on literally every exam 😭 don't sleep on it",
      payload: {
        question: "$\\lim_{x\\to 0}\\frac{\\sin x}{x} = \\;?$",
        options: ["$0$", "$\\infty$", "$1$", "Does not exist"],
        correctIndex: 2,
        explanation:
          "Near 0, $\\sin x \\approx x$ (with $x$ in radians), so the ratio approaches 1. It's proven with the Squeeze Theorem using $\\cos x \\le \\frac{\\sin x}{x} \\le 1$ for $x$ near 0.",
        optionExplanations: [
          "Numerator and denominator both → 0; $\\frac{0}{0}$ is indeterminate, not 0.",
          "The denominator isn't outrunning the numerator — they shrink at the same rate.",
          "Correct (in radians!).",
          "The left and right limits both equal 1, so the limit exists.",
        ],
      },
    },

    // ───────────────────────────── True / false ─────────────────────────────
    {
      type: "truefalse",
      title: "Derivative of cos(5x)",
      topic: "chain-rule",
      difficulty: 1,
      payload: {
        statement: "$\\frac{d}{dx}\\cos(5x) = -\\sin(5)$",
        answer: false,
        explanation:
          "The inside stays $5x$, and you multiply by its derivative, 5: $\\frac{d}{dx}\\cos(5x) = -5\\sin(5x)$.",
      },
      source: { doc: "lec9", locator: "p. 6", excerpt: "the derivative of cos(5x) is -5 sin(5x), not -sin(5)" },
    },
    {
      type: "truefalse",
      title: "Differentiable means continuous",
      topic: "derivative-basics",
      difficulty: 2,
      payload: {
        statement: "If $f$ is differentiable at $x = a$, then $f$ must be continuous at $x = a$.",
        answer: true,
        explanation:
          "Differentiability implies continuity. The converse is false: $f(x) = |x|$ is continuous at 0 but has a corner there, so it is not differentiable at 0.",
      },
    },
    {
      type: "truefalse",
      title: "Antiderivative of x²",
      topic: "integrals",
      difficulty: 1,
      payload: {
        statement: "$\\int x^2\\,dx = 2x + C$",
        answer: false,
        explanation:
          "That's the derivative. Reverse the power rule: raise the exponent by one and divide by the new exponent, so $\\int x^2\\,dx = \\frac{x^3}{3} + C$.",
      },
    },

    // ───────────────────────────── Fill in the blank ─────────────────────────────
    {
      type: "fillblank",
      title: "Implicit derivative of y³",
      topic: "chain-rule",
      difficulty: 2,
      payload: {
        text: "Differentiating implicitly with respect to $x$: $\\frac{d}{dx}\\,y^3 = 3y^2 \\cdot$ ____",
        answers: ["dy/dx", "y'", "dy / dx", "dydx"],
        explanation:
          "$y$ is a function of $x$, so the chain rule multiplies by the derivative of the inside, $\\frac{dy}{dx}$: $\\frac{d}{dx}y^3 = 3y^2\\frac{dy}{dx}$.",
        hint: "What's the inner function when you differentiate $[y(x)]^3$?",
      },
      source: { doc: "lec9", locator: "p. 10", excerpt: "forgetting the dy/dx attached to y^3" },
    },
    {
      type: "fillblank",
      title: "Layers and factors",
      topic: "chain-rule",
      difficulty: 1,
      payload: {
        text: "When differentiating a nested composition like $\\sin^3(4x)$, each layer contributes exactly one ____ to the derivative.",
        answers: ["factor", "multiplicative factor"],
        explanation:
          "$\\frac{d}{dx}\\sin^3(4x) = 3\\sin^2(4x)\\cdot\\cos(4x)\\cdot 4$ — three layers (cube, sine, $4x$), three factors.",
      },
      source: { doc: "lec9", locator: "p. 7", excerpt: "Each layer contributes exactly one factor." },
    },
    {
      type: "fillblank",
      title: "Power rule warm-up",
      topic: "derivative-basics",
      difficulty: 1,
      payload: {
        text: "By the power rule, $\\frac{d}{dx}x^n = nx^{n-1}$, so the derivative of $x^7$ is ____.",
        answers: ["7x^6", "7x⁶", "7*x^6", "7 x^6"],
        explanation: "Bring the exponent down and reduce it by one: $7x^6$.",
      },
    },

    // ───────────────────────────── Calculations ─────────────────────────────
    {
      type: "numeric",
      title: "Slope of (3x+1)⁵ at x = 0",
      topic: "chain-rule",
      difficulty: 2,
      payload: {
        question: "Let $h(x) = (3x+1)^5$. What is the slope of the tangent line at $x = 0$?",
        answer: 15,
        tolerance: 0.001,
        steps: [
          "Outer function $u^5$, inner function $u = 3x+1$.",
          "$h'(x) = 5(3x+1)^4\\cdot 3 = 15(3x+1)^4$.",
          "At $x = 0$: $15(1)^4 = 15$.",
        ],
        commonMistakes: [
          {
            answer: 5,
            explanation:
              "You forgot the inner derivative: $5(3x+1)^4$ at $x=0$ gives 5. Multiply by $\\frac{d}{dx}(3x+1) = 3$.",
          },
          {
            answer: 1,
            explanation: "That's $h(0)$, the function value. The slope is $h'(0)$.",
          },
        ],
        hint: "Use the general power rule, then plug in $x = 0$.",
      },
      source: { doc: "lec9", locator: "p. 5", excerpt: "the derivative of [g(x)]^n is n[g(x)]^(n-1) g'(x)" },
    },
    {
      type: "numeric",
      title: "Inflating a spherical balloon",
      topic: "applications",
      difficulty: 3,
      caption: "Classic related rates 🎈 Differentiate first, substitute second.",
      tags: ["related rates"],
      payload: {
        question:
          "Air is pumped into a spherical balloon at $100\\ \\text{cm}^3/\\text{s}$. How fast is the radius increasing when $r = 5$ cm? (Use $V = \\tfrac{4}{3}\\pi r^3$.)",
        answer: 0.3183,
        tolerance: 0.01,
        units: "cm/s",
        steps: [
          "Relate the quantities: $V = \\frac{4}{3}\\pi r^3$.",
          "Differentiate with respect to $t$ (chain rule!): $\\frac{dV}{dt} = 4\\pi r^2\\frac{dr}{dt}$.",
          "Substitute $\\frac{dV}{dt} = 100$ and $r = 5$: $100 = 4\\pi(25)\\frac{dr}{dt} = 100\\pi\\frac{dr}{dt}$.",
          "Solve: $\\frac{dr}{dt} = \\frac{1}{\\pi} \\approx 0.318$ cm/s.",
        ],
        commonMistakes: [
          {
            answer: 7.958,
            explanation:
              "You solved $4\\pi\\frac{dr}{dt} = 100$ — the $r^2$ from differentiating $r^3$ must be evaluated at $r = 5$.",
          },
          {
            answer: 1.592,
            explanation:
              "You used $r$ instead of $r^2$: $4\\pi(5)\\frac{dr}{dt} = 100$. Differentiating $r^3$ gives $3r^2$.",
          },
          {
            answer: 0.191,
            explanation:
              "You divided the rate by the volume $\\frac{4}{3}\\pi(5)^3$ instead of differentiating. Rates are related by $\\frac{dV}{dt} = 4\\pi r^2\\frac{dr}{dt}$.",
          },
        ],
        hint: "Differentiate $V = \\frac{4}{3}\\pi r^3$ with respect to time before plugging in $r = 5$.",
      },
      source: { doc: "lec9", locator: "p. 12", excerpt: "If air is pumped in at 100 cubic centimeters per second" },
    },
    {
      type: "numeric",
      title: "Implicit slope at (1, 2)",
      topic: "chain-rule",
      difficulty: 4,
      caption: "Product rule hiding inside implicit differentiation 🕵️",
      payload: {
        question:
          "The point $(1, 2)$ lies on the curve $x^2 + xy + y^2 = 7$. Find $\\frac{dy}{dx}$ at that point.",
        answer: -0.8,
        tolerance: 0.01,
        steps: [
          "Differentiate both sides with respect to $x$, using the product rule on $xy$: $2x + \\left(y + x\\frac{dy}{dx}\\right) + 2y\\frac{dy}{dx} = 0$.",
          "Collect the $\\frac{dy}{dx}$ terms: $(x + 2y)\\frac{dy}{dx} = -(2x + y)$.",
          "So $\\frac{dy}{dx} = -\\frac{2x + y}{x + 2y}$.",
          "At $(1,2)$: $-\\frac{2 + 2}{1 + 4} = -\\frac{4}{5} = -0.8$.",
        ],
        commonMistakes: [
          {
            answer: -0.4,
            explanation: "You differentiated $xy$ as just $x\\frac{dy}{dx}$. The product rule gives $y + x\\frac{dy}{dx}$.",
          },
          {
            answer: -8,
            explanation: "You forgot the $\\frac{dy}{dx}$ on $y^2$: its derivative is $2y\\frac{dy}{dx}$, not $2y$.",
          },
        ],
        hint: "$\\frac{d}{dx}(xy) = y + x\\frac{dy}{dx}$.",
      },
      source: { doc: "lec9", locator: "p. 10", excerpt: "Terms that multiply x and y require the product rule." },
    },
    {
      type: "numeric",
      title: "Area under x² from 0 to 3",
      topic: "integrals",
      difficulty: 2,
      payload: {
        question: "Evaluate $\\int_0^3 x^2\\,dx$.",
        answer: 9,
        tolerance: 0.001,
        steps: [
          "Find an antiderivative: $F(x) = \\frac{x^3}{3}$.",
          "Apply the FTC: $F(3) - F(0) = \\frac{27}{3} - 0$.",
          "$= 9$.",
        ],
        commonMistakes: [
          { answer: 27, explanation: "You raised the power but forgot to divide by the new exponent, 3." },
          { answer: 6, explanation: "You evaluated the derivative $2x$ at 3 instead of an antiderivative." },
        ],
      },
    },
    {
      type: "numeric",
      title: "Quotient rule at a point",
      topic: "product-quotient",
      difficulty: 2,
      payload: {
        question: "Let $f(x) = \\dfrac{x}{x+1}$. Find $f'(1)$.",
        answer: 0.25,
        tolerance: 0.001,
        steps: [
          "Quotient rule: $f'(x) = \\frac{(x+1)\\cdot 1 - x\\cdot 1}{(x+1)^2}$.",
          "Simplify the numerator: $f'(x) = \\frac{1}{(x+1)^2}$.",
          "At $x = 1$: $\\frac{1}{4} = 0.25$.",
        ],
        commonMistakes: [
          {
            answer: -0.25,
            explanation:
              "Numerator order flipped. It's (bottom)·(top)′ − (top)·(bottom)′, i.e. $g f' - f g'$.",
          },
          {
            answer: 1,
            explanation: "You divided the derivatives: $\\frac{(x)'}{(x+1)'} = \\frac{1}{1}$. That's not the quotient rule.",
          },
        ],
      },
    },

    // ───────────────────────────── Flashcards ─────────────────────────────
    {
      type: "flashcard",
      title: "Chain rule in words",
      topic: "chain-rule",
      difficulty: 1,
      payload: {
        front: "State the chain rule in words.",
        back: "**Derivative of the outside, evaluated at the inside, times the derivative of the inside.**\n\n$$\\frac{d}{dx}f(g(x)) = f'(g(x))\\,g'(x)$$",
      },
      source: {
        doc: "lec9",
        locator: "p. 3",
        excerpt: "derivative of the outside, evaluated at the inside, times the derivative of the inside",
      },
    },
    {
      type: "flashcard",
      title: "Derivative of e^g(x)",
      topic: "chain-rule",
      difficulty: 2,
      payload: {
        front: "$\\frac{d}{dx}\\,e^{g(x)} = \\;?$",
        back: "$e^{g(x)}\\,g'(x)$\n\nExample: $\\frac{d}{dx}e^{4x} = 4e^{4x}$",
      },
      source: { doc: "lec9", locator: "p. 6", excerpt: "the derivative of e^(g(x)) is e^(g(x)) g'(x)" },
    },
    {
      type: "flashcard",
      title: "Derivative of arctan x",
      topic: "chain-rule",
      difficulty: 3,
      payload: {
        front: "$\\frac{d}{dx}\\arctan x = \\;?$",
        back: "$\\dfrac{1}{1+x^2}$\n\nWhy: if $y = \\arctan x$ then $\\tan y = x$, so $\\sec^2 y\\,\\frac{dy}{dx} = 1$, and $\\sec^2 y = 1 + \\tan^2 y = 1 + x^2$.",
        hint: "Start from $\\tan y = x$ and differentiate implicitly.",
      },
      source: { doc: "lec9", locator: "p. 11", excerpt: "The same strategy gives the derivative of arctan x" },
    },
    {
      type: "flashcard",
      title: "Continuity checklist",
      topic: "limits",
      difficulty: 1,
      payload: {
        front: "What three conditions make $f$ continuous at $x = a$?",
        back: "1. $f(a)$ is defined\n2. $\\lim_{x\\to a} f(x)$ exists\n3. $\\lim_{x\\to a} f(x) = f(a)$",
      },
    },
    {
      type: "flashcard",
      title: "Integral of 1/x",
      topic: "integrals",
      difficulty: 1,
      author: "maya.codes",
      caption: "the power rule breaks at n = −1, so this one's worth memorizing 🧠",
      payload: {
        front: "$\\int \\frac{1}{x}\\,dx = \\;?$",
        back: "$\\ln|x| + C$\n\nThe absolute value matters because $\\frac{1}{x}$ is defined for negative $x$ too.",
      },
    },
    {
      type: "flashcard",
      title: "Quotient rule mnemonic",
      topic: "product-quotient",
      difficulty: 1,
      author: "liam.k",
      caption: "my calc TA taught us this and I've never forgotten it 🎵",
      payload: {
        front: "What's the mnemonic for the quotient rule?",
        back: "**“Low d-high minus high d-low, over the square of what's below.”**\n\n$$\\left(\\frac{f}{g}\\right)' = \\frac{g\\,f' - f\\,g'}{g^2}$$",
      },
    },

    // ───────────────────────────── Common mistakes ─────────────────────────────
    {
      type: "mistake",
      title: "Forgetting the inner derivative",
      topic: "chain-rule",
      difficulty: 1,
      caption: "The #1 way to lose points on a derivatives exam. ⚠️",
      payload: {
        wrong: "$\\frac{d}{dx}(3x+1)^5 = 5(3x+1)^4$",
        right: "$\\frac{d}{dx}(3x+1)^5 = 5(3x+1)^4\\cdot 3 = 15(3x+1)^4$",
        why: "The power rule handles the outer layer only. The inside, $3x+1$, is itself changing with $x$ (at rate 3), and the chain rule requires multiplying by that rate. Dropping $g'(x)$ is the most common chain rule error.",
        tip: "Before you move on, ask: “Did I multiply by the derivative of every inside?”",
      },
      source: {
        doc: "lec9",
        locator: "p. 3",
        excerpt: "dropping the factor g'(x) is the single most common chain rule mistake",
      },
    },
    {
      type: "mistake",
      title: "Product ≠ product of derivatives",
      topic: "product-quotient",
      difficulty: 1,
      author: "maya.codes",
      caption: "I lost 6 points on a quiz for this. Learn from my pain 💀",
      payload: {
        wrong: "$\\frac{d}{dx}[f(x)g(x)] = f'(x)\\,g'(x)$",
        right: "$\\frac{d}{dx}[f(x)g(x)] = f'(x)\\,g(x) + f(x)\\,g'(x)$",
        why: "Quick check with $f = g = x$: the product is $x^2$ with derivative $2x$, but $f'g' = 1 \\cdot 1 = 1$. Each factor's change contributes separately, which is why there are two terms.",
        tip: "Test any rule you're unsure about on $x \\cdot x$.",
      },
    },

    // ───────────────────────────── Carousels ─────────────────────────────
    {
      type: "carousel",
      title: "Chain rule in 4 steps",
      topic: "chain-rule",
      difficulty: 2,
      caption: "Swipe through the method → save it for exam week 📌",
      payload: {
        slides: [
          {
            title: "1 · Find the last operation",
            body: "Ask what you'd compute **last**. That operation decides your top-level rule: a power, trig, exponential, product, or quotient.",
          },
          {
            title: "2 · Differentiate the outside",
            body: "Take the derivative of the outer function but **keep the inside unchanged**: $\\sin(x^2) \\to \\cos(x^2)$.",
          },
          {
            title: "3 · Multiply by the inside's derivative",
            body: "Multiply by $g'(x)$. If the inside is itself a composition, repeat — one factor per layer.",
          },
          {
            title: "4 · Simplify & sanity-check",
            body: "Count layers = count factors. Example: $\\frac{d}{dx}\\sin^3(4x) = 3\\sin^2(4x)\\cos(4x)\\cdot 4 = 12\\sin^2(4x)\\cos(4x)$.",
          },
        ],
      },
      source: {
        doc: "lec9",
        locator: "p. 8",
        excerpt: "Decide which rule applies at the top level by asking what operation is performed last",
      },
    },
    {
      type: "carousel",
      title: "Related rates game plan",
      topic: "applications",
      difficulty: 3,
      caption: "The same 5 steps work on every related rates problem. 🗺️",
      payload: {
        slides: [
          {
            title: "Draw it",
            body: "Sketch the situation and label every quantity that changes with time ($r$, $V$, $x$, $h$…).",
          },
          {
            title: "Relate it",
            body: "Write one equation connecting the quantities, e.g. $V = \\frac{4}{3}\\pi r^3$ or $x^2 + y^2 = L^2$.",
          },
          {
            title: "Differentiate in t",
            body: "Differentiate both sides with respect to $t$. Every variable gets a chain-rule factor: $\\frac{d}{dt}r^3 = 3r^2\\frac{dr}{dt}$.",
          },
          {
            title: "Then substitute",
            body: "Only now plug in the snapshot values. Substituting first freezes the variables and wipes out the rates.",
          },
          {
            title: "Answer with units",
            body: "Solve for the unknown rate and attach units, e.g. $\\frac{dr}{dt} = \\frac{1}{\\pi}$ cm/s.",
          },
        ],
      },
      source: {
        doc: "lec9",
        locator: "p. 12",
        excerpt: "The strategy is: draw a picture, write an equation relating the quantities",
      },
    },

    // ───────────────────────────── Reels ─────────────────────────────
    {
      type: "reel",
      title: "The chain rule in 30 seconds",
      topic: "chain-rule",
      difficulty: 1,
      caption: "30 seconds. One rule. Forever useful. ⏱️ #chainrule",
      payload: {
        scenes: [
          { text: "Functions inside functions?", emoji: "🪆" },
          {
            text: "Spot the layers: outer and inner",
            latex: "\\sin(\\underbrace{x^2}_{\\text{inner}})",
            emoji: "🔍",
          },
          { text: "Differentiate the outside. Leave the inside alone.", latex: "\\cos(x^2)", emoji: "1️⃣" },
          { text: "Multiply by the derivative of the inside.", latex: "\\cos(x^2)\\cdot 2x", emoji: "2️⃣" },
          {
            text: "Rates multiply. That's the whole rule.",
            latex: "\\frac{dy}{dx} = \\frac{dy}{du}\\cdot\\frac{du}{dx}",
            emoji: "✅",
          },
        ],
        summary: "Derivative of the outside (inside untouched) times the derivative of the inside.",
      },
      source: {
        doc: "lec9",
        locator: "p. 1",
        excerpt:
          "The chain rule gives a direct way to differentiate any composition using the derivatives of its pieces.",
      },
    },
    {
      type: "reel",
      title: "Secant lines become tangent lines",
      topic: "derivative-basics",
      difficulty: 2,
      author: "emma.r",
      caption: "made this for my study group, hope it helps someone 🙌 #calc1",
      payload: {
        scenes: [
          { text: "How steep is a curve at ONE point?", emoji: "🤔" },
          { text: "Pick two points and draw the secant line", latex: "\\frac{f(x+h)-f(x)}{h}", emoji: "📏" },
          { text: "Slide the second point closer… h shrinks", latex: "h \\to 0", emoji: "🔎" },
          { text: "The secant snaps onto the tangent line", emoji: "🎯" },
          {
            text: "That limit is the derivative",
            latex: "f'(x) = \\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h}",
            emoji: "✨",
          },
        ],
        summary: "The derivative is the limit of secant slopes as the two points merge.",
      },
    },

    // ───────────────────────────── Visuals ─────────────────────────────
    {
      type: "diagram",
      title: "Tangent line to y = x² at x = 1",
      topic: "derivative-basics",
      difficulty: 1,
      author: "liam.k",
      caption: "drew this out for tangent lines and it finally clicked 📈",
      payload: {
        kind: "plot",
        expressions: [
          { expr: "x^2", label: "f(x) = x²" },
          { expr: "2*x - 1", label: "Tangent at x = 1: y = 2x − 1" },
        ],
        xMin: -2,
        xMax: 3,
        yMin: -3,
        yMax: 7,
        points: [{ x: 1, y: 1, label: "(1, 1)" }],
        explanation:
          "At $x = 1$, $f'(x) = 2x$ gives slope $2$. The tangent line through $(1, 1)$ with slope 2 is $y = 2x - 1$. Zoom in near the point and the parabola becomes almost indistinguishable from the line — that's what “locally linear” means.",
      },
    },
    {
      type: "diagram",
      title: "sin(x²) and its derivative",
      topic: "chain-rule",
      difficulty: 3,
      caption: "See the chain-rule factor 2x stretch the derivative 👀",
      payload: {
        kind: "plot",
        expressions: [
          { expr: "sin(x^2)", label: "y = sin(x²)" },
          { expr: "2*x*cos(x^2)", label: "y′ = 2x·cos(x²)" },
        ],
        xMin: -3,
        xMax: 3,
        yMin: -6,
        yMax: 6,
        explanation:
          "Wherever $y'$ crosses zero, $\\sin(x^2)$ has a horizontal tangent (a peak or valley). The oscillations speed up as $|x|$ grows because the inner function $x^2$ grows faster, and the chain-rule factor $2x$ makes the derivative's amplitude grow too.",
      },
      source: {
        doc: "lec9",
        locator: "p. 6",
        excerpt: "For y = sin(x^2), the outer function is sin u and the inner function is u = x^2",
      },
    },
    {
      type: "diagram",
      title: "Which rule do I use first?",
      topic: "product-quotient",
      difficulty: 2,
      caption: "Rules nest. Start from the outside. 🧭",
      payload: {
        kind: "flow",
        steps: [
          {
            title: "What's computed last?",
            detail: "Scan the expression the way a calculator would evaluate it.",
          },
          {
            title: "Apply that rule at the top level",
            detail: "Product → product rule; quotient → quotient rule; function of something → chain rule.",
          },
          {
            title: "Chain rule on composite pieces",
            detail: "In $x^2e^{3x}$, only $e^{3x}$ needs the chain rule: $(e^{3x})' = 3e^{3x}$.",
          },
          {
            title: "Simplify",
            detail: "Factor common terms: $2xe^{3x} + 3x^2e^{3x} = e^{3x}(2x + 3x^2)$.",
          },
        ],
        explanation:
          "For $f(x) = x^2e^{3x}$, the last operation is multiplication, so start with the product rule and use the chain rule only where a composition appears.",
      },
      source: { doc: "lec9", locator: "p. 8", excerpt: "The chain rule is used only on the factor e^(3x)." },
    },

    // ───────────────────────────── Challenges ─────────────────────────────
    {
      type: "challenge",
      title: "Fence along a river",
      topic: "applications",
      difficulty: 4,
      caption: "Optimization challenge 🏞️ Use the hints if you get stuck.",
      tags: ["optimization"],
      payload: {
        prompt:
          "You have 200 m of fencing to build a rectangular pen along a straight river. No fence is needed on the river side. What dimensions maximize the enclosed area?",
        hints: [
          "Let $x$ be the length of each side perpendicular to the river and $y$ the side parallel to it. The constraint is $2x + y = 200$.",
          "Write the area as a function of one variable: $A(x) = x(200 - 2x)$.",
          "Set $A'(x) = 0$ and check that it's a maximum.",
        ],
        options: [
          "$50$ m × $50$ m",
          "$66.7$ m × $66.7$ m",
          "$50$ m (perpendicular) × $100$ m (parallel)",
          "$40$ m (perpendicular) × $120$ m (parallel)",
        ],
        correctIndex: 2,
        modelAnswer:
          "$x = 50$ m perpendicular to the river and $y = 100$ m along it, for a maximum area of $5000\\ \\text{m}^2$.",
        explanation:
          "$A(x) = 200x - 2x^2$, so $A'(x) = 200 - 4x = 0 \\Rightarrow x = 50$. Then $y = 200 - 2(50) = 100$. Since $A''(x) = -4 < 0$, this is a maximum. The optimal pen is *not* a square — the river acts as a free fourth side.",
        followUp: {
          question: "Same setup, but now with 300 m of fencing. What is the maximum area?",
          options: [
            "$11{,}250\\ \\text{m}^2$",
            "$10{,}000\\ \\text{m}^2$",
            "$22{,}500\\ \\text{m}^2$",
            "$5{,}625\\ \\text{m}^2$",
          ],
          correctIndex: 0,
          explanation:
            "$A(x) = x(300-2x)$, $A'(x) = 300 - 4x = 0 \\Rightarrow x = 75$, $y = 150$, so the area is $75 \\times 150 = 11{,}250\\ \\text{m}^2$.",
        },
      },
    },
    {
      type: "challenge",
      title: "Second derivative on a circle",
      topic: "chain-rule",
      difficulty: 5,
      caption: "Boss level 🧠 Implicit differentiation, twice.",
      payload: {
        prompt:
          "For the circle $x^2 + y^2 = 25$, find $\\frac{d^2y}{dx^2}$ in terms of $x$ and $y$, then simplify using the equation of the circle.",
        hints: [
          "Start from $\\frac{dy}{dx} = -\\frac{x}{y}$ (from implicit differentiation).",
          "Differentiate $-\\frac{x}{y}$ with the quotient rule — remember $y$ depends on $x$, so $(y)' = \\frac{dy}{dx}$.",
          "Substitute $\\frac{dy}{dx} = -\\frac{x}{y}$ and use $x^2 + y^2 = 25$.",
        ],
        modelAnswer:
          "$$\\frac{d^2y}{dx^2} = -\\frac{y - x\\frac{dy}{dx}}{y^2} = -\\frac{y + \\frac{x^2}{y}}{y^2} = -\\frac{x^2 + y^2}{y^3} = -\\frac{25}{y^3}$$",
        explanation:
          "The quotient rule on $-\\frac{x}{y}$ gives $-\\frac{y\\cdot 1 - x\\frac{dy}{dx}}{y^2}$. Substituting $\\frac{dy}{dx} = -\\frac{x}{y}$ and multiplying top and bottom by $y$ gives $-\\frac{y^2 + x^2}{y^3}$, and $x^2 + y^2 = 25$. On the top half of the circle ($y > 0$) this is negative — concave down, as expected.",
        followUp: {
          question: "What is $\\frac{d^2y}{dx^2}$ at the point $(3, 4)$?",
          options: ["$\\frac{25}{64}$", "$-\\frac{3}{4}$", "$-\\frac{25}{64}$", "$-\\frac{25}{16}$"],
          correctIndex: 2,
          explanation:
            "$-\\frac{25}{y^3} = -\\frac{25}{4^3} = -\\frac{25}{64}$. It's negative because the top of the circle is concave down.",
        },
      },
      source: {
        doc: "lec9",
        locator: "p. 9",
        excerpt: "Implicit differentiation treats y as an unknown function of x",
      },
    },
  ],
};

export default course;
