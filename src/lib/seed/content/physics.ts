import type { SeedCourse } from "../types";

const course: SeedCourse = {
  key: "physics",
  name: "Engineering Physics II",
  code: "PHYS 2306",
  subject: "physics",
  color: "#7c3aed",
  emoji: "🧲",
  description:
    "Electricity and magnetism for engineers: electric fields, magnetic forces, flux, electromagnetic induction, and inductance.",
  topics: [
    {
      key: "electric-fields",
      name: "Electric Fields & Gauss's Law",
      description: "How charges create electric fields and how Gauss's law relates flux through a closed surface to enclosed charge.",
    },
    {
      key: "magnetic-fields",
      name: "Magnetic Fields & Forces",
      description: "Magnetic forces on moving charges and currents, and the right-hand rules that give their directions.",
    },
    {
      key: "magnetic-flux",
      name: "Magnetic Flux",
      description: "Quantifying how much magnetic field passes through a surface, the starting point for every induction problem.",
    },
    {
      key: "faradays-law",
      name: "Faraday's Law",
      description: "A changing magnetic flux induces an emf, the principle behind generators, transformers, and motional emf.",
    },
    {
      key: "lenzs-law",
      name: "Lenz's Law",
      description: "Induced currents always oppose the change in flux that produced them, a direct consequence of energy conservation.",
    },
    {
      key: "inductance",
      name: "Inductance & RL Circuits",
      description: "Self-inductance, back emf, energy stored in magnetic fields, and the exponential behavior of RL circuits.",
    },
  ],
  documents: [
    {
      key: "lec7",
      title: "Lecture 7 — Electromagnetic Induction",
      filename: "Lecture 7 - Electromagnetic Induction.pptx",
      kind: "lecture",
      sections: [
        {
          locator: "Slide 1",
          heading: "Electromagnetic Induction — Overview",
          text: "In 1831 Michael Faraday discovered that a changing magnetic field can produce an electric current in a nearby circuit. This phenomenon, called electromagnetic induction, is the operating principle behind electric generators, transformers, induction cooktops, and wireless chargers. In this lecture we define magnetic flux, state Faraday's law and Lenz's law, analyze motional emf, and introduce self-inductance and RL circuits. The key idea: an emf is induced whenever the magnetic flux through a circuit changes, regardless of how that change is produced.",
        },
        {
          locator: "Slide 2",
          heading: "Magnetic Flux",
          text: "Magnetic flux measures how much magnetic field passes through a surface. For a uniform field B crossing a flat area A, the flux is Φ_B = BA cos θ, where θ is the angle between B and the area vector (the normal to the surface). The SI unit of flux is the weber (Wb), where 1 Wb = 1 T·m². Flux is maximum when the field is perpendicular to the surface (θ = 0) and zero when the field lies parallel to the surface (θ = 90°). For a non-uniform field, flux is the surface integral Φ_B = ∫ B · dA.",
        },
        {
          locator: "Slide 3",
          heading: "Faraday's Law of Induction",
          text: "The induced emf in a closed loop equals the negative rate of change of magnetic flux through the loop: ε = −dΦ_B/dt. For a coil of N identical turns, each turn contributes the same emf, so ε = −N dΦ_B/dt. The flux can change in three ways: the field magnitude B changes, the area A changes, or the angle θ between the field and the area vector changes. The induced emf drives a current I = ε/R in a circuit with resistance R.",
        },
        {
          locator: "Slide 4",
          heading: "Lenz's Law",
          text: "The direction of the induced current is such that its own magnetic field opposes the change in flux that produced it. This is the meaning of the minus sign in Faraday's law. If the flux through a loop is increasing, the induced current creates a field opposite to the external field; if the flux is decreasing, the induced field points in the same direction as the external field. Lenz's law is a consequence of energy conservation: if the induced current reinforced the change, it would create energy from nothing.",
        },
        {
          locator: "Slide 5",
          heading: "Applying Lenz's Law: A Falling Magnet",
          text: "Drop a bar magnet north-pole-first toward a horizontal conducting ring. As the magnet approaches, the downward flux through the ring increases, so the induced current produces an upward field, making the top of the ring act like a north pole that repels the falling magnet. After the magnet passes through, the downward flux decreases, and the induced current reverses so the ring attracts the magnet from below. In both cases the magnet experiences a retarding force, which is why a magnet falls slowly through a copper pipe.",
        },
        {
          locator: "Slide 6",
          heading: "Motional EMF",
          text: "When a conducting rod of length L moves with velocity v perpendicular to a uniform magnetic field B, the magnetic force on its free charges separates them and creates an emf ε = BLv. If the rod slides on conducting rails forming a closed circuit with resistance R, the current is I = BLv/R. The field then exerts a force F = ILB = B²L²v/R on the rod that opposes its motion, so an external agent must do work to keep the rod moving. That mechanical power, Fv = B²L²v²/R, equals the electrical power I²R dissipated in the resistor.",
        },
        {
          locator: "Slide 7",
          heading: "AC Generators",
          text: "A coil of N turns and area A rotating with angular speed ω in a uniform field B has flux Φ_B = BA cos(ωt) through each turn. Faraday's law gives an induced emf ε = NBAω sin(ωt), a sinusoidal voltage with peak value ε_max = NBAω. The emf is largest when the plane of the coil is parallel to the field, because the flux is then changing most rapidly, even though the flux itself is zero at that instant. Power plants use this principle, with turbines driven by steam, water, or wind spinning the coils.",
        },
        {
          locator: "Slide 8",
          heading: "Eddy Currents",
          text: "When a solid conductor moves through a magnetic field, or sits in a changing field, circulating currents called eddy currents are induced within the bulk of the material. By Lenz's law these currents oppose the motion or the change, producing magnetic braking and resistive heating. Eddy current brakes are used in trains and roller coasters because they provide smooth, contact-free braking. In transformers, eddy currents waste energy, so cores are built from thin laminated sheets separated by insulation to break up the current loops.",
        },
        {
          locator: "Slide 9",
          heading: "Induced Electric Fields",
          text: "A changing magnetic flux induces an electric field even in empty space, with no conductor present. Faraday's law can be written in integral form as ∮ E · dl = −dΦ_B/dt. Unlike electrostatic fields produced by charges, induced electric fields form closed loops and are non-conservative: the work done per unit charge around a closed path is not zero. This is why we cannot define an electric potential for induced fields, and it is the deep reason that a changing current in one circuit can drive charge in another.",
        },
        {
          locator: "Slide 10",
          heading: "Self-Inductance",
          text: "A current in a coil produces magnetic flux through the coil itself. If the current changes, that flux changes and induces a back emf in the same coil: ε = −L dI/dt. The constant L is the self-inductance, measured in henries (1 H = 1 V·s/A). For a long solenoid with N turns, length ℓ, and cross-sectional area A, L = μ₀N²A/ℓ. Inductors resist changes in current in the same way that mass resists changes in velocity.",
        },
        {
          locator: "Slide 11",
          heading: "RL Circuits: Current Growth and Decay",
          text: "When a battery of emf ε is connected to a resistor R and inductor L in series, the current cannot jump instantly. It grows as I(t) = (ε/R)(1 − e^(−t/τ)), where the time constant is τ = L/R. After one time constant the current reaches about 63% of its final value ε/R. When the battery is removed and the circuit is shorted, the current decays as I(t) = I₀e^(−t/τ). At t = 0 an inductor behaves like an open circuit; after many time constants it behaves like a plain wire.",
        },
        {
          locator: "Slide 12",
          heading: "Energy Stored in an Inductor",
          text: "Building up current in an inductor requires work against the back emf, and that energy is stored in the magnetic field. The stored energy is U = ½LI². For a solenoid the energy density of the magnetic field is u_B = B²/(2μ₀), which applies to any magnetic field in vacuum. This stored energy explains why opening a switch in an inductive circuit can produce a large spark: the field energy must go somewhere when the current is forced to stop quickly.",
        },
        {
          locator: "Slide 13",
          heading: "Worked Example: Coil in a Changing Field",
          text: "A circular coil of 200 turns and radius 5.0 cm has resistance 4.0 Ω. A uniform magnetic field perpendicular to the coil increases steadily from 0.10 T to 0.50 T in 0.20 s. The coil area is A = π(0.050 m)² = 7.85 × 10⁻³ m². The flux change per turn is ΔΦ = (0.40 T)(7.85 × 10⁻³ m²) = 3.14 × 10⁻³ Wb. The emf magnitude is ε = NΔΦ/Δt = 200(3.14 × 10⁻³ Wb)/(0.20 s) = 3.14 V, and the induced current is I = 3.14 V / 4.0 Ω = 0.785 A.",
        },
        {
          locator: "Slide 14",
          heading: "Summary & Exam Checklist",
          text: "Magnetic flux Φ_B = BA cos θ is measured in webers. Faraday's law: ε = −N dΦ_B/dt, and the flux can change through B, A, or θ. Lenz's law: induced currents oppose the change in flux, which follows from energy conservation. Motional emf: ε = BLv. Generators produce ε = NBAω sin(ωt). Self-inductance: ε = −L dI/dt, with L = μ₀N²A/ℓ for a solenoid. RL circuits have time constant τ = L/R, and inductors store energy U = ½LI². Always check signs with Lenz's law and remember to multiply by N for coils.",
        },
      ],
    },
  ],
  posts: [
    // ───────────────────────────── Concepts ─────────────────────────────
    {
      type: "concept",
      title: "What is magnetic flux?",
      topic: "magnetic-flux",
      difficulty: 1,
      caption: "Flux is the foundation for everything in induction. Nail this first 🧲 #MagneticFlux",
      tags: ["flux", "fundamentals"],
      payload: {
        headline: "Flux = how much magnetic field pierces a surface",
        points: [
          "$\\Phi_B = BA\\cos\\theta$ for a uniform field and a flat area",
          "$\\theta$ is measured from the surface's normal, not the surface",
          "Unit: weber, $1\\,\\text{Wb} = 1\\,\\text{T}\\cdot\\text{m}^2$",
        ],
        explanation:
          "Picture field lines as arrows. Magnetic flux counts how many of them pass *through* a surface. Tilt the loop and fewer lines get through: flux is largest when $\\vec B$ is perpendicular to the loop ($\\theta = 0$) and zero when $\\vec B$ skims along the loop's plane ($\\theta = 90^\\circ$). For non-uniform fields, add up the contributions: $\\Phi_B = \\int \\vec B \\cdot d\\vec A$.",
        check: {
          question: "A loop's plane is parallel to a uniform magnetic field. What is the flux through it?",
          options: ["Maximum, $BA$", "Zero", "$BA/2$", "It depends on the loop's shape"],
          correctIndex: 1,
          explanation:
            "Parallel to the plane means $\\theta = 90^\\circ$ from the normal, so $\\cos\\theta = 0$ and no field lines pass through.",
        },
      },
      source: {
        doc: "lec7",
        locator: "Slide 2",
        excerpt: "Magnetic flux measures how much magnetic field passes through a surface.",
      },
    },
    {
      type: "concept",
      title: "Faraday's law in one sentence",
      topic: "faradays-law",
      difficulty: 1,
      caption: "The one-sentence version of Faraday's law you should be able to say in your sleep. #FaradaysLaw",
      tags: ["induction", "fundamentals"],
      payload: {
        headline: "Change the flux, get an emf. That's it.",
        points: [
          "Any change in $\\Phi_B$ through a loop induces an emf",
          "It doesn't matter *how* the flux changes",
          "No change in flux → no emf, even in a strong field",
        ],
        explanation:
          "Faraday's 1831 discovery: a changing magnetic flux through a circuit induces an emf $\\varepsilon = -\\dfrac{d\\Phi_B}{dt}$. A strong but steady field does nothing; what matters is the *rate of change*. Moving a magnet, changing the current in a nearby coil, and rotating or stretching the loop all work because they all change $\\Phi_B$.",
        realWorld:
          "Generators, transformers, induction cooktops, and wireless phone chargers all run on this one idea.",
      },
      source: {
        doc: "lec7",
        locator: "Slide 1",
        excerpt:
          "an emf is induced whenever the magnetic flux through a circuit changes, regardless of how that change is produced",
      },
    },
    {
      type: "concept",
      title: "Lenz's law is energy conservation in disguise",
      topic: "lenzs-law",
      difficulty: 2,
      caption: "If Lenz's law were reversed, you'd have free energy. It isn't. ⚡ #LenzsLaw",
      tags: ["lenz", "energy"],
      payload: {
        headline: "Induced currents always fight the change that made them",
        points: [
          "Flux increasing → induced field opposes the external field",
          "Flux decreasing → induced field points along the external field",
          "It's the minus sign in $\\varepsilon = -N\\,d\\Phi_B/dt$",
        ],
        explanation:
          "Suppose induced currents *helped* the change: a magnet pushed toward a loop would get pulled in faster, inducing more current, pulling harder… a perpetual-motion machine. Nature doesn't allow that, so the induced current always opposes the change in flux. That's why you feel resistance when you push a magnet into a coil — your work becomes electrical energy.",
        check: {
          question: "The flux through a loop is decreasing. The induced magnetic field inside the loop…",
          options: [
            "Opposes the external field",
            "Points the same way as the external field",
            "Is zero",
            "Is perpendicular to the external field",
          ],
          correctIndex: 1,
          explanation:
            "To oppose a *decrease*, the induced field tries to replace the lost flux, so it points along the external field.",
        },
      },
      source: { doc: "lec7", locator: "Slide 4", excerpt: "Lenz's law is a consequence of energy conservation" },
    },
    {
      type: "concept",
      title: "Motional emf: moving wires make voltage",
      topic: "faradays-law",
      difficulty: 2,
      caption: "Motional emf connects mechanics and circuits in one line. #MotionalEMF",
      tags: ["motional emf"],
      payload: {
        headline: "Slide a rod through a magnetic field and it becomes a battery",
        points: [
          "$\\varepsilon = BLv$ when the rod, $\\vec v$, and $\\vec B$ are mutually perpendicular",
          "Close the circuit and a current $I = BLv/R$ flows",
          "The field then pushes back on the rod with $F = B^2L^2v/R$",
        ],
        explanation:
          "Free charges in a moving rod feel a magnetic force $q\\vec v \\times \\vec B$ along the rod, piling up at one end until an emf $BLv$ builds up. Close the circuit and current flows, but now the current-carrying rod feels a force *opposing* its motion. Keeping it moving takes power $Fv = B^2L^2v^2/R$, exactly the $I^2R$ heating in the resistor — energy is conserved.",
        example:
          "A 0.50 m rod moving at 4.0 m/s through a 0.30 T field: $\\varepsilon = (0.30)(0.50)(4.0) = 0.60$ V.",
      },
      source: {
        doc: "lec7",
        locator: "Slide 6",
        excerpt: "the magnetic force on its free charges separates them and creates an emf ε = BLv",
      },
    },
    {
      type: "concept",
      title: "Gauss's law: count what's inside",
      topic: "electric-fields",
      difficulty: 2,
      caption: "Gauss's law is the electric cousin of flux in induction — same idea, closed surface. #GaussLaw",
      tags: ["gauss", "electric flux"],
      payload: {
        headline: "Net electric flux out of a closed surface depends only on enclosed charge",
        points: [
          "$\\oint \\vec E \\cdot d\\vec A = Q_{\\text{enc}}/\\varepsilon_0$",
          "Charges outside the surface contribute zero net flux",
          "Pick a symmetric Gaussian surface so $E$ is constant on it",
        ],
        explanation:
          "Gauss's law relates the total electric flux through any closed surface to the charge inside it. It's always true, but it's only *useful* for calculating $E$ when symmetry (spherical, cylindrical, or planar) lets you pull $E$ out of the integral. For a point charge, a sphere of radius $r$ gives $E(4\\pi r^2) = q/\\varepsilon_0$, which recovers Coulomb's law.",
        check: {
          question:
            "A closed surface contains no charge, but a charge sits just outside it. The net electric flux through the surface is…",
          options: ["Positive", "Negative", "Zero", "Depends on the surface's shape"],
          correctIndex: 2,
          explanation: "Field lines from an outside charge enter and leave the surface, so the net flux is zero.",
        },
      },
    },
    {
      type: "concept",
      title: "Inductors are electrical inertia",
      topic: "inductance",
      difficulty: 2,
      caption: "Once you see L as inertia, RL circuits make so much more sense. #Inductance",
      tags: ["inductance", "analogy"],
      payload: {
        headline: "An inductor resists changes in current, like mass resists changes in velocity",
        points: [
          "Back emf: $\\varepsilon = -L\\,dI/dt$",
          "Steady current → no back emf, so the inductor acts like a wire",
          "Sudden change in current → huge back emf",
        ],
        explanation:
          "Current through a coil makes flux through that same coil. Change the current and the flux changes, so the coil induces an emf in itself that opposes the change (Lenz's law again). The bigger the self-inductance $L$, the harder it is to change the current quickly. The analogy: $L \\leftrightarrow m$, $I \\leftrightarrow v$, and stored energy $\\tfrac12 LI^2 \\leftrightarrow \\tfrac12 mv^2$.",
      },
      source: {
        doc: "lec7",
        locator: "Slide 10",
        excerpt: "Inductors resist changes in current in the same way that mass resists changes in velocity",
      },
    },

    // ───────────────────────────── Equations ─────────────────────────────
    {
      type: "equation",
      title: "The magnetic flux equation",
      topic: "magnetic-flux",
      difficulty: 1,
      caption: "Save this one — every induction problem starts here. 📌",
      payload: {
        name: "Magnetic flux (uniform field)",
        latex: "\\Phi_B = BA\\cos\\theta",
        variables: [
          { symbol: "\\Phi_B", meaning: "Magnetic flux through the surface", units: "Wb (T·m²)" },
          { symbol: "B", meaning: "Magnetic field magnitude", units: "T" },
          { symbol: "A", meaning: "Area of the flat surface", units: "m²" },
          { symbol: "\\theta", meaning: "Angle between $\\vec B$ and the surface normal" },
        ],
        explanation:
          "Only the component of $\\vec B$ perpendicular to the surface ($B\\cos\\theta$) passes through it. For curved surfaces or non-uniform fields, use $\\Phi_B = \\int \\vec B\\cdot d\\vec A$.",
        whenToUse:
          "Any time a problem mentions a loop, coil, or flux in a uniform field — compute the flux first, then apply Faraday's law.",
        pitfalls:
          "θ is measured from the normal. If the problem gives the angle between $\\vec B$ and the plane of the loop, use sine instead of cosine.",
      },
      source: { doc: "lec7", locator: "Slide 2", excerpt: "The SI unit of flux is the weber (Wb), where 1 Wb = 1 T·m²." },
    },
    {
      type: "equation",
      title: "Faraday's law (N turns)",
      topic: "faradays-law",
      difficulty: 2,
      caption: "The equation behind every generator on Earth. #FaradaysLaw",
      payload: {
        name: "Faraday's law of induction",
        latex: "\\varepsilon = -N\\frac{d\\Phi_B}{dt}",
        variables: [
          { symbol: "\\varepsilon", meaning: "Induced emf", units: "V" },
          { symbol: "N", meaning: "Number of turns in the coil" },
          { symbol: "\\Phi_B", meaning: "Magnetic flux through one turn", units: "Wb" },
          { symbol: "t", meaning: "Time", units: "s" },
        ],
        explanation:
          "Each turn of a coil sees the same changing flux and contributes the same emf, so the emfs add. The minus sign encodes Lenz's law: the emf drives a current that opposes the change in flux. For a steady change, the magnitude is $|\\varepsilon| = N\\,\\Delta\\Phi_B/\\Delta t$.",
        whenToUse: "Whenever the flux through a loop or coil changes — through the field, the area, or the angle.",
        pitfalls: "Don't forget $N$. Use the *change* in flux, not the final flux.",
      },
      source: { doc: "lec7", locator: "Slide 3", excerpt: "For a coil of N identical turns, each turn contributes the same emf" },
    },
    {
      type: "equation",
      title: "AC generator emf",
      topic: "faradays-law",
      difficulty: 3,
      caption: "Spin a coil, get AC. ⚡ #Generators",
      payload: {
        name: "Emf of a rotating coil",
        latex: "\\varepsilon(t) = NBA\\omega\\sin(\\omega t)",
        variables: [
          { symbol: "N", meaning: "Number of turns" },
          { symbol: "B", meaning: "Magnetic field magnitude", units: "T" },
          { symbol: "A", meaning: "Area of each turn", units: "m²" },
          { symbol: "\\omega", meaning: "Angular speed of the coil", units: "rad/s" },
          { symbol: "t", meaning: "Time", units: "s" },
        ],
        explanation:
          "A coil rotating at angular speed $\\omega$ has flux $BA\\cos(\\omega t)$ through each turn. Differentiating gives a sinusoidal emf with peak $\\varepsilon_{\\max} = NBA\\omega$. Faster rotation means a faster flux change and a higher peak voltage.",
        whenToUse: "Rotating coils in uniform fields: generators and alternators.",
        pitfalls:
          "$\\omega$ must be in rad/s: convert from frequency with $\\omega = 2\\pi f$, or from rpm with $\\omega = 2\\pi(\\text{rpm})/60$.",
      },
      source: { doc: "lec7", locator: "Slide 7", excerpt: "a sinusoidal voltage with peak value ε_max = NBAω" },
    },
    {
      type: "equation",
      title: "Inductance of a long solenoid",
      topic: "inductance",
      difficulty: 3,
      caption: "N² is the detail everyone forgets. #Inductance",
      payload: {
        name: "Self-inductance of a long solenoid",
        latex: "L = \\frac{\\mu_0 N^2 A}{\\ell}",
        variables: [
          { symbol: "L", meaning: "Self-inductance", units: "H" },
          { symbol: "\\mu_0", meaning: "Permeability of free space, $4\\pi\\times10^{-7}$", units: "T·m/A" },
          { symbol: "N", meaning: "Number of turns" },
          { symbol: "A", meaning: "Cross-sectional area of the solenoid", units: "m²" },
          { symbol: "\\ell", meaning: "Length of the solenoid", units: "m" },
        ],
        explanation:
          "$N$ appears squared: more turns make a stronger field *and* each turn links that field, so doubling the turns quadruples $L$. Inductance depends only on geometry (and core material), not on the current.",
        pitfalls:
          "$A$ is the cross-sectional area $\\pi r^2$, not the surface area of the coil. Don't use $N$ to the first power.",
      },
      source: {
        doc: "lec7",
        locator: "Slide 10",
        excerpt: "For a long solenoid with N turns, length ℓ, and cross-sectional area A, L = μ₀N²A/ℓ.",
      },
    },

    // ───────────────────────────── Multiple choice ─────────────────────────────
    {
      type: "mcq",
      title: "Flux through a tilted loop",
      topic: "magnetic-flux",
      difficulty: 2,
      caption: "Quick one. Watch the angle 👀",
      payload: {
        question:
          "A flat loop of area $0.20\\ \\text{m}^2$ sits in a uniform $0.50$ T field. The loop's normal makes a $60^\\circ$ angle with $\\vec B$. What is the flux through the loop?",
        options: ["$0.10$ Wb", "$0.087$ Wb", "$0.050$ Wb", "$0$ Wb"],
        correctIndex: 2,
        explanation: "$\\Phi_B = BA\\cos\\theta = (0.50)(0.20)\\cos 60^\\circ = 0.050$ Wb.",
        optionExplanations: [
          "That's $BA$ with no angle factor — the loop isn't facing the field head-on.",
          "That uses $\\sin 60^\\circ$. The angle is measured from the normal, so use cosine.",
          "Correct: $BA\\cos 60^\\circ = 0.10 \\times 0.5 = 0.050$ Wb.",
          "Flux is zero only when the field is parallel to the loop's plane ($\\theta = 90^\\circ$).",
        ],
        hint: "Which angle goes into the cosine — the one from the normal or the one from the plane?",
      },
      source: {
        doc: "lec7",
        locator: "Slide 2",
        excerpt: "Flux is maximum when the field is perpendicular to the surface (θ = 0)",
      },
    },
    {
      type: "mcq",
      title: "Falling magnet, copper ring",
      topic: "lenzs-law",
      difficulty: 3,
      caption: "Classic exam question. Draw it before you answer ✍️ #LenzsLaw",
      payload: {
        question:
          "A bar magnet falls north-pole-first toward a horizontal copper ring. Viewed from above, what is the direction of the induced current in the ring as the magnet approaches?",
        options: [
          "Clockwise",
          "Counterclockwise",
          "No current until the magnet passes through",
          "It alternates rapidly",
        ],
        correctIndex: 1,
        explanation:
          "Below a north pole the field points downward, so the downward flux through the ring increases. The induced current must create an upward field, which by the right-hand rule is counterclockwise when viewed from above. The ring's top acts like a north pole and repels the magnet.",
        optionExplanations: [
          "A clockwise current (viewed from above) makes a downward field, which would *add* to the increasing flux — that violates Lenz's law.",
          "Correct: an upward induced field opposes the growing downward flux.",
          "Current flows whenever the flux is changing, which starts as soon as the magnet approaches.",
          "The flux increases steadily during the approach, so the current keeps one direction.",
        ],
        hint: "First find the direction of the magnet's field at the ring, then ask whether that flux is growing or shrinking.",
      },
      source: {
        doc: "lec7",
        locator: "Slide 5",
        excerpt: "the induced current produces an upward field, making the top of the ring act like a north pole",
      },
    },
    {
      type: "mcq",
      title: "An inductor the instant the switch closes",
      topic: "inductance",
      difficulty: 2,
      caption: "Inductors at t = 0 vs t → ∞: know both. #RLCircuits",
      payload: {
        question:
          "A switch connects a battery to a resistor and an ideal inductor in series. Immediately after the switch closes, the inductor behaves like…",
        options: [
          "A plain wire (short circuit)",
          "An open circuit",
          "A resistor equal to $R$",
          "A fully charged capacitor",
        ],
        correctIndex: 1,
        explanation:
          "The current starts at zero and can't jump instantly, so at $t = 0$ no current flows — the inductor acts like a break in the circuit, with the full battery voltage across it. After many time constants it acts like a plain wire.",
        optionExplanations: [
          "That's the long-time behavior ($t \\gg \\tau$), not $t = 0$.",
          "Correct: the current through an inductor can't change instantaneously.",
          "An ideal inductor has no resistance; its effect comes from opposing changes in current.",
          "Inductors and capacitors have opposite limiting behaviors; an uncharged capacitor acts like a wire at $t = 0$.",
        ],
      },
      source: { doc: "lec7", locator: "Slide 11", excerpt: "At t = 0 an inductor behaves like an open circuit" },
    },
    {
      type: "mcq",
      title: "Force on a proton in a magnetic field",
      topic: "magnetic-fields",
      difficulty: 2,
      caption: "Right-hand rule speed check ✋",
      payload: {
        question:
          "A proton moves in the $+x$ direction through a uniform magnetic field pointing in the $+y$ direction. What is the direction of the magnetic force on it?",
        options: ["$+z$", "$-z$", "$+y$", "No force"],
        correctIndex: 0,
        explanation: "$\\vec F = q\\vec v \\times \\vec B$. With $q > 0$: $\\hat x \\times \\hat y = +\\hat z$.",
        optionExplanations: [
          "Correct: $\\hat x \\times \\hat y = \\hat z$ and the charge is positive.",
          "That would be the force on an electron — a negative charge flips the direction.",
          "The magnetic force is always perpendicular to $\\vec B$, so it can't point along $+y$.",
          "There is a force because the velocity is perpendicular to the field.",
        ],
      },
    },
    {
      type: "mcq",
      title: "Flux through one face of a cube",
      topic: "electric-fields",
      difficulty: 3,
      caption: "Symmetry does all the work here. #GaussLaw",
      payload: {
        question:
          "A point charge $q$ sits at the exact center of a cube. What is the electric flux through **one** face of the cube?",
        options: ["$q/\\varepsilon_0$", "$0$", "$6q/\\varepsilon_0$", "$q/(6\\varepsilon_0)$"],
        correctIndex: 3,
        explanation:
          "The total flux through the closed cube is $q/\\varepsilon_0$ by Gauss's law. By symmetry the six faces share it equally: $q/(6\\varepsilon_0)$ each.",
        optionExplanations: [
          "That's the flux through the whole cube, not one face.",
          "Zero net flux would require zero enclosed charge.",
          "Flux doesn't multiply with the number of faces — the total is fixed by the enclosed charge.",
          "Correct: the total flux is split evenly among six identical faces.",
        ],
        hint: "Find the flux through the whole cube first.",
      },
    },
    {
      type: "mcq",
      title: "Why transformer cores are laminated",
      topic: "lenzs-law",
      difficulty: 2,
      caption: "Engineering meets Lenz's law. #EddyCurrents",
      payload: {
        question:
          "Why are transformer cores made from thin, insulated laminated sheets instead of one solid block of iron?",
        options: [
          "To increase the magnetic field in the core",
          "To make the core lighter",
          "To break up eddy-current loops and reduce heating losses",
          "To increase the inductance of the windings",
        ],
        correctIndex: 2,
        explanation:
          "The changing flux in the core induces circulating eddy currents that heat the iron and waste energy. Insulated laminations cut those current loops into thin strips, drastically reducing the losses.",
        optionExplanations: [
          "Laminations don't strengthen the field; the iron does that whether solid or laminated.",
          "A laminated core weighs about the same as a solid one.",
          "Correct: the insulation between sheets blocks the large eddy-current loops.",
          "Inductance depends on turns, geometry, and core material, not on lamination.",
        ],
      },
      source: {
        doc: "lec7",
        locator: "Slide 8",
        excerpt: "cores are built from thin laminated sheets separated by insulation to break up the current loops",
      },
    },

    // ───────────────────────────── True / false ─────────────────────────────
    {
      type: "truefalse",
      title: "Can a magnetic field speed up a charge?",
      topic: "magnetic-fields",
      difficulty: 2,
      caption: "True or false? Swipe to answer 👉👈",
      payload: {
        statement: "A static magnetic field can change the speed of a moving charged particle.",
        answer: false,
        explanation:
          "The magnetic force $q\\vec v \\times \\vec B$ is always perpendicular to the velocity, so it does no work. It can change the particle's *direction* (circular or helical motion) but never its speed or kinetic energy.",
      },
    },
    {
      type: "truefalse",
      title: "Lenz's law with decreasing flux",
      topic: "lenzs-law",
      difficulty: 2,
      payload: {
        statement:
          "When the magnetic flux through a loop is decreasing, the induced current's magnetic field points opposite to the external field.",
        answer: false,
        explanation:
          "To oppose a *decrease* in flux, the induced field points in the **same** direction as the external field, trying to keep the flux from dropping. It points opposite only when the flux is increasing.",
      },
      source: {
        doc: "lec7",
        locator: "Slide 4",
        excerpt: "if the flux is decreasing, the induced field points in the same direction as the external field",
      },
    },
    {
      type: "truefalse",
      title: "Gauss's law and outside charges",
      topic: "electric-fields",
      difficulty: 1,
      payload: {
        statement: "The net electric flux through a closed surface depends only on the charge enclosed by that surface.",
        answer: true,
        explanation:
          "That's Gauss's law: $\\oint \\vec E\\cdot d\\vec A = Q_{\\text{enc}}/\\varepsilon_0$. Charges outside change the field at points on the surface, but their field lines enter and exit, so they add zero net flux.",
      },
    },

    // ───────────────────────────── Fill in the blank ─────────────────────────────
    {
      type: "fillblank",
      title: "Unit of magnetic flux",
      topic: "magnetic-flux",
      difficulty: 1,
      payload: {
        text: "The SI unit of magnetic flux is the ____, equal to one tesla times one square meter.",
        answers: ["weber", "Wb", "webers"],
        explanation: "$1\\,\\text{Wb} = 1\\,\\text{T}\\cdot\\text{m}^2$, named after Wilhelm Weber.",
      },
      source: { doc: "lec7", locator: "Slide 2", excerpt: "The SI unit of flux is the weber (Wb)" },
    },
    {
      type: "fillblank",
      title: "RL time constant",
      topic: "inductance",
      difficulty: 2,
      payload: {
        text: "The time constant of a series RL circuit is $\\tau =$ ____.",
        answers: ["L/R", "L / R", "L÷R"],
        explanation:
          "$\\tau = L/R$ has units of seconds (H/Ω = s). After one time constant the current reaches about 63% of its final value $\\varepsilon/R$.",
        hint: "Bigger inductance → slower; bigger resistance → faster.",
      },
      source: { doc: "lec7", locator: "Slide 11", excerpt: "where the time constant is τ = L/R" },
    },
    {
      type: "fillblank",
      title: "The minus sign in Faraday's law",
      topic: "lenzs-law",
      difficulty: 1,
      payload: {
        text: "The minus sign in Faraday's law represents ____ law: the induced current opposes the change in flux.",
        answers: ["Lenz's", "Lenz", "Lenzs", "Lenz’s"],
        explanation:
          "In $\\varepsilon = -N\\,d\\Phi_B/dt$, the minus sign is Lenz's law, which follows from conservation of energy.",
      },
      source: { doc: "lec7", locator: "Slide 4", excerpt: "This is the meaning of the minus sign in Faraday's law." },
    },

    // ───────────────────────────── Calculations ─────────────────────────────
    {
      type: "numeric",
      title: "Coil in a ramping field",
      topic: "faradays-law",
      difficulty: 3,
      caption: "Same method as the worked example in Lecture 7 — new numbers. 🧮",
      payload: {
        question:
          "A circular coil has 150 turns and radius 4.0 cm. A uniform magnetic field perpendicular to the coil increases steadily from 0.20 T to 0.80 T in 0.30 s. What is the magnitude of the induced emf?",
        answer: 1.508,
        tolerance: 0.02,
        units: "V",
        steps: [
          "Area of one turn: $A = \\pi r^2 = \\pi(0.040\\ \\text{m})^2 = 5.03\\times10^{-3}\\ \\text{m}^2$.",
          "Change in flux per turn: $\\Delta\\Phi_B = \\Delta B\\,A = (0.60\\ \\text{T})(5.03\\times10^{-3}\\ \\text{m}^2) = 3.02\\times10^{-3}\\ \\text{Wb}$.",
          "Faraday's law: $|\\varepsilon| = N\\dfrac{\\Delta\\Phi_B}{\\Delta t} = 150 \\times \\dfrac{3.02\\times10^{-3}\\ \\text{Wb}}{0.30\\ \\text{s}} \\approx 1.51\\ \\text{V}$.",
        ],
        commonMistakes: [
          {
            answer: 0.01005,
            explanation: "You left out the 150 turns. Every turn contributes the same emf, so multiply by $N$.",
          },
          {
            answer: 6.03,
            explanation: "You used 8.0 cm (the diameter) as the radius, which makes the area 4× too big.",
          },
          {
            answer: 2.011,
            explanation:
              "You used the final field 0.80 T instead of the *change* 0.60 T. Only the change in flux induces an emf.",
          },
        ],
        hint: "Find the flux change for one turn, then multiply by $N$ and divide by the time.",
      },
      source: { doc: "lec7", locator: "Slide 13", excerpt: "The emf magnitude is ε = NΔΦ/Δt" },
    },
    {
      type: "numeric",
      title: "Current from a sliding rod",
      topic: "faradays-law",
      difficulty: 2,
      caption: "Two-step problem. Show your units ✅",
      payload: {
        question:
          "A metal rod of length 0.50 m slides at 4.0 m/s along frictionless rails through a uniform 0.30 T field perpendicular to the plane of the rails. The circuit's total resistance is 2.0 Ω. What current flows?",
        answer: 0.3,
        units: "A",
        steps: [
          "Motional emf: $\\varepsilon = BLv = (0.30\\ \\text{T})(0.50\\ \\text{m})(4.0\\ \\text{m/s}) = 0.60\\ \\text{V}$.",
          "Ohm's law: $I = \\varepsilon/R = 0.60\\ \\text{V} / 2.0\\ \\Omega = 0.30\\ \\text{A}$.",
        ],
        commonMistakes: [
          { answer: 0.6, explanation: "0.60 is the emf in volts. Divide by the 2.0 Ω resistance to get the current." },
          { answer: 1.2, explanation: "You multiplied by $R$ instead of dividing: $I = \\varepsilon / R$." },
        ],
      },
      source: { doc: "lec7", locator: "Slide 6", excerpt: "the current is I = BLv/R" },
    },
    {
      type: "numeric",
      title: "Peak voltage of a generator",
      topic: "faradays-law",
      difficulty: 3,
      payload: {
        question:
          "A generator coil has 100 turns, each of area $0.020\\ \\text{m}^2$, and spins at 60 revolutions per second in a uniform 0.25 T field. What is the peak emf?",
        answer: 188.5,
        tolerance: 0.02,
        units: "V",
        steps: [
          "Convert frequency to angular speed: $\\omega = 2\\pi f = 2\\pi(60\\ \\text{s}^{-1}) \\approx 377\\ \\text{rad/s}$.",
          "Peak emf: $\\varepsilon_{\\max} = NBA\\omega = (100)(0.25\\ \\text{T})(0.020\\ \\text{m}^2)(377\\ \\text{rad/s})$.",
          "$\\varepsilon_{\\max} \\approx 188\\ \\text{V}$.",
        ],
        commonMistakes: [
          {
            answer: 30,
            explanation: "You used $f = 60$ Hz instead of $\\omega = 2\\pi f$. The formula needs angular speed in rad/s.",
          },
          { answer: 1.885, explanation: "You forgot to multiply by the 100 turns." },
        ],
        hint: "The formula uses angular speed $\\omega$, not frequency.",
      },
      source: { doc: "lec7", locator: "Slide 7", excerpt: "Faraday's law gives an induced emf ε = NBAω sin(ωt)" },
    },
    {
      type: "numeric",
      title: "Self-inductance of a solenoid",
      topic: "inductance",
      difficulty: 4,
      payload: {
        question:
          "An air-core solenoid is 25 cm long, has 500 turns, and has a radius of 1.0 cm. What is its self-inductance, in millihenries? Use $\\mu_0 = 4\\pi\\times10^{-7}\\ \\text{T}\\cdot\\text{m/A}$.",
        answer: 0.3948,
        tolerance: 0.02,
        units: "mH",
        steps: [
          "Cross-sectional area: $A = \\pi r^2 = \\pi(0.010\\ \\text{m})^2 = 3.14\\times10^{-4}\\ \\text{m}^2$.",
          "Apply $L = \\dfrac{\\mu_0 N^2 A}{\\ell} = \\dfrac{(4\\pi\\times10^{-7})(500)^2(3.14\\times10^{-4})}{0.25}$.",
          "$L = 3.95\\times10^{-4}\\ \\text{H} \\approx 0.395\\ \\text{mH}$.",
        ],
        commonMistakes: [
          {
            answer: 0.00079,
            explanation: "You used $N$ instead of $N^2$. Inductance scales with the square of the number of turns.",
          },
          { answer: 1.579, explanation: "You used the diameter (2.0 cm) as the radius, which quadruples the area." },
          { answer: 0.000395, explanation: "That's the answer in henries. Convert to millihenries by multiplying by 1000." },
        ],
        hint: "Square the number of turns, and use the cross-sectional area.",
      },
      source: {
        doc: "lec7",
        locator: "Slide 10",
        excerpt: "For a long solenoid with N turns, length ℓ, and cross-sectional area A",
      },
    },
    {
      type: "numeric",
      title: "Energy stored in an inductor",
      topic: "inductance",
      difficulty: 2,
      payload: {
        question: "A 50 mH inductor carries a steady current of 3.0 A. How much energy is stored in its magnetic field?",
        answer: 0.225,
        units: "J",
        steps: [
          "Use $U = \\tfrac12 LI^2$ with $L = 0.050$ H.",
          "$U = \\tfrac12(0.050\\ \\text{H})(3.0\\ \\text{A})^2 = \\tfrac12(0.050)(9.0)$.",
          "$U = 0.225\\ \\text{J}$.",
        ],
        commonMistakes: [
          { answer: 0.45, explanation: "You dropped the factor of ½." },
          { answer: 0.075, explanation: "You forgot to square the current." },
          { answer: 225, explanation: "You used $L = 50$ H instead of 50 mH = 0.050 H." },
        ],
      },
      source: { doc: "lec7", locator: "Slide 12", excerpt: "The stored energy is U = ½LI²." },
    },

    // ───────────────────────────── Flashcards ─────────────────────────────
    {
      type: "flashcard",
      title: "Flux with B in the loop's plane",
      topic: "magnetic-flux",
      difficulty: 1,
      payload: {
        front: "What is the magnetic flux through a flat loop when $\\vec B$ lies in the plane of the loop?",
        back: "**Zero.** The angle between $\\vec B$ and the loop's normal is $90^\\circ$, so $\\Phi_B = BA\\cos 90^\\circ = 0$.",
      },
      source: { doc: "lec7", locator: "Slide 2", excerpt: "zero when the field lies parallel to the surface (θ = 90°)" },
    },
    {
      type: "flashcard",
      title: "Three ways to change flux",
      topic: "faradays-law",
      difficulty: 1,
      author: "aisha.b",
      caption:
        "My go-to card before every induction problem set. If you can list these, you can spot the emf source in any problem 💡",
      payload: {
        front: "Name the three ways to change the magnetic flux through a loop.",
        back: "1. Change the field strength $B$\n2. Change the loop's area $A$\n3. Change the angle $\\theta$ between $\\vec B$ and the normal (e.g. rotate the loop)",
        hint: "Look at $\\Phi_B = BA\\cos\\theta$.",
      },
      source: {
        doc: "lec7",
        locator: "Slide 3",
        excerpt:
          "the field magnitude B changes, the area A changes, or the angle θ between the field and the area vector changes",
      },
    },
    {
      type: "flashcard",
      title: "Why Lenz's law must be true",
      topic: "lenzs-law",
      difficulty: 2,
      payload: {
        front: "Why does the induced current *oppose* the change in flux instead of reinforcing it?",
        back: "**Energy conservation.** If induced currents reinforced the change, the flux change would grow on its own and create energy from nothing — a perpetual-motion machine.",
      },
      source: {
        doc: "lec7",
        locator: "Slide 4",
        excerpt: "if the induced current reinforced the change, it would create energy from nothing",
      },
    },
    {
      type: "flashcard",
      title: "Unit of inductance",
      topic: "inductance",
      difficulty: 1,
      payload: {
        front: "What is the SI unit of inductance, and what is it equal to?",
        back: "The **henry** (H): $1\\ \\text{H} = 1\\ \\text{V}\\cdot\\text{s/A} = 1\\ \\text{Wb/A}$.",
      },
      source: { doc: "lec7", locator: "Slide 10", excerpt: "measured in henries (1 H = 1 V·s/A)" },
    },
    {
      type: "flashcard",
      title: "Force on a current-carrying wire",
      topic: "magnetic-fields",
      difficulty: 2,
      payload: {
        front: "What is the magnetic force on a straight wire of length $L$ carrying current $I$ in a uniform field $\\vec B$?",
        back: "$\\vec F = I\\vec L \\times \\vec B$, with magnitude $F = ILB\\sin\\theta$, where $\\vec L$ points along the current.",
      },
    },
    {
      type: "flashcard",
      title: "Right-hand rule for a current loop",
      topic: "magnetic-fields",
      difficulty: 2,
      author: "theo.w",
      caption: "Curl fingers with the current, thumb = field. This one card saved me on every Lenz's law question 🤙",
      payload: {
        front:
          "Current flows counterclockwise (viewed from above) in a loop lying flat on your desk. Which way does the magnetic field point at the loop's center?",
        back: "**Up, out of the desk.** Curl the fingers of your right hand along the current; your thumb points along the field inside the loop.",
      },
    },

    // ───────────────────────────── Common mistakes ─────────────────────────────
    {
      type: "mistake",
      title: "Forgetting the N in coils",
      topic: "faradays-law",
      difficulty: 2,
      author: "sofia.studies",
      caption: "Lost 6 points on my last quiz to this 😭 Don't be me. #FaradaysLaw",
      payload: {
        wrong: "Using $\\varepsilon = \\Delta\\Phi_B/\\Delta t$ for a 200-turn coil and getting an emf 200 times too small.",
        right: "For a coil of $N$ turns, $|\\varepsilon| = N\\,\\Delta\\Phi_B/\\Delta t$, where $\\Phi_B$ is the flux through **one** turn.",
        why: "Each turn is its own loop with the same changing flux, and the turns are in series, so their emfs add. It's easy to miss when the problem mentions the coil only in passing.",
        tip: "Circle every 'N turns' in the problem statement before you start.",
      },
      source: { doc: "lec7", locator: "Slide 14", excerpt: "remember to multiply by N for coils" },
    },
    {
      type: "mistake",
      title: "Lenz's law does not mean 'opposite the field'",
      topic: "lenzs-law",
      difficulty: 2,
      payload: {
        wrong: "The induced magnetic field always points opposite to the external magnetic field.",
        right: "The induced field opposes the **change** in flux. If the flux is decreasing, the induced field points *along* the external field.",
        why: "Students memorize 'opposes' and forget *what* it opposes. Ask two questions every time: which way does the external flux point, and is it increasing or decreasing?",
        tip: "Increasing → induced field opposite. Decreasing → induced field in the same direction.",
      },
      source: {
        doc: "lec7",
        locator: "Slide 4",
        excerpt: "its own magnetic field opposes the change in flux that produced it",
      },
    },
    {
      type: "mistake",
      title: "Measuring θ from the wrong line",
      topic: "magnetic-flux",
      difficulty: 2,
      payload: {
        wrong: "Taking $\\theta$ as the angle between $\\vec B$ and the plane of the loop, then using $\\Phi_B = BA\\cos\\theta$.",
        right: "$\\theta$ is the angle between $\\vec B$ and the loop's **normal** (area vector). If you're given the angle $\\phi$ to the plane, use $\\Phi_B = BA\\sin\\phi$ (since $\\theta = 90^\\circ - \\phi$).",
        why: "Diagrams usually show the loop's surface, so it's natural to measure from it. But the formula is built on the area vector, which sticks straight out of the surface.",
      },
      source: {
        doc: "lec7",
        locator: "Slide 2",
        excerpt: "θ is the angle between B and the area vector (the normal to the surface)",
      },
    },

    // ───────────────────────────── Mini-lessons ─────────────────────────────
    {
      type: "carousel",
      title: "Faraday's law in 5 slides",
      topic: "faradays-law",
      difficulty: 2,
      caption: "Swipe through ➡️ the whole topic on five cards. #FaradaysLaw #StudyNotes",
      payload: {
        slides: [
          {
            title: "1. Flux",
            body: "Magnetic flux $\\Phi_B = BA\\cos\\theta$ measures how much field passes through a loop. Unit: the weber (Wb).",
          },
          {
            title: "2. Change it",
            body: "Flux changes if $B$, $A$, or $\\theta$ changes. Moving magnets, rotating coils, and sliding rods all do this.",
          },
          {
            title: "3. Get an emf",
            body: "Faraday's law: $$\\varepsilon = -N\\frac{d\\Phi_B}{dt}$$ Faster change → bigger emf. More turns → bigger emf.",
          },
          {
            title: "4. Find the direction",
            body: "Lenz's law: the induced current opposes the change in flux. Increasing flux → induced field opposite; decreasing flux → same direction.",
          },
          {
            title: "5. Get the current",
            body: "The emf drives a current $I = \\varepsilon/R$. Final check: units of V, Ω, and A — and did you multiply by $N$?",
          },
        ],
      },
      source: {
        doc: "lec7",
        locator: "Slide 14",
        excerpt: "Faraday's law: ε = −N dΦ_B/dt, and the flux can change through B, A, or θ.",
      },
    },
    {
      type: "carousel",
      title: "RL circuits, step by step",
      topic: "inductance",
      difficulty: 3,
      caption: "RL circuits are just 'inertia' for current. Save for exam week 📌",
      payload: {
        slides: [
          {
            title: "The setup",
            body: "A battery $\\varepsilon$, a resistor $R$, and an inductor $L$ in series. Close the switch at $t = 0$.",
          },
          {
            title: "At t = 0",
            body: "Current can't jump, so $I(0) = 0$. The inductor acts like an open circuit, with the full voltage $\\varepsilon$ across it.",
          },
          {
            title: "Growth",
            body: "$$I(t) = \\frac{\\varepsilon}{R}\\left(1 - e^{-t/\\tau}\\right), \\quad \\tau = \\frac{L}{R}$$ After one $\\tau$, the current is about 63% of its final value.",
          },
          {
            title: "Long time",
            body: "As $t \\to \\infty$, $dI/dt \\to 0$, so there's no back emf. The inductor acts like a wire and $I = \\varepsilon/R$.",
          },
          {
            title: "Decay",
            body: "Remove the battery (short the circuit) and the current decays: $I(t) = I_0 e^{-t/\\tau}$. The stored energy $\\tfrac12 LI_0^2$ ends up as heat in $R$.",
          },
        ],
      },
      source: {
        doc: "lec7",
        locator: "Slide 11",
        excerpt: "After one time constant the current reaches about 63% of its final value ε/R.",
      },
    },

    // ───────────────────────────── Reels ─────────────────────────────
    {
      type: "reel",
      title: "Why magnets fall slowly through copper pipes",
      topic: "lenzs-law",
      difficulty: 1,
      author: "theo.w",
      caption: "Tried this in lab today and it's genuinely wild 🤯 #LenzsLaw #PhysicsTok",
      payload: {
        scenes: [
          { text: "Drop a strong magnet through a copper pipe…", emoji: "🧲" },
          { text: "…and it drifts down like it's falling through honey.", emoji: "🍯" },
          { text: "Copper isn't magnetic. So what's slowing it down?", emoji: "🤔" },
          {
            text: "The moving magnet changes the flux through each ring of the pipe.",
            latex: "\\varepsilon = -\\frac{d\\Phi_B}{dt}",
          },
          { text: "That induces eddy currents whose fields push back on the magnet.", emoji: "🔄" },
          { text: "Lenz's law: induced currents oppose the change that made them.", emoji: "⚡" },
        ],
        summary:
          "A falling magnet induces eddy currents in a copper pipe; by Lenz's law their magnetic fields oppose its motion, so it falls slowly.",
      },
      source: { doc: "lec7", locator: "Slide 5", excerpt: "which is why a magnet falls slowly through a copper pipe" },
    },
    {
      type: "reel",
      title: "How a generator makes your electricity",
      topic: "faradays-law",
      difficulty: 2,
      caption: "From turbine to outlet in 6 scenes ⚡ #Generators",
      payload: {
        scenes: [
          { text: "Almost every watt you use comes from spinning coils.", emoji: "🔌" },
          { text: "Steam, water, or wind turns a turbine…", emoji: "🌬️" },
          { text: "…which spins a coil inside a magnetic field.", emoji: "🌀" },
          { text: "The flux through the coil keeps changing.", latex: "\\Phi_B = BA\\cos(\\omega t)" },
          {
            text: "Faraday's law turns that into a sinusoidal voltage.",
            latex: "\\varepsilon = NBA\\omega\\sin(\\omega t)",
          },
          { text: "That's why the power grid runs on AC.", emoji: "⚡" },
        ],
        summary:
          "Generators rotate coils in magnetic fields; the changing flux induces an alternating emf with peak NBAω.",
      },
      source: {
        doc: "lec7",
        locator: "Slide 7",
        excerpt: "Power plants use this principle, with turbines driven by steam, water, or wind spinning the coils.",
      },
    },

    // ───────────────────────────── Visuals ─────────────────────────────
    {
      type: "diagram",
      title: "My 4-step Lenz's law flowchart",
      topic: "lenzs-law",
      difficulty: 2,
      author: "aisha.b",
      caption: "Made this for our study group, figured I'd share 🙌 #LenzsLaw",
      payload: {
        kind: "flow",
        steps: [
          { title: "Find the external field", detail: "Which way does $\\vec B$ point through the loop?" },
          { title: "Is the flux increasing or decreasing?", detail: "Check whether $B$, $A$, or the angle is changing." },
          {
            title: "Pick the induced field direction",
            detail: "Increasing → opposite to the external field. Decreasing → same as the external field.",
          },
          {
            title: "Right-hand rule for the current",
            detail: "Thumb along the induced field; your fingers curl in the direction of the current.",
          },
        ],
        explanation:
          "Run these four steps in order on every Lenz's law problem. Most mistakes come from skipping step 2 and assuming the induced field always opposes the external field.",
      },
    },
    {
      type: "diagram",
      title: "Electrostatic vs induced electric fields",
      topic: "electric-fields",
      difficulty: 4,
      caption: "Same symbol, very different fields. #Electromagnetism",
      payload: {
        kind: "compare",
        left: {
          title: "Electrostatic field",
          points: [
            "Produced by charges",
            "Field lines start and end on charges",
            "Conservative: $\\oint \\vec E\\cdot d\\vec l = 0$",
            "Electric potential $V$ is well defined",
          ],
        },
        right: {
          title: "Induced electric field",
          points: [
            "Produced by a changing magnetic flux",
            "Field lines form closed loops",
            "Non-conservative: $\\oint \\vec E\\cdot d\\vec l = -d\\Phi_B/dt$",
            "No electric potential can be defined",
          ],
        },
        explanation:
          "Both exert $\\vec F = q\\vec E$ on charges, but they come from different sources and behave differently around closed paths. An induced electric field exists even in empty space, with no wire present.",
      },
      source: {
        doc: "lec7",
        locator: "Slide 9",
        excerpt: "Unlike electrostatic fields produced by charges, induced electric fields form closed loops",
      },
    },

    // ───────────────────────────── Concept challenges ─────────────────────────────
    {
      type: "challenge",
      title: "A loop passing through a field region",
      topic: "lenzs-law",
      difficulty: 4,
      caption: "Think it through before checking the hints 🧠 #LenzsLaw",
      payload: {
        prompt:
          "A square wire loop moves at constant velocity to the right. It enters a region of uniform magnetic field pointing into the page, travels while completely inside it, and then exits. During which stages is a current induced in the loop?",
        hints: [
          "A current requires a *changing* flux, not just a field.",
          "While the loop is entirely inside a uniform field, does the flux through it change?",
          "Compare entering (flux growing) with exiting (flux shrinking).",
        ],
        options: [
          "Only while the loop is fully inside the field",
          "Only while entering and while exiting",
          "During all three stages",
          "Only while exiting",
        ],
        correctIndex: 1,
        modelAnswer:
          "Current flows only while the loop is entering or exiting. Fully inside the uniform field, the flux is constant, so there is no emf. Entering and exiting produce currents in opposite directions.",
        explanation:
          "Entering: the flux into the page increases, so the induced current is counterclockwise (creating an out-of-page field). Fully inside: constant flux, no current. Exiting: the flux into the page decreases, so the current is clockwise. In both moving stages the magnetic force on the loop opposes its motion.",
        followUp: {
          question: "While the loop is entering the field, what is the direction of the net magnetic force on it?",
          options: ["To the right (along the motion)", "To the left (opposing the motion)", "Into the page", "Zero"],
          correctIndex: 1,
          explanation:
            "By Lenz's law the induced current interacts with the field to oppose the change, which here means opposing the loop's entry, so the force points left. An external push is needed to keep the velocity constant.",
        },
      },
    },
    {
      type: "challenge",
      title: "Why do inductive switches spark?",
      topic: "inductance",
      difficulty: 5,
      caption: "Relay coils, motors, ignition systems — this is why they need flyback diodes. #Inductance",
      payload: {
        prompt:
          "A large inductor carries a steady current. When you suddenly open the switch, a bright spark jumps across the switch contacts. Explain why, using the physics of inductors.",
        hints: [
          "What does an inductor do when the current tries to change quickly?",
          "Opening a switch makes $dI/dt$ huge. What does that do to $\\varepsilon = -L\\,dI/dt$?",
          "Where does the stored energy $\\tfrac12 LI^2$ go?",
        ],
        modelAnswer:
          "Opening the switch forces the current toward zero in a very short time, so $dI/dt$ is enormous. The inductor's back emf $\\varepsilon = -L\\,dI/dt$ becomes very large and tries to keep the current flowing. That voltage can exceed the breakdown voltage of the air gap, so the current arcs across the contacts. The spark is how the stored magnetic energy $\\tfrac12 LI^2$ is released.",
        explanation:
          "Inductors oppose changes in current. A sudden interruption means a huge rate of change and therefore a huge induced voltage. The energy stored in the magnetic field can't simply vanish; it is dissipated in the spark and as heat.",
        followUp: {
          question:
            "Which component, connected in parallel with the inductor, gives the current a safe path and prevents the spark?",
          options: [
            "A capacitor in series with the switch",
            "A flyback diode across the inductor",
            "A larger resistor in series",
            "A second inductor in series",
          ],
          correctIndex: 1,
          explanation:
            "A flyback (freewheeling) diode, oriented so it is reverse-biased during normal operation, conducts when the switch opens and lets the inductor's current decay safely through it.",
        },
      },
      source: {
        doc: "lec7",
        locator: "Slide 12",
        excerpt: "opening a switch in an inductive circuit can produce a large spark",
      },
    },
  ],
};

export default course;
