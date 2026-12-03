import type { SeedCourse } from "../types";

const course: SeedCourse = {
  key: "aerospace",
  name: "Intro to Aerospace Engineering",
  code: "AOE 2104",
  subject: "aerospace",
  color: "#ea580c",
  emoji: "✈️",
  description:
    "Your first look at how aircraft fly: the atmosphere, lift, drag, and the performance numbers that tie them together.",
  topics: [
    {
      key: "atmosphere",
      name: "Standard Atmosphere",
      description:
        "The International Standard Atmosphere model of how temperature, pressure, and density change with altitude.",
    },
    {
      key: "lift",
      name: "Lift & Airfoils",
      description:
        "How wings generate lift: the lift coefficient, angle of attack, aspect ratio, and stall.",
    },
    {
      key: "drag",
      name: "Drag & the Drag Polar",
      description:
        "Parasite and induced drag, Oswald efficiency, and the drag polar C_D = C_D,0 + K C_L².",
    },
    {
      key: "bernoulli",
      name: "Bernoulli & Airspeed",
      description:
        "Bernoulli's equation, dynamic pressure, and how pitot-static systems measure airspeed.",
    },
    {
      key: "compressibility",
      name: "Mach Number & Compressibility",
      description:
        "The speed of sound, Mach number, flight regimes, and when compressibility starts to matter.",
    },
    {
      key: "performance",
      name: "Aircraft Performance",
      description:
        "Lift-to-drag ratio, stall speed, gliding flight, and the speeds that optimize efficiency.",
    },
  ],
  documents: [
    {
      key: "lec4",
      title: "Lecture 4 — Lift, Drag & the Drag Polar",
      filename: "Lecture 4 - Lift Drag and the Drag Polar.pdf",
      kind: "lecture",
      sections: [
        {
          locator: "Slide 1",
          heading: "Why Lift and Drag Matter",
          text: "Every phase of flight is a balance of four forces: lift, weight, thrust, and drag. In steady, level, unaccelerated flight, lift equals weight and thrust equals drag. This lecture develops the tools engineers use to predict the aerodynamic forces on a wing: dynamic pressure, the nondimensional lift and drag coefficients, and the drag polar. Together they let us estimate how fast an aircraft must fly to stay aloft, how much thrust it needs, and how efficiently it converts lift into range. Keep the units consistent throughout: we work in SI, with force in newtons, area in square meters, and speed in meters per second.",
        },
        {
          locator: "Slide 2",
          heading: "Dynamic Pressure",
          text: "Dynamic pressure is the kinetic energy per unit volume of the freestream flow, defined as q = ½ρV², where ρ is the air density and V is the freestream velocity. It has units of pressure (pascals) and sets the scale of every aerodynamic force on the vehicle. At standard sea level the density is 1.225 kg/m³, so an aircraft flying at 50 m/s experiences a dynamic pressure of about 1531 Pa. Because q depends on the square of velocity, doubling airspeed quadruples the dynamic pressure. Density falls with altitude, which is why aircraft must fly faster at altitude to generate the same dynamic pressure.",
        },
        {
          locator: "Slide 3",
          heading: "The Lift Equation",
          text: "Lift is the component of the aerodynamic force perpendicular to the freestream. Engineers write it as L = q S C_L, where S is the wing planform area and C_L is the lift coefficient. The lift coefficient is a nondimensional number that captures the effects of airfoil shape and angle of attack, so the same C_L data can be used for a wind-tunnel model and a full-scale aircraft at the same Reynolds and Mach numbers. For a given C_L, lift scales with both dynamic pressure and wing area. In steady level flight L = W, which links the aircraft's weight to the speed and lift coefficient it must fly at.",
        },
        {
          locator: "Slide 4",
          heading: "Lift Coefficient and Angle of Attack",
          text: "The angle of attack α is the angle between the wing chord line and the oncoming freestream. Below stall, the lift coefficient increases almost linearly with angle of attack: C_L = a(α − α_L=0), where a is the lift curve slope and α_L=0 is the zero-lift angle. Thin airfoil theory predicts a two-dimensional lift curve slope of 2π per radian, or about 0.11 per degree. A symmetric airfoil produces zero lift at zero angle of attack, while a cambered airfoil has a negative zero-lift angle, so it still generates lift at α = 0.",
        },
        {
          locator: "Slide 5",
          heading: "Stall",
          text: "As angle of attack increases, the adverse pressure gradient on the upper surface grows until the boundary layer separates from the wing. Beyond this critical angle, lift drops sharply and drag rises: the wing has stalled. The peak value of the lift coefficient is called C_L,max, and for typical airfoils it occurs at an angle of attack of roughly 12 to 16 degrees. Stall is set by angle of attack, not airspeed, so a wing can stall at any speed or attitude if the critical angle is exceeded. The lowest steady flight speed, the stall speed, occurs when the wing operates at C_L,max.",
        },
        {
          locator: "Slide 6",
          heading: "Finite Wings and Aspect Ratio",
          text: "A real wing has tips, and the pressure difference between the lower and upper surfaces drives air around each tip, forming trailing wingtip vortices. These vortices induce a downward velocity, called downwash, over the wing, which tilts the local relative wind and reduces the effective angle of attack. The aspect ratio, AR = b²/S, where b is the wingspan, measures how long and slender the wing is. A finite wing has a lower lift curve slope than its two-dimensional airfoil, and the reduction is smaller for high aspect ratio wings. High-performance gliders often have aspect ratios above 20, while fighters are closer to 3.",
        },
        {
          locator: "Slide 7",
          heading: "The Drag Equation",
          text: "Drag is the component of the aerodynamic force parallel to the freestream, opposing the motion. By analogy with lift, D = q S C_D, where C_D is the drag coefficient referenced to the same wing area S. Using the same reference area for lift and drag lets us form the lift-to-drag ratio directly from the coefficients. The total drag coefficient of an aircraft is the sum of contributions that do not depend on lift and contributions that do. Separating these two parts is the key idea behind the drag polar developed later in this lecture.",
        },
        {
          locator: "Slide 8",
          heading: "Parasite Drag",
          text: "Parasite drag is the drag that exists even when the wing produces no lift. It has three main contributions. Skin friction drag comes from shear stress in the boundary layer acting on the wetted surface. Pressure drag, also called form drag, arises when flow separation leaves a low-pressure wake behind the body. Interference drag appears where components such as the wing and fuselage meet and their flow fields interact. The parasite drag of the whole aircraft is represented by the zero-lift drag coefficient, C_D,0. Streamlining, smooth surfaces, and careful fairing of junctions all reduce C_D,0.",
        },
        {
          locator: "Slide 9",
          heading: "Induced Drag",
          text: "Induced drag is the drag due to lift. Because downwash tilts the local relative wind, the wing's lift vector is tilted backward, and its rearward component appears as drag. For a finite wing the induced drag coefficient is C_D,i = C_L² / (π e AR). Induced drag grows with the square of the lift coefficient, so it dominates at low speed and high angle of attack, such as during takeoff, climb, and landing. In steady level flight, induced drag decreases as airspeed increases, because the wing needs a smaller C_L to support the same weight. Increasing aspect ratio is the most direct way to reduce induced drag.",
        },
        {
          locator: "Slide 10",
          heading: "Oswald Efficiency Factor",
          text: "The span efficiency factor e, often called the Oswald efficiency factor, measures how close a wing comes to the ideal spanwise lift distribution. An elliptical lift distribution produces uniform downwash along the span and the minimum possible induced drag, corresponding to e = 1. Real wings and complete aircraft typically have Oswald efficiency factors between about 0.7 and 0.85, because of non-elliptical loading, fuselage interference, and the variation of parasite drag with lift. Winglets and careful twist distributions can raise e, but no practical aircraft reaches exactly 1.",
        },
        {
          locator: "Slide 11",
          heading: "The Drag Polar",
          text: "Combining parasite and induced drag gives the drag polar: C_D = C_D,0 + K C_L², where K = 1/(π e AR) is the induced drag factor. Plotted with C_L on one axis and C_D on the other, the polar is a parabola whose minimum drag coefficient, C_D,0, occurs at zero lift. Each point on the curve corresponds to a different angle of attack and therefore a different flight condition. The drag polar summarizes the aerodynamic efficiency of an entire aircraft in two numbers, C_D,0 and K, and it is the starting point for nearly every performance calculation.",
        },
        {
          locator: "Slide 12",
          heading: "Maximum Lift-to-Drag Ratio",
          text: "The lift-to-drag ratio L/D = C_L/C_D measures aerodynamic efficiency: how much lift the aircraft gets for each newton of drag. Using the drag polar, L/D is maximized when the induced drag equals the parasite drag, that is, when K C_L² = C_D,0. The corresponding lift coefficient is C_L* = √(C_D,0/K), and the maximum lift-to-drag ratio is (L/D)max = 1/(2√(C_D,0 K)). Flying at (L/D)max minimizes the thrust required in level flight, gives the longest glide distance from a given altitude, and gives the maximum range of a propeller-driven airplane.",
        },
        {
          locator: "Slide 13",
          heading: "Worked Example",
          text: "Consider a light aircraft with wing area S = 16 m², aspect ratio AR = 8, Oswald efficiency e = 0.8, and zero-lift drag coefficient C_D,0 = 0.025. The induced drag factor is K = 1/(π × 0.8 × 8) ≈ 0.0497. The lift coefficient for maximum L/D is C_L* = √(0.025/0.0497) ≈ 0.709, and the maximum lift-to-drag ratio is (L/D)max = 1/(2√(0.025 × 0.0497)) ≈ 14.2. At this condition the total drag coefficient is 2C_D,0 = 0.050, exactly twice the zero-lift value, because induced and parasite drag are equal.",
        },
        {
          locator: "Slide 14",
          heading: "Key Takeaways",
          text: "Dynamic pressure, q = ½ρV², sets the scale of all aerodynamic forces. Lift and drag are written as L = q S C_L and D = q S C_D, with coefficients that depend on angle of attack, shape, Reynolds number, and Mach number. Below stall, C_L rises linearly with angle of attack; at the critical angle the flow separates and the wing stalls. Total drag is parasite drag plus induced drag, captured by the drag polar C_D = C_D,0 + K C_L². Higher aspect ratio and higher Oswald efficiency reduce K, and the best aerodynamic efficiency occurs where induced drag equals parasite drag.",
        },
      ],
    },
  ],
  posts: [
    // ───────────────────────── Bernoulli & airspeed ─────────────────────────
    {
      type: "concept",
      title: "Dynamic pressure: the scale of every aero force",
      topic: "bernoulli",
      difficulty: 1,
      caption:
        "The one term that shows up in every aero force equation. Learn it once, use it forever ✈️ #aero",
      tags: ["dynamic-pressure", "fundamentals"],
      payload: {
        headline: "Dynamic pressure q = ½ρV² sets the size of every aerodynamic force",
        points: [
          "$q$ is the kinetic energy per unit volume of the freestream",
          "Units are pascals — it really is a pressure",
          "Double the speed → 4× the dynamic pressure",
          "Lower density at altitude → less $q$ at the same speed",
        ],
        explanation:
          "Every aerodynamic force is written as $F = q\\,S\\,C_F$: dynamic pressure times a reference area times a nondimensional coefficient. That makes $q = \\tfrac{1}{2}\\rho V^2$ the master scaling term. At sea level ($\\rho = 1.225\\ \\text{kg/m}^3$) and $V = 50$ m/s, $q \\approx 1531$ Pa.",
        example:
          "At 100 m/s at sea level: $q = 0.5(1.225)(100^2) = 6125$ Pa — four times the 50 m/s value.",
        check: {
          question: "If airspeed triples at constant density, dynamic pressure becomes…",
          options: ["3× larger", "6× larger", "9× larger", "Unchanged"],
          correctIndex: 2,
          explanation: "$q \\propto V^2$, so tripling $V$ gives $3^2 = 9\\times$ the dynamic pressure.",
        },
      },
      source: {
        doc: "lec4",
        locator: "Slide 2",
        excerpt: "Dynamic pressure is the kinetic energy per unit volume of the freestream flow",
      },
    },
    {
      type: "equation",
      title: "Bernoulli's equation",
      topic: "bernoulli",
      difficulty: 2,
      caption: "Static + dynamic = total. The equation behind your airspeed indicator. 🧭",
      tags: ["bernoulli"],
      payload: {
        name: "Bernoulli's equation (incompressible)",
        latex: "p + \\frac{1}{2}\\rho V^2 = p_0",
        variables: [
          { symbol: "p", meaning: "Static pressure", units: "Pa" },
          { symbol: "\\rho", meaning: "Air density (treated as constant)", units: "kg/m³" },
          { symbol: "V", meaning: "Local flow speed", units: "m/s" },
          {
            symbol: "p_0",
            meaning: "Total (stagnation) pressure, constant along a streamline",
            units: "Pa",
          },
        ],
        explanation:
          "Along a streamline in steady, inviscid, incompressible flow, static pressure plus dynamic pressure stays constant. Where the flow speeds up, static pressure drops; where it slows to rest, static pressure rises to the total pressure $p_0$.",
        whenToUse:
          "Low-speed flow (roughly $M < 0.3$) along a streamline with negligible viscous losses — for example, pitot-static airspeed measurement.",
        pitfalls:
          "Don't apply it across a propeller or through a shock wave, and don't use this form above about Mach 0.3 without compressibility corrections.",
      },
    },
    {
      type: "numeric",
      title: "Pitot tube to airspeed",
      topic: "bernoulli",
      difficulty: 2,
      caption: "Your airspeed indicator is secretly solving Bernoulli all flight long 🧮",
      tags: ["pitot", "airspeed"],
      payload: {
        question:
          "A pitot-static probe at sea level ($\\rho = 1.225\\ \\text{kg/m}^3$) measures a pressure difference $p_0 - p = 1531.25$ Pa. What is the airspeed in m/s?",
        answer: 50,
        tolerance: 0.02,
        units: "m/s",
        steps: [
          "Bernoulli between the freestream and the pitot tip: $p_0 - p = \\tfrac{1}{2}\\rho V^2$",
          "Solve for speed: $V = \\sqrt{\\dfrac{2(p_0 - p)}{\\rho}}$",
          "Substitute: $V = \\sqrt{\\dfrac{2(1531.25)}{1.225}} = \\sqrt{2500}$",
          "$V = 50$ m/s",
        ],
        commonMistakes: [
          {
            answer: 35.36,
            explanation:
              "You dropped the factor of 2: $\\sqrt{1531.25/1.225} = \\sqrt{1250} \\approx 35.4$ m/s. The ½ in dynamic pressure becomes a 2 when you solve for $V$.",
          },
          {
            answer: 2500,
            explanation: "That's $V^2$ in m²/s², not $V$ — take the square root.",
          },
        ],
        hint: "The pressure difference the probe measures is exactly the dynamic pressure.",
      },
    },
    {
      type: "mistake",
      title: "Plugging km/h into q = ½ρV²",
      topic: "bernoulli",
      difficulty: 1,
      author: "dev_patel",
      caption: "Lost 10 points on a quiz for this exact thing 😭 convert your units first, people",
      tags: ["units"],
      payload: {
        wrong:
          "Using $V = 180$ km/h directly: $q = 0.5(1.225)(180^2) \\approx 19{,}845$ Pa.",
        right:
          "Convert first: $180 / 3.6 = 50$ m/s, so $q = 0.5(1.225)(50^2) \\approx 1531$ Pa.",
        why:
          "SI pressure (Pa = N/m²) requires speed in m/s. Because $V$ is squared, a km/h slip inflates $q$ by $3.6^2 \\approx 13$ — and every force you compute after that.",
        tip: "Divide km/h by 3.6 (and knots by 1.944) before touching any aero equation.",
      },
    },
    {
      type: "mistake",
      title: "The equal transit time myth",
      topic: "bernoulli",
      difficulty: 2,
      caption: "Still in some popular explanations. Still wrong. 🙅",
      tags: ["lift", "misconception"],
      payload: {
        wrong:
          "Air over the curved top must travel farther and 'meet up' with the air underneath at the trailing edge, so it goes faster and creates lower pressure.",
        right:
          "Nothing forces the parcels to reunite. In reality, air over the top reaches the trailing edge *before* the air underneath. Lift comes from the wing turning the flow downward, which sets up a pressure difference — lower pressure on top, higher pressure below.",
        why:
          "The equal-transit story gets the 'faster on top, lower pressure' part right but invents the cause, and it predicts far too little lift. It also can't explain why flat plates and symmetric airfoils at an angle of attack, or aircraft flying inverted, still produce lift.",
        tip: "Explain lift with flow turning plus pressure differences — Bernoulli along streamlines and Newton's third law are two views of the same physics.",
      },
    },
    {
      type: "flashcard",
      title: "Equivalent vs. true airspeed",
      topic: "bernoulli",
      difficulty: 3,
      author: "noah.lift",
      caption: "Took me way too long to get this one. The wing only cares about q! 🛩️",
      tags: ["airspeed"],
      payload: {
        front: "What is equivalent airspeed (EAS), and how does it relate to true airspeed $V$?",
        back: "EAS is the sea-level speed that would produce the same dynamic pressure: $V_E = V\\sqrt{\\rho/\\rho_0}$. Since $\\rho < \\rho_0$ at altitude, EAS < TAS — and the aerodynamic forces depend on EAS.",
        hint: "Same dynamic pressure, but at sea-level density.",
      },
    },
    {
      type: "mcq",
      title: "What does a pitot-static system measure?",
      topic: "bernoulli",
      difficulty: 2,
      caption: "Two holes, one pressure difference, one airspeed. ✅",
      tags: ["pitot"],
      payload: {
        question: "A pitot-static system determines airspeed by measuring…",
        options: [
          "Total pressure alone",
          "The difference between total and static pressure",
          "Static pressure alone",
          "Air temperature and density",
        ],
        correctIndex: 1,
        explanation:
          "The pitot tube senses total pressure $p_0$ and the static port senses $p$. Their difference is the dynamic pressure $\\tfrac{1}{2}\\rho V^2$, from which speed follows.",
        optionExplanations: [
          "Total pressure also depends on altitude (static pressure), so on its own it can't give speed.",
          "Correct — $p_0 - p = \\tfrac{1}{2}\\rho V^2$.",
          "Static pressure gives altitude (that's the altimeter), not airspeed.",
          "Temperature and density are used for corrections (e.g., to get true airspeed), but the primary measurement is a pressure difference.",
        ],
      },
    },

    // ───────────────────────────── Lift & airfoils ─────────────────────────────
    {
      type: "equation",
      title: "The lift equation",
      topic: "lift",
      difficulty: 1,
      caption: "L = qSC_L. Tattoo it somewhere visible. 🛫 #aero",
      tags: ["lift"],
      payload: {
        name: "Lift equation",
        latex: "L = q_\\infty S C_L = \\tfrac{1}{2}\\rho_\\infty V_\\infty^2 S C_L",
        variables: [
          { symbol: "L", meaning: "Lift force", units: "N" },
          { symbol: "q_\\infty", meaning: "Freestream dynamic pressure", units: "Pa" },
          { symbol: "S", meaning: "Wing planform (reference) area", units: "m²" },
          { symbol: "C_L", meaning: "Lift coefficient (dimensionless)" },
          { symbol: "\\rho_\\infty", meaning: "Freestream air density", units: "kg/m³" },
          { symbol: "V_\\infty", meaning: "Freestream velocity", units: "m/s" },
        ],
        explanation:
          "Lift equals dynamic pressure times wing area times a nondimensional lift coefficient. All the messy physics of airfoil shape and angle of attack is packed into $C_L$.",
        whenToUse:
          "Any time you need the lift of a wing or aircraft. In steady level flight, set $L = W$ to find the required speed or lift coefficient.",
        pitfalls:
          "$S$ is the planform (top-view) area, not the wetted area, and $C_L$ must be referenced to the same $S$ you use.",
      },
      source: {
        doc: "lec4",
        locator: "Slide 3",
        excerpt:
          "Engineers write it as L = q S C_L, where S is the wing planform area and C_L is the lift coefficient.",
      },
    },
    {
      type: "concept",
      title: "Angle of attack drives the lift curve",
      topic: "lift",
      difficulty: 2,
      caption: "The most important graph in aero 101. 📈",
      tags: ["lift-curve", "angle-of-attack"],
      payload: {
        headline: "Below stall, C_L rises linearly with angle of attack",
        points: [
          "$\\alpha$ = angle between the chord line and the freestream",
          "Linear range: $C_L = a(\\alpha - \\alpha_{L=0})$",
          "Thin airfoil theory: $a_0 = 2\\pi$ per rad ≈ 0.11 per degree",
          "Cambered airfoils still lift at $\\alpha = 0$",
        ],
        explanation:
          "The lift curve is the plot of $C_L$ versus $\\alpha$. Its slope $a$ tells you how much extra lift each degree buys. A symmetric airfoil passes through the origin; camber shifts the curve left (negative zero-lift angle), so the wing still lifts at zero angle of attack. The linear range ends near stall, where the curve rounds over at $C_{L,\\max}$.",
        example:
          "A cambered airfoil with $\\alpha_{L=0} = -2^\\circ$ and $a = 0.11$/deg at $\\alpha = 4^\\circ$: $C_L = 0.11\\,(4 - (-2)) = 0.66$.",
        check: {
          question: "A symmetric airfoil at $\\alpha = 0^\\circ$ produces…",
          options: ["Zero lift", "Maximum lift", "Negative lift", "Lift equal to the aircraft's weight"],
          correctIndex: 0,
          explanation:
            "Symmetric airfoils have $\\alpha_{L=0} = 0$, so $C_L = 0$ at zero angle of attack.",
        },
      },
      source: {
        doc: "lec4",
        locator: "Slide 4",
        excerpt: "Below stall, the lift coefficient increases almost linearly with angle of attack",
      },
    },
    {
      type: "mcq",
      title: "Thin airfoil lift curve slope",
      topic: "lift",
      difficulty: 3,
      caption: "2π shows up everywhere. Here's one of its best cameos. 🥧",
      tags: ["thin-airfoil-theory"],
      payload: {
        question: "Thin airfoil theory predicts what two-dimensional lift curve slope?",
        options: [
          "$\\pi$ per radian (≈ 0.055 per degree)",
          "$1$ per degree",
          "$2\\pi$ per radian (≈ 0.11 per degree)",
          "$2\\pi$ per degree",
        ],
        correctIndex: 2,
        explanation:
          "$a_0 = 2\\pi\\ \\text{rad}^{-1}$. Converting: $2\\pi \\times \\pi/180 \\approx 0.110$ per degree. Real airfoils come close to this value; finite wings have a lower slope.",
        optionExplanations: [
          "That's half the thin airfoil value.",
          "Far too large — it would give $C_L = 10$ at 10°.",
          "Correct.",
          "Unit mix-up: $2\\pi$ is per radian, not per degree.",
        ],
      },
      source: {
        doc: "lec4",
        locator: "Slide 4",
        excerpt:
          "Thin airfoil theory predicts a two-dimensional lift curve slope of 2π per radian, or about 0.11 per degree.",
      },
    },
    {
      type: "concept",
      title: "What actually happens at stall",
      topic: "lift",
      difficulty: 2,
      caption: "Stall isn't the engine stopping — it's the airflow giving up. 🌪️",
      tags: ["stall"],
      payload: {
        headline: "Stall = flow separation at the critical angle of attack",
        points: [
          "Adverse pressure gradient grows as $\\alpha$ increases",
          "Boundary layer separates → lift drops, drag spikes",
          "Typical $C_{L,\\max}$ occurs around 12–16°",
          "Set by angle of attack — not by airspeed",
        ],
        explanation:
          "On the upper surface, air must slow down as it travels from the suction peak toward the trailing edge — an adverse pressure gradient. At high angle of attack this gradient becomes too strong for the boundary layer, which separates and leaves a turbulent wake. Past the critical angle, $C_L$ falls and pressure drag rises sharply.",
        realWorld:
          "Flaps and slats raise $C_{L,\\max}$, which is why airliners extend them for takeoff and landing: they let the wing fly slower without stalling.",
        check: {
          question: "Beyond the critical angle of attack, lift…",
          options: ["Keeps increasing linearly", "Drops sharply", "Becomes exactly zero", "Is unaffected"],
          correctIndex: 1,
          explanation:
            "Flow separation destroys much of the upper-surface suction, so lift drops sharply — but not all the way to zero.",
        },
      },
      source: {
        doc: "lec4",
        locator: "Slide 5",
        excerpt:
          "the adverse pressure gradient on the upper surface grows until the boundary layer separates from the wing",
      },
    },
    {
      type: "mistake",
      title: "Stall is about speed? Not quite",
      topic: "lift",
      difficulty: 2,
      caption: "Pilots drill this one for a reason. Angle of attack is king. 👑",
      tags: ["stall", "misconception"],
      payload: {
        wrong:
          "\"Stall happens when the plane flies too slowly,\" so as long as you keep your speed up, you can't stall.",
        right:
          "A wing stalls when it exceeds its critical angle of attack. That can happen at any airspeed — for example in a steep turn or an abrupt pull-up, where the load factor demands a high $C_L$.",
        why:
          "In 1-g level flight, low speed and high angle of attack go together, so 'slow = stall' seems true. But in a 60° banked turn the wing must support twice the weight, raising the stall speed by $\\sqrt{2} \\approx 1.41$.",
        tip: "Think 'stall angle', not 'stall speed'. Stall speed is just the speed at which 1-g flight requires $C_{L,\\max}$.",
      },
      source: {
        doc: "lec4",
        locator: "Slide 5",
        excerpt: "a wing can stall at any speed or attitude if the critical angle is exceeded",
      },
    },
    {
      type: "fillblank",
      title: "Why wings stall",
      topic: "lift",
      difficulty: 2,
      caption: "One word explains every stall. Can you fill it in? 🤔",
      tags: ["stall"],
      payload: {
        text: "At high angle of attack, the boundary layer ____ from the upper surface of the wing, and lift drops sharply.",
        answers: ["separates", "detaches", "separate"],
        explanation:
          "Flow separation is the mechanism of stall: the boundary layer can no longer overcome the adverse pressure gradient and leaves the surface, destroying much of the suction on top of the wing.",
        hint: "It's the opposite of 'stays attached'.",
      },
      source: {
        doc: "lec4",
        locator: "Slide 5",
        excerpt: "Beyond this critical angle, lift drops sharply and drag rises: the wing has stalled.",
      },
    },
    {
      type: "concept",
      title: "Aspect ratio & wingtip vortices",
      topic: "lift",
      difficulty: 2,
      caption: "Why sailplanes look like they're all wing. 🪽",
      tags: ["aspect-ratio", "vortices"],
      payload: {
        headline: "Long, slender wings fight wingtip vortices better",
        points: [
          "Pressure difference drives air around the tips → vortices",
          "Vortices create downwash, lowering the effective angle of attack",
          "$AR = b^2/S$ measures wing slenderness",
          "Higher $AR$ → lift slope closer to the 2D airfoil value",
        ],
        explanation:
          "High pressure under the wing and low pressure on top 'leak' around each tip, rolling up into trailing vortices. The downwash they induce tilts the local relative wind, so the wing sees a smaller effective angle of attack and a backward-tilted lift vector. Spreading the same area over a longer span (higher aspect ratio) weakens this effect.",
        realWorld:
          "High-performance gliders often exceed $AR = 20$; fighters sit near 3 to stay compact and strong at high g.",
        check: {
          question: "A wing has span 10 m and area 12.5 m². Its aspect ratio is…",
          options: ["0.8", "1.25", "8", "125"],
          correctIndex: 2,
          explanation: "$AR = b^2/S = 100/12.5 = 8$.",
        },
      },
      source: {
        doc: "lec4",
        locator: "Slide 6",
        excerpt:
          "The aspect ratio, AR = b²/S, where b is the wingspan, measures how long and slender the wing is.",
      },
    },
    {
      type: "flashcard",
      title: "Define angle of attack",
      topic: "lift",
      difficulty: 1,
      caption: "Quick recall rep 💪",
      tags: ["angle-of-attack"],
      payload: {
        front: "Define angle of attack $\\alpha$.",
        back: "The angle between the wing's chord line and the oncoming freestream (relative wind). It is *not* the pitch attitude — an aircraft can be nose-up while flying at a low $\\alpha$.",
      },
      source: {
        doc: "lec4",
        locator: "Slide 4",
        excerpt:
          "The angle of attack α is the angle between the wing chord line and the oncoming freestream.",
      },
    },
    {
      type: "numeric",
      title: "Lift on a wing at 60 m/s",
      topic: "lift",
      difficulty: 2,
      caption: "Classic lift problem. Write q first, every time. ✍️",
      tags: ["lift", "dynamic-pressure"],
      payload: {
        question:
          "A wing with area $S = 20\\ \\text{m}^2$ flies at $V = 60$ m/s at sea level ($\\rho = 1.225\\ \\text{kg/m}^3$) with $C_L = 0.5$. Find the lift in newtons.",
        answer: 22050,
        tolerance: 0.02,
        units: "N",
        steps: [
          "Dynamic pressure: $q = \\tfrac{1}{2}\\rho V^2 = 0.5(1.225)(60^2) = 2205$ Pa",
          "Lift equation: $L = q S C_L$",
          "$L = 2205 \\times 20 \\times 0.5 = 22{,}050$ N",
          "That's about 22 kN — enough to support an aircraft of roughly 2,250 kg in level flight.",
        ],
        commonMistakes: [
          {
            answer: 44100,
            explanation: "You forgot the ½ in dynamic pressure, which doubles the answer.",
          },
          {
            answer: 367.5,
            explanation:
              "You used $V$ instead of $V^2$: $0.5(1.225)(60)(20)(0.5) = 367.5$ N. Dynamic pressure scales with speed squared.",
          },
        ],
        hint: "Find $q$ first, then multiply by $S$ and $C_L$.",
      },
      source: {
        doc: "lec4",
        locator: "Slide 3",
        excerpt: "For a given C_L, lift scales with both dynamic pressure and wing area.",
      },
    },

    // ─────────────────────────── Drag & the drag polar ───────────────────────────
    {
      type: "concept",
      title: "Parasite drag: three flavors",
      topic: "drag",
      difficulty: 2,
      caption: "The drag you pay just for showing up. 💸",
      tags: ["parasite-drag"],
      payload: {
        headline: "Parasite drag is the drag you pay even at zero lift",
        points: [
          "Skin friction: boundary-layer shear on the wetted surface",
          "Pressure (form) drag: separated, low-pressure wake",
          "Interference drag: where components' flows interact",
          "All rolled into one number: $C_{D,0}$",
        ],
        explanation:
          "Parasite drag doesn't depend on lift; it comes from the aircraft simply pushing through the air. Its coefficient $C_{D,0}$ stays roughly constant with speed, so the parasite drag force grows with $q$ — that is, with $V^2$. Streamlining, smooth surfaces, retractable gear, and good fairings all reduce it.",
        check: {
          question: "Which design change mainly reduces parasite drag?",
          options: [
            "Retracting the landing gear",
            "Increasing aspect ratio",
            "Flying at a higher $C_L$",
            "Adding weight",
          ],
          correctIndex: 0,
          explanation:
            "Gear hanging in the flow adds pressure drag regardless of lift. Aspect ratio mainly affects induced drag.",
        },
      },
      source: {
        doc: "lec4",
        locator: "Slide 8",
        excerpt: "Parasite drag is the drag that exists even when the wing produces no lift.",
      },
    },
    {
      type: "concept",
      title: "Induced drag: the price of lift",
      topic: "drag",
      difficulty: 3,
      caption: "No free lunch in aerodynamics — lift comes with a drag tax. 🧾",
      tags: ["induced-drag"],
      payload: {
        headline: "Induced drag is the backward tilt of the lift vector",
        points: [
          "Downwash tilts the local relative wind",
          "Lift tilts back → a rearward drag component",
          "$C_{D,i} = C_L^2/(\\pi e AR)$",
          "Dominates at low speed: takeoff, climb, landing",
        ],
        explanation:
          "Because a finite wing creates downwash, the airflow it 'sees' is tilted downward. Lift is perpendicular to that local flow, so it tilts backward, and its rearward component is induced drag. It scales with $C_L^2$, so it's largest when the wing works hardest — slow flight at high angle of attack.",
        example: "Doubling $C_L$ (for example, by flying slower at the same weight) quadruples $C_{D,i}$.",
        realWorld:
          "The wake turbulence behind heavy, slow aircraft on approach comes from the same tip vortices — which is why air traffic control spaces landings behind heavy jets.",
      },
      source: {
        doc: "lec4",
        locator: "Slide 9",
        excerpt:
          "Because downwash tilts the local relative wind, the wing's lift vector is tilted backward",
      },
    },
    {
      type: "equation",
      title: "The drag polar",
      topic: "drag",
      difficulty: 3,
      caption: "Two numbers that describe an entire airplane's aerodynamics. 🤯",
      tags: ["drag-polar"],
      payload: {
        name: "Drag polar",
        latex: "C_D = C_{D,0} + K C_L^2, \\qquad K = \\frac{1}{\\pi e AR}",
        variables: [
          { symbol: "C_D", meaning: "Total drag coefficient" },
          { symbol: "C_{D,0}", meaning: "Zero-lift (parasite) drag coefficient" },
          { symbol: "K", meaning: "Induced drag factor" },
          { symbol: "C_L", meaning: "Lift coefficient" },
          { symbol: "e", meaning: "Oswald efficiency factor" },
          { symbol: "AR", meaning: "Aspect ratio, $b^2/S$" },
        ],
        explanation:
          "Total drag coefficient = a parasite part that doesn't depend on lift + an induced part that grows with $C_L^2$. Two numbers, $C_{D,0}$ and $K$, capture the aerodynamic efficiency of the whole aircraft.",
        whenToUse:
          "Essentially every performance problem: thrust required, maximum L/D, glide, range, and endurance.",
        pitfalls:
          "$K$ uses both the Oswald factor $e$ and the aspect ratio $AR$ — forgetting $\\pi$ or $e$ is the most common slip.",
      },
      source: {
        doc: "lec4",
        locator: "Slide 11",
        excerpt:
          "the drag polar: C_D = C_D,0 + K C_L², where K = 1/(π e AR) is the induced drag factor",
      },
    },
    {
      type: "numeric",
      title: "Induced drag factor K",
      topic: "drag",
      difficulty: 2,
      caption: "Plug and chug, but watch the π and the e. 🔍",
      tags: ["drag-polar", "induced-drag"],
      payload: {
        question:
          "A wing has aspect ratio $AR = 9$ and Oswald efficiency $e = 0.85$. Compute the induced drag factor $K$.",
        answer: 0.0416,
        tolerance: 0.02,
        steps: [
          "$K = \\dfrac{1}{\\pi e AR}$",
          "Denominator: $\\pi \\times 0.85 \\times 9 \\approx 24.03$",
          "$K = 1/24.03 \\approx 0.0416$",
        ],
        commonMistakes: [
          {
            answer: 0.1307,
            explanation: "You left out $\\pi$: $1/(0.85 \\times 9) \\approx 0.131$.",
          },
          {
            answer: 0.0354,
            explanation:
              "You left out $e$: $1/(\\pi \\times 9) \\approx 0.0354$ — that's the ideal elliptical-wing value, not this wing's.",
          },
        ],
        hint: "All three of $\\pi$, $e$, and $AR$ go in the denominator.",
      },
      source: {
        doc: "lec4",
        locator: "Slide 11",
        excerpt: "where K = 1/(π e AR) is the induced drag factor",
      },
    },
    {
      type: "mcq",
      title: "Cutting induced drag",
      topic: "drag",
      difficulty: 2,
      caption: "Which knob actually moves induced drag? 🎛️",
      tags: ["induced-drag", "aspect-ratio"],
      payload: {
        question:
          "At a fixed lift coefficient, which change most directly reduces the induced drag coefficient?",
        options: [
          "Polishing the wing surface",
          "Increasing the aspect ratio",
          "Increasing the wing thickness",
          "Moving the center of gravity forward",
        ],
        correctIndex: 1,
        explanation:
          "$C_{D,i} = C_L^2/(\\pi e AR)$ — at fixed $C_L$, raising $AR$ (or $e$) directly lowers it.",
        optionExplanations: [
          "A smoother surface reduces skin friction (parasite drag), not induced drag.",
          "Correct — $AR$ sits in the denominator of $C_{D,i}$.",
          "Thickness mostly affects parasite (pressure) drag and structural depth.",
          "CG position affects trim and stability, but it isn't the direct lever in $C_{D,i}$.",
        ],
      },
      source: {
        doc: "lec4",
        locator: "Slide 9",
        excerpt: "Increasing aspect ratio is the most direct way to reduce induced drag.",
      },
    },
    {
      type: "truefalse",
      title: "Elliptical lift distribution",
      topic: "drag",
      difficulty: 2,
      caption: "True or false? Swipe your answer 👉👈",
      tags: ["oswald", "induced-drag"],
      payload: {
        statement:
          "An elliptical spanwise lift distribution gives the minimum possible induced drag, corresponding to a span efficiency of $e = 1$.",
        answer: true,
        explanation:
          "An elliptical loading produces uniform downwash across the span, which minimizes induced drag for a given lift and span. Real aircraft typically have Oswald factors around 0.7–0.85.",
      },
      source: {
        doc: "lec4",
        locator: "Slide 10",
        excerpt:
          "An elliptical lift distribution produces uniform downwash along the span and the minimum possible induced drag, corresponding to e = 1.",
      },
    },
    {
      type: "truefalse",
      title: "Does induced drag grow with speed?",
      topic: "drag",
      difficulty: 3,
      author: "dev_patel",
      caption: "This one tripped up half my study group 🤯 #aero",
      tags: ["induced-drag"],
      payload: {
        statement: "In steady level flight, induced drag increases as the aircraft flies faster.",
        answer: false,
        explanation:
          "It's the opposite. Faster flight means higher $q$, so the wing needs a smaller $C_L$ to keep $L = W$. Since $D_i = qSKC_L^2 = \\dfrac{KW^2}{qS}$, induced drag *decreases* with speed. Parasite drag is the part that grows with speed.",
      },
      source: {
        doc: "lec4",
        locator: "Slide 9",
        excerpt:
          "In steady level flight, induced drag decreases as airspeed increases, because the wing needs a smaller C_L to support the same weight.",
      },
    },
    {
      type: "flashcard",
      title: "What is C_D,0?",
      topic: "drag",
      difficulty: 1,
      caption: "Flashcard Friday ⚡",
      tags: ["parasite-drag"],
      payload: {
        front: "What does $C_{D,0}$ represent?",
        back: "The zero-lift drag coefficient — the parasite drag of the whole aircraft (skin friction + pressure + interference drag), present even when the wing makes no lift.",
      },
      source: {
        doc: "lec4",
        locator: "Slide 8",
        excerpt:
          "The parasite drag of the whole aircraft is represented by the zero-lift drag coefficient, C_D,0.",
      },
    },
    {
      type: "fillblank",
      title: "Drag at zero lift",
      topic: "drag",
      difficulty: 1,
      caption: "Fill the blank. No peeking at your notes 👀",
      tags: ["parasite-drag"],
      payload: {
        text: "Drag that exists even when the wing produces zero lift is called ____ drag.",
        answers: ["parasite", "parasitic", "zero-lift", "zero lift"],
        explanation:
          "Parasite drag combines skin friction, pressure (form) drag, and interference drag. Its coefficient is $C_{D,0}$.",
        hint: "It 'feeds' on the aircraft no matter what the wing is doing.",
      },
      source: {
        doc: "lec4",
        locator: "Slide 8",
        excerpt: "Parasite drag is the drag that exists even when the wing produces no lift.",
      },
    },
    {
      type: "carousel",
      title: "The drag polar in 5 slides",
      topic: "drag",
      difficulty: 3,
      caption: "Swipe for the whole drag story in under a minute ➡️ #aero",
      tags: ["drag-polar"],
      payload: {
        slides: [
          {
            title: "Two kinds of drag",
            body: "Parasite drag doesn't care about lift. Induced drag grows with $C_L^2$. Add them up and you get the drag polar.",
          },
          {
            title: "The equation",
            body: "$$C_D = C_{D,0} + K C_L^2$$ with $K = \\dfrac{1}{\\pi e AR}$.",
          },
          {
            title: "It's a parabola",
            body: "Plot $C_D$ against $C_L$: the minimum, $C_{D,0}$, sits at zero lift, and drag climbs on either side.",
          },
          {
            title: "Every point is a flight condition",
            body: "Moving along the curve means changing angle of attack — slow flight lives at high $C_L$, fast cruise at low $C_L$.",
          },
          {
            title: "Best efficiency",
            body: "A line from the origin tangent to the polar touches it at the maximum $C_L/C_D$ — the $(L/D)_{\\max}$ point, where $KC_L^2 = C_{D,0}$.",
          },
        ],
      },
      source: {
        doc: "lec4",
        locator: "Slide 11",
        excerpt:
          "Each point on the curve corresponds to a different angle of attack and therefore a different flight condition.",
      },
    },
    {
      type: "diagram",
      title: "Drag polar & the max L/D tangent",
      topic: "drag",
      difficulty: 3,
      caption: "Where the tangent touches = best efficiency. Geometry is beautiful 📐",
      tags: ["drag-polar", "l-over-d"],
      payload: {
        kind: "plot",
        expressions: [
          { expr: "0.025 + 0.0497 * x^2", label: "Drag polar C_D(C_L)" },
          { expr: "0.0705 * x", label: "Tangent from origin" },
        ],
        xMin: -0.4,
        xMax: 1.4,
        yMin: 0,
        yMax: 0.13,
        points: [
          { x: 0, y: 0.025, label: "C_D,0 = 0.025" },
          { x: 0.709, y: 0.05, label: "(L/D)max ≈ 14.2" },
        ],
        explanation:
          "Drag polar for the Lecture 4 example aircraft ($C_{D,0} = 0.025$, $K = 0.0497$), with $C_L$ on the horizontal axis and $C_D$ on the vertical axis. Minimum drag occurs at zero lift. The straight line from the origin is tangent to the polar at $C_L^* \\approx 0.709$, where $C_D = 2C_{D,0} = 0.050$ — the point of maximum lift-to-drag ratio, $(L/D)_{\\max} \\approx 14.2$.",
      },
      source: {
        doc: "lec4",
        locator: "Slide 13",
        excerpt:
          "At this condition the total drag coefficient is 2C_D,0 = 0.050, exactly twice the zero-lift value",
      },
    },
    {
      type: "diagram",
      title: "Parasite vs. induced drag",
      topic: "drag",
      difficulty: 2,
      caption: "Side by side, so you never mix them up again. ⚖️",
      tags: ["parasite-drag", "induced-drag"],
      payload: {
        kind: "compare",
        left: {
          title: "Parasite drag",
          points: [
            "Exists even at zero lift",
            "Coefficient $C_{D,0}$ ≈ constant",
            "Force grows with $V^2$",
            "Reduce it: streamlining, smooth skin, fairings",
          ],
        },
        right: {
          title: "Induced drag",
          points: [
            "Exists because of lift",
            "Coefficient $KC_L^2$",
            "Force falls as $1/V^2$ in level flight",
            "Reduce it: higher aspect ratio, higher $e$, winglets",
          ],
        },
        explanation:
          "Total drag in level flight is the sum of a term that grows with speed (parasite) and one that shrinks with speed (induced). Their sum has a minimum where the two are equal — the speed for minimum drag and $(L/D)_{\\max}$.",
      },
    },
    {
      type: "reel",
      title: "Why gliders have such long wings",
      topic: "drag",
      difficulty: 2,
      author: "noah.lift",
      caption: "Went gliding last weekend and finally got it 🪂 #aero #gliding",
      tags: ["aspect-ratio", "induced-drag"],
      payload: {
        scenes: [
          { text: "Ever wonder why gliders have ridiculously long, skinny wings?", emoji: "🪂" },
          { text: "Every wing leaks air around its tips → wingtip vortices", emoji: "🌀" },
          { text: "Vortices cause downwash, which tilts lift backward = induced drag", emoji: "↘️" },
          {
            text: "Induced drag shrinks as aspect ratio grows",
            latex: "C_{D,i} = \\frac{C_L^2}{\\pi e AR}",
          },
          { text: "Sailplanes: AR above 20. Fighters: AR around 3", emoji: "✈️" },
          { text: "Less drag per newton of lift = longer glides. That's the whole trick.", emoji: "🏆" },
        ],
        summary:
          "High aspect ratio wings reduce induced drag, which is why gliders — built for maximum L/D — use very long, slender wings.",
      },
    },
    {
      type: "challenge",
      title: "Double the aspect ratio",
      topic: "drag",
      difficulty: 4,
      caption: "Think it through before you tap. Hints are there if you need them 💡",
      tags: ["induced-drag", "aspect-ratio"],
      payload: {
        prompt:
          "Two wings have the same area and the same Oswald factor. Wing B has twice the aspect ratio of wing A. Both fly at the same $C_L$. How does wing B's induced drag coefficient compare with wing A's?",
        hints: [
          "Write down the induced drag coefficient formula.",
          "Which quantities are the same for both wings, and which one changes?",
          "$AR$ appears in the denominator.",
        ],
        options: ["Twice as large", "The same", "Half as large", "One quarter as large"],
        correctIndex: 2,
        modelAnswer:
          "Half as large. With $C_L$ and $e$ fixed, $C_{D,i} = C_L^2/(\\pi e AR) \\propto 1/AR$, so doubling $AR$ halves $C_{D,i}$.",
        explanation:
          "Induced drag is inversely proportional to aspect ratio at a fixed lift coefficient. Since both wings have the same area, they make the same lift at the same $q$ — wing B just does it with half the induced drag.",
        followUp: {
          question: "What is the main drawback of very high aspect ratio wings?",
          options: [
            "They always have a lower $C_{L,\\max}$",
            "Larger root bending moments, so more structural weight",
            "A higher zero-lift drag coefficient, always",
            "They cannot use flaps",
          ],
          correctIndex: 1,
          explanation:
            "A long span puts the lift farther from the wing root, increasing bending moments. The structure must be heavier or stiffer, which limits practical aspect ratios.",
        },
      },
      source: {
        doc: "lec4",
        locator: "Slide 9",
        excerpt: "For a finite wing the induced drag coefficient is C_D,i = C_L² / (π e AR).",
      },
    },

    // ─────────────────────────── Aircraft performance ───────────────────────────
    {
      type: "carousel",
      title: "Stall speed and what changes it",
      topic: "performance",
      difficulty: 3,
      caption: "Five ways to move your stall speed — swipe through ➡️",
      tags: ["stall-speed"],
      payload: {
        slides: [
          {
            title: "Start from L = W",
            body: "In steady level flight $W = \\tfrac{1}{2}\\rho V^2 S C_L$. The slowest you can fly is when $C_L$ reaches its maximum, $C_{L,\\max}$.",
          },
          {
            title: "The stall speed formula",
            body: "$$V_{\\text{stall}} = \\sqrt{\\frac{2W}{\\rho\\, S\\, C_{L,\\max}}}$$",
          },
          {
            title: "Heavier → faster stall",
            body: "$V_{\\text{stall}} \\propto \\sqrt{W}$. Add 21% more weight and the stall speed rises by about 10%.",
          },
          {
            title: "Higher altitude → higher true stall speed",
            body: "Lower $\\rho$ raises the *true* stall speed. The *equivalent* stall speed stays about the same, because the wing responds to dynamic pressure.",
          },
          {
            title: "Flaps lower it",
            body: "Flaps and slats increase $C_{L,\\max}$. Going from 1.5 to 2.4 multiplies the stall speed by $\\sqrt{1.5/2.4} \\approx 0.79$ — a 21% reduction.",
          },
          {
            title: "Turning raises it",
            body: "In a turn with load factor $n$, the wing must produce $nW$ of lift, so the stall speed scales by $\\sqrt{n}$.",
          },
        ],
      },
      source: {
        doc: "lec4",
        locator: "Slide 5",
        excerpt:
          "The lowest steady flight speed, the stall speed, occurs when the wing operates at C_L,max.",
      },
    },
    {
      type: "equation",
      title: "Maximum lift-to-drag ratio",
      topic: "performance",
      difficulty: 3,
      caption: "The efficiency number every aircraft designer obsesses over. 🎯",
      tags: ["l-over-d"],
      payload: {
        name: "Maximum L/D and its lift coefficient",
        latex:
          "\\left(\\frac{L}{D}\\right)_{\\max} = \\frac{1}{2\\sqrt{C_{D,0}K}}, \\qquad C_L^* = \\sqrt{\\frac{C_{D,0}}{K}}",
        variables: [
          { symbol: "\\left(L/D\\right)_{\\max}", meaning: "Maximum lift-to-drag ratio" },
          { symbol: "C_{D,0}", meaning: "Zero-lift drag coefficient" },
          { symbol: "K", meaning: "Induced drag factor, $1/(\\pi e AR)$" },
          { symbol: "C_L^*", meaning: "Lift coefficient at which L/D is maximum" },
        ],
        explanation:
          "Maximize $C_L/(C_{D,0} + KC_L^2)$ and you find the optimum where induced drag equals parasite drag, $KC_L^2 = C_{D,0}$. Substituting $C_L^*$ back in gives $(L/D)_{\\max}$.",
        whenToUse:
          "Best glide, minimum thrust required in level flight, and maximum range for propeller-driven aircraft.",
        pitfalls:
          "Don't forget the factor of 2 in the denominator. Note that $(L/D)_{\\max}$ doesn't depend on weight or altitude — only the speed at which you achieve it does.",
      },
      source: {
        doc: "lec4",
        locator: "Slide 12",
        excerpt: "the maximum lift-to-drag ratio is (L/D)max = 1/(2√(C_D,0 K))",
      },
    },
    {
      type: "numeric",
      title: "Max L/D from a drag polar",
      topic: "performance",
      difficulty: 3,
      caption: "Two numbers in, one efficiency out. Let's go 🚀",
      tags: ["l-over-d", "drag-polar"],
      payload: {
        question:
          "An aircraft has the drag polar $C_D = 0.02 + 0.05\\,C_L^2$. What is its maximum lift-to-drag ratio?",
        answer: 15.81,
        tolerance: 0.02,
        steps: [
          "Identify $C_{D,0} = 0.02$ and $K = 0.05$",
          "$(L/D)_{\\max} = \\dfrac{1}{2\\sqrt{C_{D,0}K}}$",
          "$C_{D,0}K = 0.02 \\times 0.05 = 0.001$, so $\\sqrt{0.001} \\approx 0.03162$",
          "$(L/D)_{\\max} = 1/(2 \\times 0.03162) \\approx 15.8$",
          "Check: $C_L^* = \\sqrt{0.02/0.05} \\approx 0.632$, $C_D = 2(0.02) = 0.04$, and $0.632/0.04 \\approx 15.8$ ✓",
        ],
        commonMistakes: [
          { answer: 31.62, explanation: "You forgot the factor of 2 in the denominator." },
          {
            answer: 500,
            explanation: "You forgot the square root: $1/(2 \\times 0.001) = 500$.",
          },
        ],
        hint: "Best L/D happens where induced drag equals parasite drag.",
      },
      source: {
        doc: "lec4",
        locator: "Slide 12",
        excerpt:
          "L/D is maximized when the induced drag equals the parasite drag, that is, when K C_L² = C_D,0.",
      },
    },
    {
      type: "mcq",
      title: "What's true at max L/D?",
      topic: "performance",
      difficulty: 2,
      caption: "One condition to rule them all. 💍",
      tags: ["l-over-d"],
      payload: {
        question:
          "For an aircraft with a parabolic drag polar, which statement is true at the maximum lift-to-drag ratio?",
        options: [
          "The lift coefficient equals $C_{L,\\max}$",
          "Parasite drag is zero",
          "The total drag coefficient equals $C_{D,0}$",
          "Induced drag equals parasite drag",
        ],
        correctIndex: 3,
        explanation:
          "Setting $\\dfrac{d}{dC_L}\\left(\\dfrac{C_L}{C_{D,0} + KC_L^2}\\right) = 0$ gives $KC_L^2 = C_{D,0}$: induced and parasite drag are equal, so $C_D = 2C_{D,0}$.",
        optionExplanations: [
          "$C_{L,\\max}$ is the stall condition — far from best efficiency.",
          "Parasite drag never vanishes; it's present at every lift coefficient.",
          "$C_D = C_{D,0}$ only at zero lift, where $L/D = 0$.",
          "Correct — the classic $KC_L^2 = C_{D,0}$ condition.",
        ],
      },
      source: {
        doc: "lec4",
        locator: "Slide 12",
        excerpt: "L/D is maximized when the induced drag equals the parasite drag",
      },
    },
    {
      type: "flashcard",
      title: "Lift coefficient for best L/D",
      topic: "performance",
      difficulty: 3,
      caption: "Recall it, don't just recognize it 🧠",
      tags: ["l-over-d"],
      payload: {
        front: "At what lift coefficient does an aircraft with a parabolic drag polar achieve $(L/D)_{\\max}$?",
        back: "$C_L^* = \\sqrt{C_{D,0}/K}$ — the point where induced drag equals parasite drag, so $C_D = 2C_{D,0}$.",
      },
      source: {
        doc: "lec4",
        locator: "Slide 12",
        excerpt: "The corresponding lift coefficient is C_L* = √(C_D,0/K)",
      },
    },
    {
      type: "challenge",
      title: "Water ballast and best glide",
      topic: "performance",
      difficulty: 5,
      caption: "Why do racing sailplanes deliberately get heavier? 🤔💧",
      tags: ["l-over-d", "gliding"],
      payload: {
        prompt:
          "A glider takes on water ballast, increasing its weight by 44%. Its drag polar is unchanged. What happens to (a) its maximum L/D and (b) the airspeed at which it achieves it?",
        hints: [
          "Does $(L/D)_{\\max} = 1/(2\\sqrt{C_{D,0}K})$ contain weight?",
          "At best L/D the glider flies at a fixed $C_L^*$. Write $W = \\tfrac{1}{2}\\rho V^2 S C_L^*$.",
          "Solve for $V$: how does it scale with $W$?",
        ],
        options: [
          "$(L/D)_{\\max}$ unchanged; best-glide speed increases by 20%",
          "$(L/D)_{\\max}$ drops by 44%; speed unchanged",
          "$(L/D)_{\\max}$ increases; speed decreases",
          "Both unchanged",
        ],
        correctIndex: 0,
        modelAnswer:
          "(a) Unchanged — $(L/D)_{\\max}$ depends only on $C_{D,0}$ and $K$. (b) At fixed $C_L^*$, $V = \\sqrt{2W/(\\rho S C_L^*)} \\propto \\sqrt{W}$, so the speed rises by a factor of $\\sqrt{1.44} = 1.2$, i.e. 20%.",
        explanation:
          "Weight doesn't change the shape of the drag polar, so the best achievable L/D is the same. But the glider must fly faster to make the extra lift at the same optimum $C_L$. That's exactly why racing sailplanes carry water ballast on strong-lift days: same glide angle, higher cross-country speed.",
        followUp: {
          question:
            "Two identical gliders start at 1000 m, both flying at best L/D in still air; one carries ballast. Which glides farther?",
          options: [
            "The ballasted glider",
            "The light glider",
            "They glide the same distance; the ballasted one gets there sooner",
            "Neither — ballast makes glide distance depend on altitude only",
          ],
          correctIndex: 2,
          explanation:
            "Glide distance $= h \\times (L/D)$, and $(L/D)_{\\max}$ is the same for both, so the distance is identical. The heavier glider flies faster, so it covers that distance in less time.",
        },
      },
    },

    // ─────────────────────────── Standard atmosphere ───────────────────────────
    {
      type: "concept",
      title: "The International Standard Atmosphere",
      topic: "atmosphere",
      difficulty: 1,
      caption: "The atmosphere, standardized. Pin these numbers 📌",
      tags: ["isa"],
      payload: {
        headline: "The standard atmosphere is the reference everyone flies by",
        points: [
          "Sea level: $T_0 = 288.15$ K, $p_0 = 101{,}325$ Pa",
          "Sea-level density $\\rho_0 = 1.225$ kg/m³",
          "Troposphere: $T$ drops 6.5 K per km up to 11 km",
          "11–20 km: isothermal at 216.65 K",
        ],
        explanation:
          "Real weather varies, so engineers use the International Standard Atmosphere (ISA) as a common reference for performance data and instrument calibration. In the troposphere, temperature falls linearly with a lapse rate of 6.5 K/km; from 11 to 20 km (the lower stratosphere) it stays constant at 216.65 K. Pressure and density fall roughly exponentially with altitude.",
        realWorld:
          "Pressure altitude and density altitude in flight manuals are defined relative to the ISA, which is why a hot, high-elevation airport means longer takeoff rolls.",
        check: {
          question: "Using the ISA lapse rate, the temperature at 5 km altitude is about…",
          options: ["288.15 K", "255.65 K", "216.65 K", "320 K"],
          correctIndex: 1,
          explanation: "$T = 288.15 - 6.5(5) = 255.65$ K.",
        },
      },
    },
    {
      type: "mcq",
      title: "Standard sea-level temperature",
      topic: "atmosphere",
      difficulty: 1,
      caption: "Easy points if you know it cold (well… 15 °C). 🌡️",
      tags: ["isa"],
      payload: {
        question: "What is the standard sea-level temperature in the International Standard Atmosphere?",
        options: ["273.15 K (0 °C)", "288.15 K (15 °C)", "293.15 K (20 °C)", "300 K (26.85 °C)"],
        correctIndex: 1,
        explanation:
          "ISA sea-level conditions: $T_0 = 288.15$ K (15 °C), $p_0 = 101{,}325$ Pa, $\\rho_0 = 1.225$ kg/m³.",
        optionExplanations: [
          "That's the freezing point of water, not the ISA reference.",
          "Correct.",
          "That's a common 'room temperature', not the ISA standard.",
          "Too warm — not the ISA reference.",
        ],
      },
    },
    {
      type: "truefalse",
      title: "Tropospheric lapse rate",
      topic: "atmosphere",
      difficulty: 1,
      caption: "Quick T/F to warm up ☀️",
      tags: ["isa"],
      payload: {
        statement:
          "In the standard atmosphere, temperature in the troposphere decreases by about 6.5 K for every kilometer of altitude.",
        answer: true,
        explanation:
          "The ISA troposphere (0–11 km) has a linear lapse rate of 6.5 K/km, taking the temperature from 288.15 K at sea level to $288.15 - 6.5(11) = 216.65$ K at 11 km.",
      },
    },

    // ─────────────────────── Mach number & compressibility ───────────────────────
    {
      type: "equation",
      title: "Speed of sound & Mach number",
      topic: "compressibility",
      difficulty: 2,
      caption: "Temperature sets the speed of sound. Nothing else. 🔊",
      tags: ["mach"],
      payload: {
        name: "Speed of sound and Mach number",
        latex: "a = \\sqrt{\\gamma R T}, \\qquad M = \\frac{V}{a}",
        variables: [
          { symbol: "a", meaning: "Speed of sound", units: "m/s" },
          { symbol: "\\gamma", meaning: "Ratio of specific heats (1.4 for air)" },
          { symbol: "R", meaning: "Specific gas constant for air, 287", units: "J/(kg·K)" },
          { symbol: "T", meaning: "Absolute temperature", units: "K" },
          { symbol: "M", meaning: "Mach number (dimensionless)" },
          { symbol: "V", meaning: "Flight speed", units: "m/s" },
        ],
        explanation:
          "In an ideal gas the speed of sound depends only on temperature — about 340 m/s at ISA sea level. Mach number compares flight speed with the local speed of sound and tells you how strongly compressibility affects the flow.",
        whenToUse: "Whenever speeds exceed roughly $M = 0.3$, or to classify the flight regime.",
        pitfalls:
          "Use absolute temperature in kelvin. Since $T$ falls with altitude, so does $a$ — the same true airspeed means a higher Mach number up high.",
      },
    },
    {
      type: "numeric",
      title: "Mach number at 11 km",
      topic: "compressibility",
      difficulty: 3,
      caption: "Cruise-altitude Mach, step by step 🛫",
      tags: ["mach", "isa"],
      payload: {
        question:
          "An airliner cruises at $V = 250$ m/s at 11 km altitude, where the standard temperature is $T = 216.65$ K. Using $\\gamma = 1.4$ and $R = 287\\ \\text{J/(kg·K)}$, find its Mach number.",
        answer: 0.847,
        tolerance: 0.02,
        steps: [
          "Speed of sound: $a = \\sqrt{\\gamma R T}$",
          "$a = \\sqrt{1.4 \\times 287 \\times 216.65} = \\sqrt{87{,}050} \\approx 295.0$ m/s",
          "$M = V/a = 250/295.0 \\approx 0.847$",
          "That's high subsonic — typical airliner cruise.",
        ],
        commonMistakes: [
          {
            answer: 0.735,
            explanation:
              "You used the sea-level speed of sound (~340 m/s). At 11 km the air is much colder, so $a$ is only about 295 m/s.",
          },
          {
            answer: 1.003,
            explanation:
              "You forgot $\\gamma$: $\\sqrt{287 \\times 216.65} \\approx 249$ m/s, giving $M \\approx 1.0$.",
          },
        ],
        hint: "Compute the local speed of sound first — it's not 340 m/s up there.",
      },
    },
    {
      type: "mcq",
      title: "Critical Mach number",
      topic: "compressibility",
      difficulty: 4,
      caption: "Why airliners don't just fly a little faster. 🧊",
      tags: ["mach", "transonic"],
      payload: {
        question: "The critical Mach number of an airfoil is the freestream Mach number at which…",
        options: [
          "The airfoil stalls",
          "Sonic flow ($M = 1$) first appears somewhere on the airfoil",
          "The entire flow field becomes supersonic",
          "Drag becomes exactly zero",
        ],
        correctIndex: 1,
        explanation:
          "Flow accelerates over the upper surface, so the local Mach number exceeds the freestream value. $M_{cr}$ is the freestream Mach number at which the local peak first reaches $M = 1$. Slightly above it, shocks form and drag rises sharply (drag divergence).",
        optionExplanations: [
          "Stall is an angle-of-attack phenomenon, not defined by Mach number.",
          "Correct.",
          "That happens well above $M_{cr}$ — fully supersonic flow needs roughly $M > 1.2$.",
          "Drag never vanishes; near $M_{cr}$ it actually starts to rise.",
        ],
      },
    },
    {
      type: "flashcard",
      title: "Mach regimes cheat sheet",
      topic: "compressibility",
      difficulty: 2,
      author: "aisha.b",
      caption: "Made this for my own deck, sharing in case it helps! 💡",
      tags: ["mach"],
      payload: {
        front: "Name the flight regimes by Mach number.",
        back: "Subsonic: $M < 0.8$ · Transonic: $0.8$–$1.2$ · Supersonic: $1.2$–$5$ · Hypersonic: $M > 5$. (The incompressible approximation is fine below about $M = 0.3$.)",
      },
    },
    {
      type: "reel",
      title: "Mach number in 30 seconds",
      topic: "compressibility",
      difficulty: 1,
      caption: "Mach number, speed-run edition ⏱️ #aero",
      tags: ["mach"],
      payload: {
        scenes: [
          { text: "Mach number in 30 seconds", emoji: "🚀" },
          { text: "It's your speed divided by the local speed of sound", latex: "M = \\frac{V}{a}" },
          { text: "The speed of sound depends only on temperature", latex: "a = \\sqrt{\\gamma R T}" },
          { text: "Sea level: about 340 m/s. At 11 km: about 295 m/s", emoji: "🌡️" },
          { text: "So the same speed is a HIGHER Mach number up high", emoji: "⬆️" },
          { text: "Subsonic < 0.8 < transonic < 1.2 < supersonic < 5 < hypersonic", emoji: "✈️" },
        ],
        summary:
          "Mach number is flight speed divided by the local speed of sound, which depends only on temperature — so in cold air at altitude, the same true airspeed is a higher Mach number.",
      },
    },
  ],
};

export default course;
