import type { SeedCourse } from "../types";

const course: SeedCourse = {
  key: "diffeq",
  name: "Differential Equations",
  code: "MATH 2214",
  subject: "math",
  color: "#0891b2",
  emoji: "🌊",
  description:
    "Solve and model with ordinary differential equations — from separable equations to damped oscillators and Laplace transforms.",
  topics: [
    {
      key: "separable",
      name: "Separable Equations",
      description:
        "First-order equations of the form dy/dx = g(x)h(y), solved by separating the variables and integrating.",
    },
    {
      key: "linear-first-order",
      name: "First-Order Linear & Integrating Factors",
      description: "Equations y' + P(x)y = Q(x), solved by multiplying through by an integrating factor.",
    },
    {
      key: "second-order-homogeneous",
      name: "Second-Order Homogeneous (Characteristic Eq.)",
      description:
        "Constant-coefficient equations ay'' + by' + cy = 0, solved with the characteristic equation and its three root cases.",
    },
    {
      key: "undetermined-coefficients",
      name: "Nonhomogeneous: Undetermined Coefficients",
      description:
        "Finding particular solutions for polynomial, exponential, and sinusoidal forcing — including the modification rule and resonance.",
    },
    {
      key: "laplace",
      name: "Laplace Transforms",
      description: "Turning initial value problems into algebra in the s-domain, then transforming back.",
    },
    {
      key: "modeling",
      name: "Modeling: Growth, Cooling, Oscillators",
      description:
        "Exponential growth and decay, Newton's law of cooling, and damped spring-mass systems.",
    },
  ],
  documents: [
    {
      key: "notes2",
      title: "Notes — Second-Order Linear ODEs",
      filename: "Notes - Second-Order Linear ODEs.docx",
      kind: "notes",
      sections: [
        {
          locator: "§ 1",
          heading: "Standard Form",
          text: "A second-order linear ODE has the form a(x)y'' + b(x)y' + c(x)y = g(x). Dividing by a(x) gives the standard form y'' + p(x)y' + q(x)y = f(x). The equation is homogeneous when f(x) = 0 and nonhomogeneous otherwise. If p, q, and f are continuous on an open interval containing x0, the initial value problem with y(x0) = y0 and y'(x0) = y1 has a unique solution on that interval. Two initial conditions are needed because the equation is second order: one fixes the starting value and one fixes the starting slope.",
        },
        {
          locator: "§ 2",
          heading: "The Superposition Principle",
          text: "For a homogeneous linear equation, if y1 and y2 are solutions, then any linear combination c1 y1 + c2 y2 is also a solution. This is the superposition principle, and it follows directly from the linearity of differentiation. Superposition does not hold for nonlinear equations such as y'' + y^2 = 0. It also does not apply directly to nonhomogeneous equations: the sum of two solutions of y'' + y = 1 solves y'' + y = 2, not the original equation.",
        },
        {
          locator: "§ 3",
          heading: "The Wronskian and Linear Independence",
          text: "Two solutions y1 and y2 form a fundamental set if they are linearly independent. Their Wronskian is W(y1, y2) = y1 y2' - y1' y2. If W is nonzero at some point of the interval, the solutions are linearly independent and the general solution is y = c1 y1 + c2 y2. For two solutions of the same homogeneous equation, Abel's theorem shows the Wronskian is either identically zero or never zero on the interval. For example, W(e^x, e^(-x)) = e^x(-e^(-x)) - e^x e^(-x) = -2, which is never zero.",
        },
        {
          locator: "§ 4",
          heading: "The Characteristic Equation",
          text: "For constant coefficients, a y'' + b y' + c y = 0, we try y = e^(rx). Substituting gives e^(rx)(a r^2 + b r + c) = 0, and since e^(rx) is never zero we need a r^2 + b r + c = 0. This quadratic is the characteristic equation. Its roots determine the form of the general solution, and the discriminant b^2 - 4ac decides which of three cases applies: two distinct real roots, one repeated real root, or a pair of complex conjugate roots.",
        },
        {
          locator: "§ 5",
          heading: "Case 1: Distinct Real Roots",
          text: "If b^2 - 4ac > 0, the characteristic equation has two distinct real roots r1 and r2, and the general solution is y = c1 e^(r1 x) + c2 e^(r2 x). Example: y'' - 5y' + 6y = 0 has characteristic equation r^2 - 5r + 6 = 0, which factors as (r - 2)(r - 3) = 0. So r = 2 and r = 3, and y = c1 e^(2x) + c2 e^(3x). If both roots are negative, every solution decays to zero as x grows.",
        },
        {
          locator: "§ 6",
          heading: "Case 2: Repeated Real Root",
          text: "If b^2 - 4ac = 0, there is a single repeated root r = -b/(2a). The function e^(rx) is one solution, but we need a second, independent one. Reduction of order shows that x e^(rx) also solves the equation, so the general solution is y = (c1 + c2 x) e^(rx). Example: y'' + 4y' + 4y = 0 gives (r + 2)^2 = 0, so r = -2 and y = (c1 + c2 x) e^(-2x). Forgetting the factor of x is the most common error in this case.",
        },
        {
          locator: "§ 7",
          heading: "Case 3: Complex Conjugate Roots",
          text: "If b^2 - 4ac < 0, the roots are r = alpha +/- beta i, with alpha = -b/(2a) and beta = sqrt(4ac - b^2)/(2a). Using Euler's formula, the real-valued general solution is y = e^(alpha x)(c1 cos(beta x) + c2 sin(beta x)). The real part alpha controls growth or decay, and the imaginary part beta sets the angular frequency of oscillation. Example: y'' + 2y' + 5y = 0 has roots r = -1 +/- 2i, so y = e^(-x)(c1 cos 2x + c2 sin 2x).",
        },
        {
          locator: "§ 8",
          heading: "Spring-Mass Systems and Damping",
          text: "A mass m on a spring with stiffness k and damping coefficient c satisfies m x'' + c x' + k x = F(t). With no forcing, the behavior depends on the sign of c^2 - 4mk. Overdamped motion (c^2 > 4mk) returns to equilibrium without oscillating. Critically damped motion (c^2 = 4mk) returns to equilibrium fastest without oscillating. Underdamped motion (c^2 < 4mk) oscillates with an exponentially decaying amplitude. With c = 0 the motion is simple harmonic with natural frequency w0 = sqrt(k/m).",
        },
        {
          locator: "§ 9",
          heading: "Solving Initial Value Problems",
          text: "To solve an initial value problem, first find the general solution, then use the initial conditions to determine the constants. Example: y'' - y = 0 with y(0) = 3 and y'(0) = 1. The roots are r = 1 and r = -1, so y = c1 e^x + c2 e^(-x). Then y(0) = c1 + c2 = 3 and y'(0) = c1 - c2 = 1, giving c1 = 2 and c2 = 1. The solution is y = 2e^x + e^(-x). Always differentiate the general solution before substituting the slope condition.",
        },
        {
          locator: "§ 10",
          heading: "Nonhomogeneous Equations",
          text: "The general solution of y'' + p y' + q y = f(x) is y = y_h + y_p, where y_h is the general solution of the associated homogeneous equation and y_p is any single particular solution. The constants in y_h are found only after adding y_p, so initial conditions must be applied to the full solution y_h + y_p, never to y_h alone. Two standard methods for finding y_p are undetermined coefficients and variation of parameters.",
        },
        {
          locator: "§ 11",
          heading: "Undetermined Coefficients",
          text: "When the coefficients are constant and f(x) is a polynomial, an exponential, a sine or cosine, or a product of these, guess a y_p of the same form with unknown coefficients. For f = e^(kx), try A e^(kx). For f = cos(wx) or sin(wx), try A cos(wx) + B sin(wx), including both terms even if f contains only one. For a polynomial of degree n, try a complete polynomial of degree n. Substitute the guess into the equation and match coefficients to solve for the unknowns.",
        },
        {
          locator: "§ 12",
          heading: "The Modification Rule and Resonance",
          text: "If any term of the trial solution already solves the homogeneous equation, multiply the trial solution by x, or by x^2 if needed, until no term duplicates a homogeneous solution. For y'' + 4y = cos 2x, the homogeneous solutions are cos 2x and sin 2x, so the trial must be x(A cos 2x + B sin 2x). This leads to y_p = (x/4) sin 2x, whose amplitude grows without bound. Physically, this is resonance: forcing an undamped system at its natural frequency.",
        },
        {
          locator: "§ 13",
          heading: "Worked Example",
          text: "Solve y'' - 3y' - 4y = 3e^(2x). The characteristic equation r^2 - 3r - 4 = 0 factors as (r - 4)(r + 1) = 0, so y_h = c1 e^(4x) + c2 e^(-x). Since 2 is not a root, try y_p = A e^(2x). Then y_p' = 2A e^(2x) and y_p'' = 4A e^(2x). Substituting gives (4A - 6A - 4A) e^(2x) = -6A e^(2x) = 3e^(2x), so A = -1/2. The general solution is y = c1 e^(4x) + c2 e^(-x) - (1/2) e^(2x).",
        },
      ],
    },
  ],
  posts: [
    // ───────────────────────── Concepts ─────────────────────────
    {
      type: "concept",
      title: "The characteristic equation turns ODEs into algebra",
      topic: "second-order-homogeneous",
      difficulty: 2,
      caption: "One guess, $y = e^{rx}$, and a differential equation becomes a quadratic. 🔑 #diffeq #characteristicequation",
      tags: ["characteristic equation", "constant coefficients"],
      payload: {
        headline: "Guess $y=e^{rx}$ → a 2nd-order ODE becomes a quadratic",
        points: [
          "Plug $y=e^{rx}$ into $ay''+by'+cy=0$",
          "Factor out $e^{rx}$ — it's never zero",
          "Solve $ar^2+br+c=0$ for $r$",
          "The discriminant picks the solution's form",
        ],
        explanation:
          "For constant-coefficient equations $ay''+by'+cy=0$, the derivatives of $e^{rx}$ are just multiples of itself: $y' = re^{rx}$ and $y''=r^2e^{rx}$. Substituting gives $e^{rx}(ar^2+br+c)=0$. Since $e^{rx}\\neq 0$, the ODE is satisfied exactly when $ar^2+br+c=0$ — the **characteristic equation**. Its roots tell you the shape of every solution.",
        example: "$y''-5y'+6y=0 \\Rightarrow r^2-5r+6=0 \\Rightarrow r=2,3$, so $y=c_1e^{2x}+c_2e^{3x}$.",
        check: {
          question: "What is the characteristic equation of $2y'' - 3y' + y = 0$?",
          options: ["$2r^2 - 3r + 1 = 0$", "$2r^2 + 3r + 1 = 0$", "$r^2 - 3r + 2 = 0$"],
          correctIndex: 0,
          explanation:
            "Replace $y''\\to r^2$, $y'\\to r$, $y\\to 1$ and keep every coefficient and sign: $2r^2-3r+1=0$.",
        },
      },
      source: { doc: "notes2", locator: "§ 4", excerpt: "This quadratic is the characteristic equation." },
    },
    {
      type: "concept",
      title: "Superposition: why linear homogeneous is special",
      topic: "second-order-homogeneous",
      difficulty: 2,
      caption: "Two solutions in, infinitely many out — but only when the equation is linear AND homogeneous. ➕ #diffeq",
      tags: ["superposition", "linearity"],
      payload: {
        headline: "Add solutions of a linear homogeneous ODE → still a solution",
        points: [
          "If $y_1, y_2$ solve it, so does $c_1y_1+c_2y_2$",
          "Comes straight from linearity of derivatives",
          "Fails for nonlinear ODEs like $y''+y^2=0$",
          "Fails for nonhomogeneous ODEs too",
        ],
        explanation:
          "Let $L[y] = y'' + p(x)y' + q(x)y$. Because derivatives are linear, $L[c_1y_1+c_2y_2] = c_1L[y_1]+c_2L[y_2]$. If $L[y_1]=L[y_2]=0$, the combination also gives $0$. That's why two independent solutions generate **every** solution. With a forcing term, $L[y_1+y_2] = f + f = 2f \\neq f$, so superposition breaks.",
        check: {
          question: "If $y_1$ and $y_2$ both solve $y''+y=1$, what does $y_1+y_2$ solve?",
          options: ["$y''+y=1$", "$y''+y=2$", "$y''+y=0$"],
          correctIndex: 1,
          explanation:
            "$L[y_1+y_2]=1+1=2$. The **difference** $y_1-y_2$ is the one that solves the homogeneous equation $y''+y=0$.",
        },
      },
      source: {
        doc: "notes2",
        locator: "§ 2",
        excerpt: "Superposition does not hold for nonlinear equations such as y'' + y^2 = 0.",
      },
    },
    {
      type: "concept",
      title: "Separable equations: split, integrate, solve",
      topic: "separable",
      difficulty: 1,
      caption: "The first ODE trick everyone learns — and still the one you'll use most. ✂️ #diffeq",
      tags: ["separation of variables"],
      payload: {
        headline: "If $\\frac{dy}{dx}=g(x)h(y)$, put all the $y$'s on one side",
        points: [
          "Rewrite as $\\frac{dy}{h(y)} = g(x)\\,dx$",
          "Integrate both sides; one $+C$ is enough",
          "Solve for $y$ if you can, then apply the IC",
          "Check for constant solutions where $h(y)=0$",
        ],
        explanation:
          "A first-order ODE is separable when the right side factors into a function of $x$ times a function of $y$. Divide by $h(y)$, multiply by $dx$, and integrate: $\\int \\frac{dy}{h(y)} = \\int g(x)\\,dx + C$. Dividing by $h(y)$ can hide equilibrium solutions — any $y_0$ with $h(y_0)=0$ gives the constant solution $y=y_0$.",
        example:
          "$y' = xy$: $\\int \\frac{dy}{y} = \\int x\\,dx \\Rightarrow \\ln|y| = \\frac{x^2}{2}+C \\Rightarrow y = Ae^{x^2/2}$.",
        check: {
          question: "Which equation is separable?",
          options: ["$y' = x + y$", "$y' = x y^2$", "$y' = \\sin(xy)$"],
          correctIndex: 1,
          explanation: "$xy^2 = x\\cdot y^2$ factors into $g(x)h(y)$. The other two can't be split that way.",
        },
      },
    },
    {
      type: "concept",
      title: "Integrating factors make the product rule work backwards",
      topic: "linear-first-order",
      difficulty: 2,
      caption: "Multiply by the right function and the left side collapses into one derivative. 🪄 #diffeq #integratingfactor",
      tags: ["integrating factor", "linear ODE"],
      payload: {
        headline: "Multiply by $\\mu(x)$ so the left side becomes $(\\mu y)'$",
        points: [
          "Write it as $y' + P(x)y = Q(x)$",
          "Compute $\\mu = e^{\\int P\\,dx}$ (no $+C$ needed)",
          "Then $(\\mu y)' = \\mu Q$",
          "Integrate, then divide by $\\mu$",
        ],
        explanation:
          "For $y' + P(x)y = Q(x)$, choose $\\mu(x)$ with $\\mu' = P\\mu$, i.e. $\\mu = e^{\\int P(x)\\,dx}$. Multiplying through gives $\\mu y' + \\mu P y = \\mu Q$, and the left side is exactly $(\\mu y)'$ by the product rule. So $\\mu y = \\int \\mu Q\\,dx + C$ and $y = \\frac{1}{\\mu}\\left(\\int \\mu Q\\,dx + C\\right)$.",
        example: "$y' + 2y = 4$: $\\mu = e^{2x}$, $(e^{2x}y)' = 4e^{2x}$, so $e^{2x}y = 2e^{2x}+C$ and $y = 2 + Ce^{-2x}$.",
        check: {
          question: "What is the integrating factor for $y' + \\frac{2}{x}y = x$ (for $x>0$)?",
          options: ["$x^2$", "$e^{2x}$", "$2\\ln x$", "$\\frac{1}{x^2}$"],
          correctIndex: 0,
          explanation: "$\\int \\frac{2}{x}\\,dx = 2\\ln x$, so $\\mu = e^{2\\ln x} = x^2$.",
        },
      },
    },
    {
      type: "concept",
      title: "Nonhomogeneous = homogeneous + one particular solution",
      topic: "undetermined-coefficients",
      difficulty: 2,
      caption: "Every forced ODE solution has the same anatomy: $y_h + y_p$. 🧩 #diffeq",
      tags: ["particular solution", "general solution"],
      payload: {
        headline: "Every solution of $L[y]=f$ is $y_h + y_p$",
        points: [
          "$y_h$: general solution of $L[y]=0$ (has $c_1, c_2$)",
          "$y_p$: any **one** solution of $L[y]=f$",
          "Apply initial conditions to $y_h + y_p$, last",
          "Find $y_p$ by undetermined coefficients or variation of parameters",
        ],
        explanation:
          "If $y_p$ is one solution of $L[y]=f$ and $y$ is any other, then $L[y-y_p] = f-f = 0$, so $y - y_p$ is a homogeneous solution. That means every solution has the form $y = y_h + y_p$. The constants $c_1, c_2$ live in $y_h$, but they must be fitted using the **full** solution, because $y_p$ contributes to both $y(0)$ and $y'(0)$.",
      },
      source: {
        doc: "notes2",
        locator: "§ 10",
        excerpt: "The general solution of y'' + p y' + q y = f(x) is y = y_h + y_p",
      },
    },
    {
      type: "concept",
      title: "My mnemonic for the three root cases",
      topic: "second-order-homogeneous",
      difficulty: 1,
      caption: "Finally stopped mixing these up before quizzes 😅 sharing in case it helps! #diffeq #studytips",
      author: "emma.r",
      payload: {
        headline: "Real → exponentials, Repeated → add an x, Complex → wiggles",
        points: [
          "**Real** distinct: $c_1e^{r_1x}+c_2e^{r_2x}$",
          "**Repeated**: $(c_1+c_2x)e^{rx}$ — don't forget the $x$!",
          "**Complex** $\\alpha\\pm\\beta i$: $e^{\\alpha x}(c_1\\cos\\beta x+c_2\\sin\\beta x)$",
        ],
        explanation:
          "I check the discriminant $b^2-4ac$ first: positive means two exponentials, zero means one exponential plus an extra $x$ copy, negative means sines and cosines inside an exponential envelope. The real part $\\alpha$ is the envelope (growth or decay) and $\\beta$ is how fast it wiggles.",
      },
    },

    // ───────────────────────── Equations ─────────────────────────
    {
      type: "equation",
      title: "Characteristic equation",
      topic: "second-order-homogeneous",
      difficulty: 1,
      caption: "The one equation behind every constant-coefficient ODE. 📌",
      payload: {
        name: "Characteristic Equation",
        latex: "a r^2 + b r + c = 0 \\quad\\text{for}\\quad a y'' + b y' + c y = 0",
        variables: [
          { symbol: "r", meaning: "exponent in the trial solution $y = e^{rx}$" },
          { symbol: "a, b, c", meaning: "constant coefficients of $y''$, $y'$, and $y$" },
          { symbol: "b^2 - 4ac", meaning: "discriminant: decides distinct, repeated, or complex roots" },
        ],
        explanation:
          "Substituting $y=e^{rx}$ into a constant-coefficient linear ODE and dividing by $e^{rx}$ (never zero) leaves this quadratic. Each root $r$ gives a solution $e^{rx}$.",
        whenToUse: "Any linear homogeneous ODE with **constant** coefficients.",
        pitfalls: "It does not apply when the coefficients depend on $x$, e.g. $y'' + xy = 0$.",
      },
      source: {
        doc: "notes2",
        locator: "§ 4",
        excerpt: "since e^(rx) is never zero we need a r^2 + b r + c = 0",
      },
    },
    {
      type: "equation",
      title: "General solution for complex roots",
      topic: "second-order-homogeneous",
      difficulty: 3,
      caption: "Complex roots = oscillation inside an exponential envelope. 〰️",
      payload: {
        name: "Complex-Root General Solution",
        latex: "y = e^{\\alpha x}\\left(c_1\\cos\\beta x + c_2\\sin\\beta x\\right),\\qquad r = \\alpha \\pm \\beta i",
        variables: [
          {
            symbol: "\\alpha",
            meaning: "real part of the roots, $-\\frac{b}{2a}$; growth if $\\alpha>0$, decay if $\\alpha<0$",
          },
          {
            symbol: "\\beta",
            meaning: "imaginary part, $\\frac{\\sqrt{4ac-b^2}}{2a}$; angular frequency of oscillation",
            units: "rad per unit of x",
          },
          { symbol: "c_1, c_2", meaning: "constants fixed by the initial conditions" },
        ],
        explanation:
          "Complex roots $\\alpha\\pm\\beta i$ give complex exponentials $e^{(\\alpha\\pm\\beta i)x}$. Euler's formula $e^{i\\theta}=\\cos\\theta+i\\sin\\theta$ lets us recombine them into the real solutions $e^{\\alpha x}\\cos\\beta x$ and $e^{\\alpha x}\\sin\\beta x$.",
        whenToUse: "When $b^2-4ac<0$ in $ay''+by'+cy=0$.",
        pitfalls:
          "Use $\\beta$, not $\\beta i$, inside the cosine and sine — and don't drop the $e^{\\alpha x}$ envelope.",
      },
      source: {
        doc: "notes2",
        locator: "§ 7",
        excerpt:
          "The real part alpha controls growth or decay, and the imaginary part beta sets the angular frequency of oscillation.",
      },
    },
    {
      type: "equation",
      title: "The Wronskian",
      topic: "second-order-homogeneous",
      difficulty: 3,
      caption: "A 2×2 determinant that certifies you have enough solutions. ✅",
      payload: {
        name: "Wronskian of Two Solutions",
        latex: "W(y_1, y_2) = \\begin{vmatrix} y_1 & y_2 \\\\ y_1' & y_2' \\end{vmatrix} = y_1 y_2' - y_1' y_2",
        variables: [
          { symbol: "y_1, y_2", meaning: "two solutions of the same homogeneous equation" },
          { symbol: "y_1', y_2'", meaning: "their first derivatives" },
          { symbol: "W", meaning: "nonzero ⇒ linearly independent (a fundamental set)" },
        ],
        explanation:
          "If $W \\neq 0$ at any point of the interval, $y_1$ and $y_2$ are independent and $y = c_1y_1 + c_2y_2$ is the general solution. By Abel's theorem, for solutions of the same ODE, $W$ is either identically zero or never zero.",
        whenToUse: "To confirm you have a fundamental set, and inside variation of parameters.",
        pitfalls:
          "Order matters: $y_1y_2' - y_1'y_2$ flips sign if you swap $y_1$ and $y_2$ (independence is unaffected).",
      },
      source: { doc: "notes2", locator: "§ 3", excerpt: "Their Wronskian is W(y1, y2) = y1 y2' - y1' y2." },
    },
    {
      type: "equation",
      title: "Integrating factor formula",
      topic: "linear-first-order",
      difficulty: 2,
      caption: "Memorize this one and every first-order linear ODE is a two-line problem. ✍️",
      payload: {
        name: "Integrating Factor",
        latex: "\\mu(x) = e^{\\int P(x)\\,dx}, \\qquad (\\mu y)' = \\mu\\,Q(x)",
        variables: [
          { symbol: "\\mu(x)", meaning: "integrating factor" },
          { symbol: "P(x)", meaning: "coefficient of $y$ after writing $y' + P(x)y = Q(x)$" },
          { symbol: "Q(x)", meaning: "forcing term (right-hand side)" },
        ],
        explanation:
          "Multiplying $y' + P(x)y = Q(x)$ by $\\mu$ turns the left side into the derivative of a product, so a single integration solves the equation: $y = \\frac{1}{\\mu}\\left(\\int\\mu Q\\,dx + C\\right)$.",
        whenToUse: "Any first-order **linear** ODE.",
        pitfalls:
          "Put the equation in standard form first — divide by the coefficient of $y'$ before reading off $P(x)$.",
      },
    },
    {
      type: "equation",
      title: "Damped spring–mass equation",
      topic: "modeling",
      difficulty: 2,
      caption: "Newton's second law, one spring, one damper. The same ODE runs RLC circuits too. ⚙️",
      payload: {
        name: "Damped Spring–Mass Equation",
        latex: "m\\,x'' + c\\,x' + k\\,x = F(t)",
        variables: [
          { symbol: "m", meaning: "mass", units: "kg" },
          { symbol: "c", meaning: "damping coefficient", units: "N·s/m" },
          { symbol: "k", meaning: "spring stiffness", units: "N/m" },
          { symbol: "x", meaning: "displacement from equilibrium", units: "m" },
          { symbol: "F(t)", meaning: "external forcing", units: "N" },
        ],
        explanation:
          "Newton's second law with a restoring spring force $-kx$ and a damping force $-cx'$. The characteristic equation $mr^2 + cr + k = 0$ shows that the damping regime depends on the sign of $c^2 - 4mk$.",
        whenToUse:
          "Mechanical vibrations; the same form models RLC circuits ($Lq'' + Rq' + q/C = E(t)$).",
        pitfalls: "Compare $c^2$ with $4mk$, not $4k$ — the mass matters.",
      },
      source: {
        doc: "notes2",
        locator: "§ 8",
        excerpt:
          "A mass m on a spring with stiffness k and damping coefficient c satisfies m x'' + c x' + k x = F(t).",
      },
    },

    // ───────────────────────── Multiple choice ─────────────────────────
    {
      type: "mcq",
      title: "Repeated root: pick the general solution",
      topic: "second-order-homogeneous",
      difficulty: 2,
      caption: "The classic quiz trap. Which one is it? 🤔",
      payload: {
        question: "What is the general solution of $y'' + 6y' + 9y = 0$?",
        options: [
          "$y = c_1e^{-3x} + c_2e^{3x}$",
          "$y = c_1e^{-3x} + c_2e^{-3x}$",
          "$y = (c_1 + c_2x)e^{-3x}$",
          "$y = e^{-3x}(c_1\\cos 3x + c_2\\sin 3x)$",
        ],
        correctIndex: 2,
        explanation:
          "$r^2+6r+9=(r+3)^2=0$, so $r=-3$ is a repeated root. One solution is $e^{-3x}$; reduction of order gives the second, $xe^{-3x}$. Hence $y=(c_1+c_2x)e^{-3x}$.",
        optionExplanations: [
          "The roots are not $\\pm 3$; $r=-3$ is a double root.",
          "$c_1e^{-3x}+c_2e^{-3x}$ is really one constant times $e^{-3x}$ — only one independent solution.",
          "Correct: a repeated root $r=-3$ needs the extra factor $x$.",
          "The complex form requires $b^2-4ac<0$, but here $36-36=0$.",
        ],
        hint: "Factor the characteristic polynomial. Is it a perfect square?",
      },
      source: { doc: "notes2", locator: "§ 6", excerpt: "Forgetting the factor of x is the most common error in this case." },
    },
    {
      type: "mcq",
      title: "Complex roots: which solution?",
      topic: "second-order-homogeneous",
      difficulty: 3,
      caption: "Watch the signs on this one. 👀",
      payload: {
        question: "Solve $y'' - 4y' + 13y = 0$.",
        options: [
          "$y = e^{2x}(c_1\\cos 3x + c_2\\sin 3x)$",
          "$y = e^{-2x}(c_1\\cos 3x + c_2\\sin 3x)$",
          "$y = e^{3x}(c_1\\cos 2x + c_2\\sin 2x)$",
          "$y = c_1e^{2x} + c_2e^{3x}$",
        ],
        correctIndex: 0,
        explanation:
          "$r = \\frac{4 \\pm \\sqrt{16-52}}{2} = \\frac{4\\pm 6i}{2} = 2 \\pm 3i$. With $\\alpha=2$ and $\\beta=3$: $y=e^{2x}(c_1\\cos3x+c_2\\sin3x)$. Since $\\alpha>0$, the oscillations grow.",
        optionExplanations: [
          "Correct: $\\alpha = 2$ goes in the exponential and $\\beta = 3$ inside the trig functions.",
          "Sign error: $\\alpha = -b/(2a) = +2$ here because $b=-4$.",
          "$\\alpha$ and $\\beta$ are swapped.",
          "The roots are complex, not the real numbers 2 and 3.",
        ],
      },
      source: {
        doc: "notes2",
        locator: "§ 7",
        excerpt: "the real-valued general solution is y = e^(alpha x)(c1 cos(beta x) + c2 sin(beta x))",
      },
    },
    {
      type: "mcq",
      title: "Classify the damping",
      topic: "modeling",
      difficulty: 2,
      caption: "Will it bounce or creep back? 🏀",
      payload: {
        question:
          "A spring system has $m = 1$ kg, $c = 2$ N·s/m, and $k = 5$ N/m. How does it behave with no forcing?",
        options: ["Overdamped", "Critically damped", "Underdamped", "Undamped (simple harmonic)"],
        correctIndex: 2,
        explanation:
          "Compare $c^2 = 4$ with $4mk = 20$. Since $c^2 < 4mk$, the system is **underdamped**: the roots are $r = -1 \\pm 2i$, so it oscillates at 2 rad/s inside a decaying $e^{-t}$ envelope.",
        optionExplanations: [
          "Overdamped needs $c^2 > 4mk$, but $4 < 20$.",
          "Critical damping needs $c^2 = 4mk$ exactly, which would require $c = \\sqrt{20} \\approx 4.47$.",
          "Correct: $c^2 = 4 < 4mk = 20$.",
          "Undamped means $c = 0$, but $c = 2$ here.",
        ],
      },
      source: {
        doc: "notes2",
        locator: "§ 8",
        excerpt: "Underdamped motion (c^2 < 4mk) oscillates with an exponentially decaying amplitude.",
      },
    },
    {
      type: "mcq",
      title: "Resonance: choose the trial solution",
      topic: "undetermined-coefficients",
      difficulty: 4,
      caption: "The guess that works everywhere… except here. 🎯",
      payload: {
        question: "For $y'' + 4y = \\cos 2x$, which trial particular solution works?",
        options: [
          "$y_p = A\\cos 2x$",
          "$y_p = A\\cos 2x + B\\sin 2x$",
          "$y_p = Ax\\cos 2x$",
          "$y_p = x(A\\cos 2x + B\\sin 2x)$",
        ],
        correctIndex: 3,
        explanation:
          "The homogeneous solutions are $\\cos 2x$ and $\\sin 2x$ (roots $\\pm 2i$), so the usual guess $A\\cos2x+B\\sin2x$ gives $0$ when substituted. Multiply by $x$: $y_p = x(A\\cos 2x + B\\sin 2x)$. Solving gives $A=0$, $B=\\tfrac14$, so $y_p=\\tfrac{x}{4}\\sin 2x$ — resonance.",
        optionExplanations: [
          "$A\\cos 2x$ solves the homogeneous equation, so it can't produce $\\cos 2x$ on the right.",
          "Right form for a non-resonant case, but every term here duplicates a homogeneous solution.",
          "Has the $x$ but drops the sine term — you need both, and the sine is the one that survives.",
          "Correct: the modification rule multiplies the full trial by $x$.",
        ],
        hint: "First list the homogeneous solutions of $y''+4y=0$.",
      },
      source: { doc: "notes2", locator: "§ 12", excerpt: "so the trial must be x(A cos 2x + B sin 2x)" },
    },
    {
      type: "mcq",
      title: "Laplace transform of an exponential",
      topic: "laplace",
      difficulty: 1,
      caption: "Table entry #1. Can you do it without looking? 📋",
      payload: {
        question: "What is $\\mathcal{L}\\{e^{3t}\\}$?",
        options: ["$\\frac{1}{s+3}$", "$\\frac{1}{s-3}$, for $s > 3$", "$\\frac{3}{s}$", "$\\frac{s}{s^2+9}$"],
        correctIndex: 1,
        explanation:
          "$\\mathcal{L}\\{e^{at}\\} = \\int_0^\\infty e^{-st}e^{at}\\,dt = \\int_0^\\infty e^{-(s-a)t}\\,dt = \\frac{1}{s-a}$, which converges only for $s > a$. With $a=3$ this is $\\frac{1}{s-3}$.",
        optionExplanations: [
          "That's $\\mathcal{L}\\{e^{-3t}\\}$ — the sign is flipped.",
          "Correct.",
          "$\\frac{3}{s}$ is the transform of the constant 3.",
          "$\\frac{s}{s^2+9}$ is $\\mathcal{L}\\{\\cos 3t\\}$.",
        ],
      },
    },
    {
      type: "mcq",
      title: "Spot the separable equation",
      topic: "separable",
      difficulty: 2,
      caption: "Only one of these can be split. Which? ✂️",
      payload: {
        question: "Which differential equation is separable?",
        options: ["$y' = x + y$", "$y' = e^{x+y}$", "$y' = x^2 + y^2$", "$y' = \\sin x + \\cos y$"],
        correctIndex: 1,
        explanation:
          "$e^{x+y} = e^x e^y$, a product $g(x)h(y)$. Separate: $e^{-y}\\,dy = e^x\\,dx$, so $-e^{-y} = e^x + C$.",
        optionExplanations: [
          "A sum $x+y$ can't be written as $g(x)h(y)$ (it is linear, though — use an integrating factor).",
          "Correct: $e^{x+y}=e^xe^y$.",
          "A sum of squares doesn't factor into $g(x)h(y)$.",
          "A sum of a function of $x$ and a function of $y$ is not separable.",
        ],
      },
    },

    // ───────────────────────── True / False ─────────────────────────
    {
      type: "truefalse",
      title: "Superposition with a forcing term?",
      topic: "second-order-homogeneous",
      difficulty: 2,
      caption: "Swipe right for true, left for false. 👉👈",
      payload: {
        statement: "If $y_1$ and $y_2$ both solve $y'' + y = 1$, then $y_1 + y_2$ also solves $y'' + y = 1$.",
        answer: false,
        explanation:
          "$L[y_1+y_2] = L[y_1]+L[y_2] = 1 + 1 = 2$, so $y_1+y_2$ solves $y''+y=2$. Superposition only works for homogeneous linear equations. (The difference $y_1 - y_2$ does solve $y''+y=0$.)",
      },
      source: {
        doc: "notes2",
        locator: "§ 2",
        excerpt: "the sum of two solutions of y'' + y = 1 solves y'' + y = 2, not the original equation",
      },
    },
    {
      type: "truefalse",
      title: "Underdamped amplitude",
      topic: "modeling",
      difficulty: 1,
      caption: "Quick one. 🌊",
      payload: {
        statement: "An underdamped spring–mass system oscillates with constant amplitude.",
        answer: false,
        explanation:
          "Underdamped motion oscillates, but its amplitude decays like $e^{-ct/(2m)}$. Constant amplitude only happens with no damping ($c=0$), which is simple harmonic motion at $\\omega_0 = \\sqrt{k/m}$.",
      },
      source: {
        doc: "notes2",
        locator: "§ 8",
        excerpt: "With c = 0 the motion is simple harmonic with natural frequency w0 = sqrt(k/m).",
      },
    },
    {
      type: "truefalse",
      title: "Abel's theorem and the Wronskian",
      topic: "second-order-homogeneous",
      difficulty: 4,
      caption: "A deeper one for the theory fans. 🧠",
      payload: {
        statement:
          "If the Wronskian of two solutions of $y'' + p(x)y' + q(x)y = 0$ is nonzero at one point of an interval where $p$ and $q$ are continuous, then it is nonzero at every point of that interval.",
        answer: true,
        explanation:
          "Abel's theorem gives $W(x) = Ce^{-\\int p(x)\\,dx}$. The exponential is never zero, so $W$ is either identically zero ($C=0$) or never zero. One nonzero value forces $C\\neq 0$.",
      },
      source: {
        doc: "notes2",
        locator: "§ 3",
        excerpt: "the Wronskian is either identically zero or never zero on the interval",
      },
    },

    // ───────────────────────── Fill in the blank ─────────────────────────
    {
      type: "fillblank",
      title: "Repeated roots need one extra factor",
      topic: "second-order-homogeneous",
      difficulty: 1,
      payload: {
        text: "If $r$ is a repeated root of the characteristic equation, the two independent solutions are $e^{rx}$ and ____ $e^{rx}$.",
        answers: ["x"],
        explanation:
          "Reduction of order shows $xe^{rx}$ is a second solution, independent of $e^{rx}$. The general solution is $y=(c_1+c_2x)e^{rx}$.",
        hint: "Multiply by the simplest non-constant function you can think of.",
      },
      source: {
        doc: "notes2",
        locator: "§ 6",
        excerpt: "Reduction of order shows that x e^(rx) also solves the equation",
      },
    },
    {
      type: "fillblank",
      title: "Laplace transform of a derivative",
      topic: "laplace",
      difficulty: 2,
      payload: {
        text: "The Laplace transform of a derivative is $\\mathcal{L}\\{y'\\} = sY(s)\\,-$ ____.",
        answers: ["y(0)", "y0", "y_0", "y(0^-)"],
        explanation:
          "Integration by parts: $\\int_0^\\infty e^{-st}y'\\,dt = \\big[e^{-st}y\\big]_0^\\infty + s\\int_0^\\infty e^{-st}y\\,dt = -y(0) + sY(s)$. For the second derivative, $\\mathcal{L}\\{y''\\} = s^2Y - sy(0) - y'(0)$.",
        hint: "It's an initial condition.",
      },
    },
    {
      type: "fillblank",
      title: "The modification rule",
      topic: "undetermined-coefficients",
      difficulty: 3,
      payload: {
        text: "If a term of the trial solution already solves the homogeneous equation, multiply the whole trial solution by ____ (and repeat if needed).",
        answers: ["x"],
        explanation:
          "Multiplying by $x$ (or by $x^2$ when one factor isn't enough, as with a repeated root) removes the duplication, so substituting the trial no longer collapses to $0$.",
      },
      source: { doc: "notes2", locator: "§ 12", excerpt: "multiply the trial solution by x, or by x^2 if needed" },
    },

    // ───────────────────────── Numeric ─────────────────────────
    {
      type: "numeric",
      title: "Solve the IVP and evaluate",
      topic: "second-order-homogeneous",
      difficulty: 3,
      caption: "Full IVP workout. Show your steps! 💪",
      payload: {
        question: "Solve $y'' - y = 0$ with $y(0) = 3$ and $y'(0) = 1$. What is $y(1)$? (3 decimal places)",
        answer: 5.8044,
        tolerance: 0.005,
        steps: [
          "Characteristic equation: $r^2 - 1 = 0 \\Rightarrow r = \\pm 1$, so $y = c_1e^{x} + c_2e^{-x}$.",
          "Differentiate first: $y' = c_1e^{x} - c_2e^{-x}$.",
          "Apply the ICs: $c_1 + c_2 = 3$ and $c_1 - c_2 = 1 \\Rightarrow c_1 = 2,\\ c_2 = 1$.",
          "So $y = 2e^{x} + e^{-x}$ and $y(1) = 2e + e^{-1} \\approx 5.437 + 0.368 = 5.804$.",
        ],
        commonMistakes: [
          {
            answer: 3.454,
            explanation:
              "You swapped $c_1$ and $c_2$ (that's $e + 2e^{-1}$). Since $y'(0) = c_1 - c_2 = 1$, $c_1$ is the larger constant.",
          },
          {
            answer: 2.4624,
            explanation:
              "You used $\\cos x$ and $\\sin x$ ($3\\cos 1 + \\sin 1$). Those come from $y'' + y = 0$; here $r^2 - 1 = 0$ gives real roots $\\pm 1$.",
          },
          {
            answer: 8.1548,
            explanation: "That's $3e$ — you set $c_1 = 3,\\ c_2 = 0$ instead of solving both conditions together.",
          },
        ],
        hint: "Differentiate the general solution before using $y'(0)$.",
      },
      source: {
        doc: "notes2",
        locator: "§ 9",
        excerpt: "Always differentiate the general solution before substituting the slope condition.",
      },
    },
    {
      type: "numeric",
      title: "Find the undetermined coefficient",
      topic: "undetermined-coefficients",
      difficulty: 3,
      payload: {
        question: "For $y'' - 3y' - 4y = 3e^{2x}$, the trial solution is $y_p = Ae^{2x}$. Find $A$.",
        answer: -0.5,
        steps: [
          "Check: $2$ is not a root of $r^2 - 3r - 4 = (r-4)(r+1)$, so no modification is needed.",
          "$y_p' = 2Ae^{2x}$ and $y_p'' = 4Ae^{2x}$.",
          "Substitute: $4Ae^{2x} - 3(2Ae^{2x}) - 4Ae^{2x} = -6Ae^{2x}$.",
          "Match coefficients: $-6A = 3 \\Rightarrow A = -\\tfrac12$.",
        ],
        commonMistakes: [
          {
            answer: -1,
            explanation:
              "You probably used $-3A$ instead of $-3(2A)$ for the $-3y'$ term — differentiate $e^{2x}$ carefully.",
          },
          { answer: 0.5, explanation: "Sign slip: $4A - 6A - 4A = -6A$, so $A$ must be negative to produce $+3$." },
          {
            answer: -0.375,
            explanation: "Looks like you used $y_p'' = 2Ae^{2x}$. The second derivative of $e^{2x}$ is $4e^{2x}$.",
          },
        ],
        hint: "Compute $y_p'$ and $y_p''$, substitute, and compare coefficients of $e^{2x}$.",
      },
      source: { doc: "notes2", locator: "§ 13", excerpt: "Since 2 is not a root, try y_p = A e^(2x)." },
    },
    {
      type: "numeric",
      title: "Newton's law of cooling: coffee edition",
      topic: "modeling",
      difficulty: 3,
      caption: "How long until your coffee is drinkable? ☕",
      payload: {
        question:
          "Coffee at $90^\\circ$C sits in a $20^\\circ$C room and cools by Newton's law $\\frac{dT}{dt} = -k(T - 20)$ with $k = 0.1\\ \\text{min}^{-1}$. What is its temperature after 10 minutes?",
        answer: 45.7516,
        tolerance: 0.01,
        units: "°C",
        steps: [
          "Separate: $\\frac{dT}{T-20} = -k\\,dt \\Rightarrow \\ln|T-20| = -kt + C$.",
          "So $T(t) = 20 + (T_0 - 20)e^{-kt} = 20 + 70e^{-0.1t}$.",
          "At $t = 10$: $T = 20 + 70e^{-1} \\approx 20 + 25.75 = 45.75^\\circ$C.",
        ],
        commonMistakes: [
          {
            answer: 53.109,
            explanation:
              "You used $T_0 = 90$ instead of the **difference** $T_0 - T_{env} = 70$ in front of the exponential.",
          },
          {
            answer: 33.109,
            explanation: "You dropped the room temperature ($90e^{-1}$): the coffee approaches $20^\\circ$C, not $0^\\circ$C.",
          },
          { answer: 25.75, explanation: "That's only the excess over room temperature — add the $20^\\circ$C back." },
        ],
      },
    },
    {
      type: "numeric",
      title: "Homework check: separable IVP",
      topic: "separable",
      difficulty: 2,
      caption: "Got this wrong on my first try because of the +C 🙃 can you get it?",
      author: "liam.k",
      payload: {
        question: "Solve $\\frac{dy}{dx} = 2xy$ with $y(0) = 3$. What is $y(1)$?",
        answer: 8.15485,
        steps: [
          "Separate: $\\frac{dy}{y} = 2x\\,dx$.",
          "Integrate: $\\ln|y| = x^2 + C$.",
          "Exponentiate: $y = Ae^{x^2}$ where $A = \\pm e^{C}$.",
          "$y(0) = A = 3$, so $y = 3e^{x^2}$ and $y(1) = 3e \\approx 8.155$.",
        ],
        commonMistakes: [
          {
            answer: 4.71828,
            explanation:
              "You wrote $e^{x^2 + C} = e^{x^2} + C$. Exponentials turn sums into **products**: $e^{x^2+C} = e^{C}e^{x^2}$.",
          },
          {
            answer: 22.1672,
            explanation: "That's $3e^{2}$ — you used $e^{2x}$ instead of integrating $2x$ to get $x^2$.",
          },
        ],
      },
    },
    {
      type: "numeric",
      title: "Critical damping coefficient",
      topic: "modeling",
      difficulty: 2,
      payload: {
        question:
          "A mass $m = 1$ kg hangs on a spring with $k = 9$ N/m. What damping coefficient $c$ makes the system critically damped?",
        answer: 6,
        units: "N·s/m",
        steps: [
          "Characteristic equation: $mr^2 + cr + k = 0$.",
          "Critical damping means a repeated root: $c^2 - 4mk = 0$.",
          "$c = 2\\sqrt{mk} = 2\\sqrt{1 \\cdot 9} = 6$ N·s/m.",
        ],
        commonMistakes: [
          { answer: 3, explanation: "You found $\\sqrt{mk}$ but forgot the factor of 2: $c = 2\\sqrt{mk}$." },
          { answer: 36, explanation: "That's $4mk$, the value of $c^2$ — take the square root." },
        ],
      },
      source: {
        doc: "notes2",
        locator: "§ 8",
        excerpt: "Critically damped motion (c^2 = 4mk) returns to equilibrium fastest without oscillating.",
      },
    },

    // ───────────────────────── Flashcards ─────────────────────────
    {
      type: "flashcard",
      title: "What a nonzero Wronskian tells you",
      topic: "second-order-homogeneous",
      difficulty: 2,
      payload: {
        front:
          "Two solutions $y_1, y_2$ of a 2nd-order linear homogeneous ODE have $W(y_1,y_2)(x_0) \\neq 0$. What can you conclude?",
        back: "They are **linearly independent** (a fundamental set), so every solution is $y = c_1y_1 + c_2y_2$. By Abel's theorem, $W$ is then nonzero on the whole interval.",
        hint: "Think independence.",
      },
      source: {
        doc: "notes2",
        locator: "§ 3",
        excerpt: "If W is nonzero at some point of the interval, the solutions are linearly independent",
      },
    },
    {
      type: "flashcard",
      title: "Laplace transforms of sine and cosine",
      topic: "laplace",
      difficulty: 1,
      payload: {
        front: "$\\mathcal{L}\\{\\sin bt\\} = \\ ?$ and $\\mathcal{L}\\{\\cos bt\\} = \\ ?$",
        back: "$\\mathcal{L}\\{\\sin bt\\} = \\dfrac{b}{s^2+b^2}$ and $\\mathcal{L}\\{\\cos bt\\} = \\dfrac{s}{s^2+b^2}$, for $s>0$. Trick: **s**ine gets $b$ on top, **c**osine gets $s$.",
      },
    },
    {
      type: "flashcard",
      title: "Newton's law of cooling solution",
      topic: "modeling",
      difficulty: 2,
      payload: {
        front: "Solve Newton's law of cooling $\\frac{dT}{dt} = -k(T - T_{env})$ with $T(0) = T_0$.",
        back: "$T(t) = T_{env} + (T_0 - T_{env})\\,e^{-kt}$ — the temperature **difference** decays exponentially toward the surroundings.",
        hint: "Substitute $u = T - T_{env}$.",
      },
    },
    {
      type: "flashcard",
      title: "Laplace transform of t^n",
      topic: "laplace",
      difficulty: 2,
      caption: "Made this card after missing it on a quiz. The factorial is the part everyone forgets! #laplace",
      author: "liam.k",
      payload: {
        front: "$\\mathcal{L}\\{t^n\\}$ for $n = 0, 1, 2, \\dots$",
        back: "$\\dfrac{n!}{s^{n+1}}$ for $s > 0$. So $\\mathcal{L}\\{1\\} = \\frac1s$, $\\mathcal{L}\\{t\\} = \\frac{1}{s^2}$, $\\mathcal{L}\\{t^2\\} = \\frac{2}{s^3}$.",
      },
    },

    // ───────────────────────── Common mistakes ─────────────────────────
    {
      type: "mistake",
      title: "Applying initial conditions too early",
      topic: "undetermined-coefficients",
      difficulty: 3,
      caption: "This costs more exam points than any algebra slip. ⚠️",
      payload: {
        wrong: "Solve for $c_1, c_2$ using $y_h$ alone, then tack $y_p$ on at the end.",
        right: "Form $y = y_h + y_p$ **first**, then apply $y(0)$ and $y'(0)$ to the whole thing.",
        why: "$y_p$ usually contributes to $y(0)$ and $y'(0)$. If you fit the constants without it, the final answer won't satisfy the initial conditions.",
        tip: "Sanity check: evaluate your final $y(0)$. If it isn't the given value, the constants were fitted to the wrong function.",
      },
      source: {
        doc: "notes2",
        locator: "§ 10",
        excerpt: "initial conditions must be applied to the full solution y_h + y_p, never to y_h alone",
      },
    },
    {
      type: "mistake",
      title: "Repeated root without the x",
      topic: "second-order-homogeneous",
      difficulty: 2,
      payload: {
        wrong: "For $y'' + 4y' + 4y = 0$ ($r=-2$ twice): $y = c_1e^{-2x} + c_2e^{-2x}$.",
        right: "$y = (c_1 + c_2x)e^{-2x}$ — the second solution is $xe^{-2x}$.",
        why: "$c_1e^{-2x} + c_2e^{-2x} = (c_1+c_2)e^{-2x}$ is one function with one effective constant, so it can't satisfy two initial conditions. You need two **independent** solutions; the Wronskian of $e^{-2x}$ and $xe^{-2x}$ is $e^{-4x} \\neq 0$.",
        tip: "Repeated root? Write the $x$ before you write anything else.",
      },
      source: {
        doc: "notes2",
        locator: "§ 6",
        excerpt: "Example: y'' + 4y' + 4y = 0 gives (r + 2)^2 = 0, so r = -2",
      },
    },
    {
      type: "mistake",
      title: "e^(x² + C) is NOT e^(x²) + C",
      topic: "separable",
      difficulty: 2,
      caption: "PSA from someone who lost points on this twice 😤 #diffeq",
      author: "liam.k",
      payload: {
        wrong: "$\\ln|y| = x^2 + C \\Rightarrow y = e^{x^2} + C$",
        right: "$\\ln|y| = x^2 + C \\Rightarrow y = e^{C}e^{x^2} = Ae^{x^2}$",
        why: "Exponentiating turns a sum in the exponent into a **product**: $e^{a+b} = e^ae^b$. The constant becomes a multiplier $A = \\pm e^{C}$, which also absorbs the absolute value.",
        tip: "Rename $\\pm e^{C}$ as a fresh constant $A$ right away (and note $A=0$ gives the equilibrium solution $y=0$).",
      },
    },

    // ───────────────────────── Carousels ─────────────────────────
    {
      type: "carousel",
      title: "The 3 root cases, one slide each",
      topic: "second-order-homogeneous",
      difficulty: 2,
      caption: "Save this for exam week 📌 Swipe through all three cases. #diffeq",
      payload: {
        slides: [
          {
            title: "Start with the characteristic equation",
            body: "For $ay''+by'+cy=0$, solve $ar^2+br+c=0$. The discriminant $\\Delta = b^2-4ac$ decides the case.",
          },
          {
            title: "Δ > 0: distinct real roots",
            body: "$y = c_1e^{r_1x}+c_2e^{r_2x}$\n\nExample: $y''-5y'+6y=0 \\Rightarrow r = 2, 3$.",
          },
          {
            title: "Δ = 0: repeated root",
            body: "$y=(c_1+c_2x)e^{rx}$ with $r=-\\frac{b}{2a}$\n\nExample: $y''+4y'+4y=0 \\Rightarrow r=-2$ (twice).",
          },
          {
            title: "Δ < 0: complex roots α ± βi",
            body: "$y=e^{\\alpha x}(c_1\\cos\\beta x+c_2\\sin\\beta x)$\n\nExample: $y''+2y'+5y=0 \\Rightarrow r=-1\\pm2i$.",
          },
          {
            title: "Read the behavior",
            body: "Negative real parts ⇒ decay to 0. Positive ⇒ growth. Complex ⇒ oscillation. For springs these are exactly the overdamped, critically damped, and underdamped cases.",
          },
        ],
      },
      source: {
        doc: "notes2",
        locator: "§ 5",
        excerpt: "the general solution is y = c1 e^(r1 x) + c2 e^(r2 x)",
      },
    },
    {
      type: "carousel",
      title: "Solving an IVP with Laplace in 5 steps",
      topic: "laplace",
      difficulty: 3,
      caption: "Initial conditions get built in for free. Swipe → #laplace",
      payload: {
        slides: [
          {
            title: "1. Transform both sides",
            body: "Use linearity with $\\mathcal{L}\\{y'\\}=sY-y(0)$ and $\\mathcal{L}\\{y''\\}=s^2Y-sy(0)-y'(0)$. The initial conditions enter **automatically**.",
          },
          {
            title: "2. Solve for Y(s)",
            body: "Example: $y'+2y=0,\\ y(0)=5$ gives $sY-5+2Y=0$, so $Y=\\dfrac{5}{s+2}$.",
          },
          {
            title: "3. Partial fractions if needed",
            body: "Break $Y(s)$ into simple pieces like $\\frac{A}{s-a}$ or $\\frac{Bs+C}{s^2+b^2}$ that match table entries.",
          },
          {
            title: "4. Invert with the table",
            body: "$\\mathcal{L}^{-1}\\left\\{\\dfrac{5}{s+2}\\right\\} = 5e^{-2t}$.",
          },
          {
            title: "5. Check",
            body: "$y=5e^{-2t}$: $y'+2y=-10e^{-2t}+10e^{-2t}=0$ ✓ and $y(0)=5$ ✓.",
          },
        ],
      },
    },

    // ───────────────────────── Reels ─────────────────────────
    {
      type: "reel",
      title: "Resonance in 30 seconds",
      topic: "undetermined-coefficients",
      difficulty: 3,
      caption: "Why bridges, wine glasses, and swings all care about natural frequency. 🎢 #resonance",
      payload: {
        scenes: [
          { text: "Push a swing at just the right rhythm…", emoji: "🎢" },
          { text: "…and it goes higher every time. That's resonance.", emoji: "📈" },
          { text: "Undamped oscillator forced at its natural frequency:", latex: "y'' + 4y = \\cos 2x" },
          {
            text: "The usual guess fails — cos 2x and sin 2x already solve the homogeneous equation",
            emoji: "🚫",
          },
          { text: "Multiply by x (the modification rule):", latex: "y_p = \\frac{x}{4}\\sin 2x" },
          { text: "That factor of x = an amplitude that grows without bound", emoji: "💥" },
        ],
        summary:
          "Forcing an undamped system at its natural frequency makes the particular solution grow linearly in time.",
      },
      source: {
        doc: "notes2",
        locator: "§ 12",
        excerpt: "Physically, this is resonance: forcing an undamped system at its natural frequency.",
      },
    },
    {
      type: "reel",
      title: "Integrating factor speedrun ⚡",
      topic: "linear-first-order",
      difficulty: 2,
      caption: "the 4-step routine I use on every linear ODE 🏃‍♀️ #diffeq",
      author: "emma.r",
      payload: {
        scenes: [
          { text: "First-order linear? Standard form first.", latex: "y' + P(x)\\,y = Q(x)", emoji: "📝" },
          { text: "Build the integrating factor:", latex: "\\mu = e^{\\int P\\,dx}" },
          { text: "Multiply through — the left side is now a product rule!", latex: "(\\mu y)' = \\mu Q" },
          { text: "Integrate both sides (the +C goes here)", emoji: "➕" },
          {
            text: "Divide by μ. Done.",
            latex: "y = \\frac{1}{\\mu}\\left(\\int \\mu Q\\,dx + C\\right)",
            emoji: "✅",
          },
        ],
        summary: "Standard form → μ = e^∫P dx → (μy)' = μQ → integrate → divide by μ.",
      },
    },

    // ───────────────────────── Diagrams ─────────────────────────
    {
      type: "diagram",
      title: "Underdamped motion inside its envelope",
      topic: "modeling",
      difficulty: 2,
      caption: "The wiggle is β, the shrinking envelope is α. 📉",
      payload: {
        kind: "plot",
        expressions: [
          { expr: "exp(-0.3*x)*cos(2*x)", label: "x(t) = e^(−0.3t) cos 2t" },
          { expr: "exp(-0.3*x)", label: "envelope e^(−0.3t)" },
          { expr: "-exp(-0.3*x)", label: "−e^(−0.3t)" },
        ],
        xMin: 0,
        xMax: 15,
        yMin: -1.1,
        yMax: 1.1,
        points: [{ x: 0, y: 1, label: "x(0) = 1" }],
        explanation:
          "The solution $x(t) = e^{-0.3t}\\cos 2t$ oscillates at angular frequency $\\beta = 2$ while the real part $\\alpha = -0.3$ shrinks the amplitude. It comes from roots $r = -0.3 \\pm 2i$, i.e. the equation $x'' + 0.6x' + 4.09x = 0$.",
      },
    },
    {
      type: "diagram",
      title: "Overdamped vs critical vs underdamped",
      topic: "second-order-homogeneous",
      difficulty: 3,
      caption: "Same starting point, three personalities. Which curve is which root case? 🎛️",
      payload: {
        kind: "plot",
        expressions: [
          { expr: "2*exp(-x) - exp(-2*x)", label: "Overdamped: y''+3y'+2y=0" },
          { expr: "(1 + x)*exp(-x)", label: "Critical: y''+2y'+y=0" },
          { expr: "exp(-0.2*x)*(cos(2*x) + 0.1*sin(2*x))", label: "Underdamped: y''+0.4y'+4.04y=0" },
        ],
        xMin: 0,
        xMax: 10,
        yMin: -0.8,
        yMax: 1.1,
        explanation:
          "All three start at $y(0)=1$ with $y'(0)=0$. The overdamped curve (distinct real roots $-1, -2$) creeps back; the critically damped curve (repeated root $-1$) returns without overshooting; the underdamped curve (roots $-0.2 \\pm 2i$) overshoots and oscillates as it decays.",
      },
      source: {
        doc: "notes2",
        locator: "§ 8",
        excerpt: "Overdamped motion (c^2 > 4mk) returns to equilibrium without oscillating.",
      },
    },
    {
      type: "diagram",
      title: "Newton's law of cooling, visualized",
      topic: "modeling",
      difficulty: 1,
      caption: "Your coffee never actually reaches room temperature — mathematically. ☕📉",
      payload: {
        kind: "plot",
        expressions: [
          { expr: "20 + 70*exp(-0.1*x)", label: "T(t) = 20 + 70e^(−0.1t)" },
          { expr: "20", label: "Room temperature 20 °C" },
        ],
        xMin: 0,
        xMax: 40,
        yMin: 0,
        yMax: 100,
        points: [
          { x: 0, y: 90, label: "90 °C" },
          { x: 10, y: 45.75, label: "≈ 45.8 °C at 10 min" },
        ],
        explanation:
          "The temperature difference $T - 20$ decays exponentially, so the curve approaches room temperature asymptotically and never crosses it. Every $\\frac{1}{k} = 10$ minutes the difference shrinks by a factor of $e$.",
      },
    },

    // ───────────────────────── Challenges ─────────────────────────
    {
      type: "challenge",
      title: "Why does one forcing blow up and the other doesn't?",
      topic: "undetermined-coefficients",
      difficulty: 4,
      caption: "Concept challenge 🧩 Use the hints if you need them.",
      payload: {
        prompt:
          "Consider $y'' + 4y = \\cos(\\omega x)$ with no damping. For $\\omega = 3$ the solution stays bounded, but for $\\omega = 2$ it grows without bound. Why?",
        hints: [
          "Find the natural frequency: solve $r^2 + 4 = 0$.",
          "Does the usual trial $A\\cos\\omega x + B\\sin\\omega x$ duplicate a homogeneous solution for either value of $\\omega$?",
          "When it duplicates, the modification rule multiplies by $x$…",
        ],
        options: [
          "At $\\omega = 2$ the forcing matches the natural frequency, so $y_p$ needs a factor of $x$ and grows linearly",
          "At $\\omega = 2$ the forcing is stronger than at $\\omega = 3$",
          "The equation becomes nonlinear when $\\omega = 2$",
          "At $\\omega = 3$ damping removes the growth",
        ],
        correctIndex: 0,
        modelAnswer:
          "The homogeneous solutions are $\\cos 2x$ and $\\sin 2x$ (natural frequency 2). For $\\omega = 3$, $y_p = -\\tfrac15\\cos 3x$ is bounded. For $\\omega = 2$ the trial duplicates a homogeneous solution, so $y_p = \\tfrac{x}{4}\\sin 2x$ — its amplitude grows linearly: resonance.",
        explanation:
          "Resonance happens when an undamped system is forced at its natural frequency $\\omega_0 = \\sqrt{k/m}$. The forcing amplitude is the same in both cases — only the frequency match matters. Any damping $c > 0$ keeps the response bounded.",
        followUp: {
          question: "Which forcing causes resonance in $y'' + 9y = f(x)$?",
          options: ["$f = \\cos x$", "$f = e^{3x}$", "$f = \\sin 3x$", "$f = \\cos 9x$"],
          correctIndex: 2,
          explanation:
            "The natural frequency is $\\omega_0 = \\sqrt9 = 3$, and $\\sin 3x$ solves the homogeneous equation. $\\cos 9x$ is a trap: the frequency is $\\sqrt{9}$, not $9$.",
        },
      },
      source: {
        doc: "notes2",
        locator: "§ 12",
        excerpt: "This leads to y_p = (x/4) sin 2x, whose amplitude grows without bound.",
      },
    },
    {
      type: "challenge",
      title: "Reverse-engineer the ODE",
      topic: "second-order-homogeneous",
      difficulty: 4,
      caption: "Going backwards is the real test of understanding. 🔁",
      payload: {
        prompt:
          "A constant-coefficient equation $y'' + by' + cy = 0$ has general solution $y = e^{-2x}(c_1\\cos 3x + c_2\\sin 3x)$. Find $b$ and $c$.",
        hints: [
          "What roots produce this solution? Read off $\\alpha$ and $\\beta$.",
          "The roots are $-2 \\pm 3i$. A quadratic with roots $r_1, r_2$ is $(r - r_1)(r - r_2)$.",
          "Expand $(r+2)^2 + 9$.",
        ],
        options: ["$b = 4,\\ c = 13$", "$b = -4,\\ c = 13$", "$b = 4,\\ c = 9$", "$b = 2,\\ c = 3$"],
        correctIndex: 0,
        modelAnswer:
          "The roots are $r = -2 \\pm 3i$, so the characteristic polynomial is $(r+2)^2 + 9 = r^2 + 4r + 13$. Therefore $y'' + 4y' + 13y = 0$: $b = 4$ and $c = 13$.",
        explanation:
          "Working backwards from solution to equation tests whether you really understand the root cases: $\\alpha = -b/2$ gives $b = 4$, and $c = \\alpha^2 + \\beta^2 = 4 + 9 = 13$.",
        followUp: {
          question: "Which ODE has general solution $y = (c_1 + c_2x)e^{x}$?",
          options: ["$y'' + 2y' + y = 0$", "$y'' - 2y' + y = 0$", "$y'' - y = 0$", "$y'' + y = 0$"],
          correctIndex: 1,
          explanation: "A repeated root $r = 1$ means $(r-1)^2 = r^2 - 2r + 1$, so the equation is $y'' - 2y' + y = 0$.",
        },
      },
      source: {
        doc: "notes2",
        locator: "§ 7",
        excerpt: "with alpha = -b/(2a) and beta = sqrt(4ac - b^2)/(2a)",
      },
    },
  ],
};

export default course;
