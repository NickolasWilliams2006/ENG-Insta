"""Builds sample course files (PPTX, PDF, DOCX) for testing uploads end to end.

Usage: python3 samples/make_samples.py   (writes into samples/)
Content: an introductory physics lecture on electromagnetic waves (standard textbook facts).
"""
from pathlib import Path

from pptx import Presentation
from pptx.util import Inches, Pt
from docx import Document
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak

OUT = Path(__file__).parent

SLIDES = [
    ("Lecture 8 — Electromagnetic Waves", ["PHYS 2306 · Physics II", "Maxwell's prediction, wave properties, energy and polarization"],
     "Today we connect everything from Faraday's law and Ampère–Maxwell into one idea: light is an electromagnetic wave."),
    ("Maxwell's prediction", [
        "A changing magnetic field induces an electric field (Faraday's law).",
        "A changing electric field induces a magnetic field (Ampère–Maxwell law).",
        "Together these allow self-sustaining waves of E and B that travel through empty space.",
    ], "Stress that no medium is needed — this was the big conceptual break from mechanical waves."),
    ("Speed of electromagnetic waves", [
        "The speed of an electromagnetic wave in vacuum is c = 1/√(μ0 ε0).",
        "Numerically, c ≈ 3.00 × 10^8 m/s.",
        "Maxwell noticed this matched the measured speed of light, so light must be an electromagnetic wave.",
    ], "Have students plug in μ0 = 4π × 10^-7 T·m/A and ε0 = 8.85 × 10^-12 C²/(N·m²)."),
    ("Structure of a plane wave", [
        "An electromagnetic wave is a transverse wave: E and B are perpendicular to the direction of travel.",
        "E and B are perpendicular to each other and oscillate in phase.",
        "The field magnitudes are related by E = cB.",
        "The direction of travel is the direction of E × B.",
    ], "Common error: students think E and B are 90 degrees out of phase. They are in phase."),
    ("Wavelength and frequency", [
        "Wavelength is the distance between successive crests of the wave.",
        "Frequency is the number of oscillations per second, measured in hertz.",
        "For all electromagnetic waves in vacuum, c = fλ.",
        "Example: FM radio at 100 MHz has a wavelength of 3.0 m.",
    ], ""),
    ("The electromagnetic spectrum", [
        "In order of increasing frequency: radio, microwaves, infrared, visible, ultraviolet, X-rays, gamma rays.",
        "Visible light spans wavelengths of roughly 400 nm (violet) to 700 nm (red).",
        "All of these travel at c in vacuum; they differ only in frequency and wavelength.",
    ], "Mnemonic is fine, but emphasize that the boundaries between bands are not sharp."),
    ("Energy in the fields", [
        "Energy density of an electromagnetic wave: u = ε0 E^2, shared equally between the electric and magnetic fields.",
        "Electric and magnetic energy densities are equal: (1/2) ε0 E^2 = B^2/(2 μ0).",
    ], ""),
    ("The Poynting vector", [
        "The Poynting vector is S = (1/μ0) E × B.",
        "Its magnitude gives the power per unit area carried by the wave, in W/m².",
        "Its direction is the direction of energy flow, which is the direction of propagation.",
    ], "Units check: (T)(V/m)/(T·m/A) = W/m²."),
    ("Intensity", [
        "Intensity is the time-averaged magnitude of the Poynting vector.",
        "For a sinusoidal wave, I = (1/2) c ε0 E0^2, where E0 is the amplitude of the electric field.",
        "For a point source radiating power P equally in all directions, I = P/(4πr^2).",
    ], "Worked example: a 60 W bulb (all power as light) at 2.0 m gives I ≈ 1.2 W/m²."),
    ("Radiation pressure", [
        "Electromagnetic waves carry momentum, so they exert pressure on surfaces.",
        "For a perfectly absorbing surface, the radiation pressure is P = I/c.",
        "For a perfectly reflecting surface at normal incidence, the radiation pressure is P = 2I/c.",
    ], "Solar sails use the reflecting case."),
    ("Polarization", [
        "Polarization is the direction of the electric field oscillation of the wave.",
        "Unpolarized light passing through an ideal polarizer emerges with half its original intensity.",
        "Malus's law: polarized light of intensity I0 passing through a polarizer at angle θ has intensity I = I0 cos^2 θ.",
    ], "Demo: two crossed polarizers block light; a third one at 45° between them lets light through."),
    ("Summary", [
        "Changing E and B fields sustain each other and travel at c = 1/√(μ0 ε0).",
        "E = cB, the fields are perpendicular and in phase, and the wave moves along E × B.",
        "Intensity I = (1/2) c ε0 E0^2; radiation pressure I/c (absorbed) or 2I/c (reflected).",
        "Malus's law I = I0 cos^2 θ describes polarizers.",
    ], "Next lecture: reflection and refraction."),
]


def make_pptx(path: Path):
    prs = Presentation()
    for i, (title, bullets, notes) in enumerate(SLIDES):
        layout = prs.slide_layouts[0 if i == 0 else 1]
        slide = prs.slides.add_slide(layout)
        slide.shapes.title.text = title
        body = slide.placeholders[1].text_frame
        body.text = bullets[0]
        for b in bullets[1:]:
            p = body.add_paragraph()
            p.text = b
            p.font.size = Pt(20)
        if notes:
            slide.notes_slide.notes_text_frame.text = notes
    prs.save(path)


def make_pdf(path: Path):
    styles = getSampleStyleSheet()
    story = []
    for i, (title, bullets, _notes) in enumerate(SLIDES):
        story.append(Paragraph(title, styles["Heading1"]))
        for b in bullets:
            story.append(Paragraph("• " + b.replace("&", "&amp;").replace("<", "&lt;"), styles["BodyText"]))
            story.append(Spacer(1, 6))
        if i % 3 == 2 and i != len(SLIDES) - 1:
            story.append(PageBreak())
    SimpleDocTemplate(str(path), pagesize=letter, title="Lecture 8 — Electromagnetic Waves").build(story)


def make_docx(path: Path):
    doc = Document()
    doc.add_heading("Lecture 8 — Electromagnetic Waves (notes)", 0)
    for title, bullets, notes in SLIDES[1:]:
        doc.add_heading(title, level=1)
        for b in bullets:
            doc.add_paragraph(b, style="List Bullet")
        if notes:
            doc.add_paragraph(notes)
    doc.save(path)


if __name__ == "__main__":
    make_pptx(OUT / "lecture8-em-waves.pptx")
    make_pdf(OUT / "lecture8-em-waves.pdf")
    make_docx(OUT / "lecture8-em-waves-notes.docx")
    print("wrote samples to", OUT)
