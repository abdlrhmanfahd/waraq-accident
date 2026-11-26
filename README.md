# ADR / DOT-406 Fuel Tanker Safety & Hierarchy of Controls 3D Simulation

An interactive, academic-grade 3D engineering simulation modeling a **51,000 L elliptical gasoline semi-trailer tanker (UN 1203 / Hazard Identification 33)** under **ADR 2025 Chapter 6.8**, **49 CFR § 178.346 (DOT-406)**, **UNECE R73 / R111**, **NFPA 30**, and the **NIOSH Hierarchy of Controls**.

Both the **Baseline (Unmitigated)** and **Engineered Compliant** configurations incorporate an elliptical cross-section ($2.48\text{ m} \times 1.76\text{ m}$), a standard rear underride bumper (RIG), and top rollover coaming. Each of the four coupled failure and mitigation layers is presented on a dedicated page with interactive 3D WebGL viewports, scientific heat maps, and SI-unit telemetry tables.

---

## Multi-Page Module Architecture

1. **Overview (`OverviewPage`)**
   - Executive engineering abstract, ADR UN 1203 / 33 placard, and **Table 0.1** (complete SI vehicle & payload parameters).
2. **Module 1: Side-Impact Kinematics & Underride Guard (`Module1ImpactPage`)**
   - Coupled **Matter.js** rigid-body dynamics of a $1,500\text{ kg}$ sedan weaving at $110\text{ km/h}$ ($E_k \approx 700.2\text{ kJ}$) into the rear-right flank.
   - **Baseline:** Direct impact on exposed rear-right dual tires $\rightarrow$ tire blowout ($\Delta k_\phi = -44\%$) $\rightarrow$ $0.56g$ destabilizing yaw/roll impulse.
   - **Compliant:** Structural steel side underride guard absorbs impact energy (visualized via an **Impact Energy Heat Map** along the beam) and deflects the sedan clear of the axle.
3. **Module 2: Elliptical Cross-Section Sloshing & Active RSC (`Module2SloshPage`)**
   - 3D cutaway of the elliptical tank shell showing real-time free-surface fluid sloshing modeled by an exact elliptical submerged-area solver + damped mechanical pendulum ODE.
   - Interactive **Fill Level Slider (20%–100%)** highlighting the **50%–70% peak slosh amplification band**, live 3D Center of Gravity (CoG), Lateral Force ($F_y$), and Wheelbase Stability Limit ($\pm 1.08\text{ m}$) vectors.
   - **Compliant:** Perforated internal baffles ($\zeta = 0.44$ vs. $0.042$ unbaffled) + **Active Roll Stability Control (RSC)** engaging above $0.35g$ via engine torque cut and asymmetric outer-wheel braking.
4. **Module 3: Rollover Containment & Thermal/Vapor Heat Map (`Module3ContainmentPage`)**
   - Evaluates post-rollover containment via `Force Rollover` or crash-induced rollover.
   - **Baseline:** Hydrodynamic surge breaches non-rollover-rated P-V vents/manhole seals $\rightarrow$ rapid spill $\rightarrow$ heavier-than-air vapor cloud dispersion + ignition within $30\text{ s}$ ($\le 30\text{ s}$), rendered with a 3D **Thermal Radiation ($\text{kW/m}^2$) & Vapor ($\text{\% LEL}$) Heat Map**.
   - **Compliant:** Rollover-rated internal emergency shut-off valves snap shut upon tilt ($0\text{ L}$ spilled, $0\text{ kW/m}^2$ thermal flux).
5. **Module 4: Spatio-Temporal Exposure & GPS Geofencing (`Module4ExposurePage`)**
   - Compares **Peak Hour (8:00 PM — Ring Road)** against **Off-Peak Hazmat Window (12:00 AM – 5:00 AM — Dedicated Corridor + GPS Geofencing)** on a 3D highway corridor with $100\text{ m}$ and $300\text{ m}$ spatial risk heat map contours.

---

## Governing Physics Models

- **Elliptical Submerged-Area & Centroid Solver:** Bisection on $y_f \in [-b, b]$ solving $A(y_f) = f \cdot \pi a b$ with exact centroid $y_{c0} = -\frac{2 a b^2}{3 A(y_f)}\left(1 - (y_f/b)^2\right)^{3/2}$.
- **Damped Mechanical Pendulum Slosh Model:**
  $$\ddot{\theta}_p + 2\zeta\omega_n \dot{\theta}_p + \omega_n^2 \sin(\theta_p) = \frac{a_y}{L_p}\cos(\theta_p) + \frac{g}{L_p}\sin(\phi)\cos(\theta_p)$$
- **Rollover Criterion (Load Transfer Ratio):** $\text{LTR} = |x_{\text{CoG}}| / (T_w / 2) \ge 1.0$, where $T_w / 2 = 1.08\text{ m}$.

---

## Local Development & GitHub Pages Deployment

```bash
npm install
npm run dev
```

Production build (`base: './'` in `vite.config.ts` for GitHub Pages):

```bash
npm run build
```

Automatic deployment to GitHub Pages is configured in `.github/workflows/deploy.yml` on pushes to `main`.
