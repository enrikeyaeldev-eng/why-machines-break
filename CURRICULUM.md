# Why Machines Break — Curriculum

Nine short, memorable laws of mechanical engineering: a punchy name, a picture you can't
forget, and practice on things that are actually broken. The fix-it method is inspired by
David J. Agans' book *Debugging* (2002), without copying its structure.

Every law is one ~15-minute session in four parts:

| Part | Time | What happens |
|---|---|---|
| **Story** | 2 min | A real failure where the law did the damage (tap-through cards, one key diagram) |
| **Play** | 5 min | A Three.js sandbox: drag, rotate, load it, read live numbers and colours, 3 challenges |
| **Fix it** | 5 min | A broken 3D machine. Make it fail → look → form a hypothesis → change ONE thing → test |
| **Lock it in** | 2 min | Mnemonic, the one formula (shown visually first), 3 questions that come back later as spaced review |

Every **Fix it** uses the same simple method (watch it fail, inspect, change one thing, test
it again), and each case ends with one troubleshooting habit it teaches:

| Law | Fix-it machine | Habit the case teaches |
|---|---|---|
| 1 | Scissor car jack | Follow the force from input to load |
| 2 | Bicycle | Test where and how it fails |
| 3 | E-scooter | Look instead of guessing: follow the energy |
| 4 | Garden footbridge | Change one thing at a time |
| 5 | Conveyor drive shaft | Write down what changed and where it broke |
| 6 | Go-kart | Measure halfway to halve the search |
| 7 | Car brakes | Ask a second opinion: symptoms, not theories |
| 8 | Washing machine | Check the obvious things first |
| 9 | Car cooling system | Prove the fix with the test that failed |

Rules of the course: at most one formula per law, always after a picture; no calculus;
everything numeric is computed live in the sandbox from simple, honest models. Story cards are
written as connected explanations (cause, then effect), and every law lists its sources at the
end of the story and on the Lock it in page.

---

## Law 1 — Nothing is free
*Levers, gears and pulleys trade force for distance.*

- **Mnemonic:** "Push less, travel more."  **Icon:** a lever with a short fat arrow and a long thin one.
- **Formula:** `F × d (in) = F × d (out)` — shown as two rectangles (force × distance) that always have the same area.
- **Story — "The machine that ran forever" (Philadelphia & New York, 1812–13).** Charles Redheffer
  charged admission to see a perpetual-motion machine and asked the city for money. Inspectors
  noticed the gear teeth were worn on the *wrong side* — the "driven" gear was doing the driving.
  In New York, Robert Fulton saw the uneven motion of a hand-turned crank, pulled boards off the
  wall and found a hidden belt to a man turning a crank. No machine creates work; it only trades.
- **Play — Lever & pulley workbench.** Drag the fulcrum along a plank and push the long end down to
  lift a 120 kg engine block; switch to a block-and-tackle and choose 1–4 supporting ropes, then pull.
  Live: effort (N, ≈kg), load rise, hand travel, work in vs work out, mechanical advantage; force
  arrows scale with force, travel bars with distance.
  Challenges: lift it with < 300 N · reach a 4× advantage · compare work in/out for 3 setups.
- **Fix it — The jack that won't lift.** A scissor jack under a car; the driver can't turn the crank.
  Inspect car load, arms, screw, rust, crank, the driver's strength. Root cause: someone replaced
  the crank with a 3 cm stub. Red herrings: "the car is too heavy", rust, weak arms.
  Greasing or a finer thread helps but isn't enough; a 20 cm crank works — and the debrief shows the
  price: ~27 turns and ~34 m of hand travel to lift the car 12 cm.
- **Machine Hall:** Scissor jack (explodes into base, 4 arms, screw, trunnions, saddle, crank).

## Law 2 — Torque or speed, pick one
*Gear ratios and transmissions.*

- **Mnemonic:** "Small drives big: strong and slow. Big drives small: fast and weak."  **Icon:** a small and a big gear.
- **Formula:** `torque out = torque in × (teeth out ÷ teeth in)` — shown with two meshing gears and painted teeth.
- **Story — Bertha Benz's drive (Germany, August 1888).** The first long-distance car trip, 106 km,
  without telling her husband. She bought fuel at a pharmacy, cleared a fuel line with a hat pin and
  had a cobbler add leather to the brakes — but on hills the car simply couldn't climb, and her sons
  had to push. Her report: add a lower gear for hills.
- **Play — Gear-driven winch.** A motor with limited torque drives a winch through two gears whose
  tooth counts you drag. Lift a heavy crate (it stalls until you gear down) or a light bucket as fast
  as possible. Live: rpm and torque in/out, lifting speed, power, stall warning.
- **Fix it — The bike that can't climb.** Stuck on a 12 % hill. Bike works fine on the flat (habit: *test where and how it fails*). Root cause: track gearing (52-tooth chainring, 11-tooth cog).
  Red herrings: tyre pressure, a "heavier rider" note, brakes. Fit a 28-tooth cog: up the hill, but
  top speed on the flat drops from ~54 to ~21 km/h.
- **Machine Hall:** Two-speed gearbox (shafts, gears, selector, casing).

## Law 3 — Energy always goes somewhere
*Work, power, friction, heat, efficiency.*

- **Mnemonic:** "Energy never vanishes. Find where it went."  **Icon:** an arrow splitting into a useful arrow and a wavy heat arrow.
- **Formula:** `KE = ½ m v²` — shown as squares: double the speed, four times the energy.
- **Story — Columbia (2003).** A 0.76 kg piece of foam hit the wing at about 880 km/h (545 mph). "It's just foam" —
  but it carried about the energy of a small car hitting a wall at 24 km/h, and cracked the wing's
  leading edge. On re-entry the orbiter turns its enormous speed into heat; through the hole, the heat
  went into the wing.
- **Play — Energy coaster.** Drag a cart up a valley track and let go; watch height energy, motion
  energy and heat bars trade in real time. Friction and brake controls, mass slider, speed readout;
  brakes glow as they heat.
  Challenges: reach the far rim · find where the energy went with friction on · double the speed and
  read the energy.
- **Fix it — The scooter that lost its range.** Range dropped from 30 km to 12 km. Tools: a
  thermal camera (habit: *quit thinking and look*). The rear brake is dragging and glowing; battery
  swap and tyre inflation are red herrings. Range test shows an energy budget pie.
- **Machine Hall:** Disc brake (rotor, caliper, pads, piston, bleed nipple).

## Law 4 — Everything bends
*Stress, strain, stiffness, beams.*

- **Mnemonic:** "Nothing is rigid. Everything is a spring."  **Icon:** a bent beam under a weight.
- **Formula:** `stress = force ÷ area` — shown with the same push through a palm vs a thumbtack.
- **Story — Hyatt Regency walkways (Kansas City, 1981).** A late change replaced one long hanger rod
  with two shorter ones. That made the upper walkway's beam carry *both* walkways through one nut on a
  thin box beam. The beam bent open, the nut pulled through, and two walkways fell.
- **Play — Pull & bend lab.** *Pull:* stretch a bar in a test rig, change its thickness and
  material, watch stress colour and a stress–strain curve (springy → yield → break). *Bend:* drop a load
  on a plank, slide it, turn the plank flat vs on edge, try an I-beam; heatmap shows tension and
  compression, deflection is shown exaggerated and as numbers.
- **Fix it — The bouncy footbridge.** It sags 7 cm with three people on it. Root cause: the two beams
  were laid flat. Red herrings: thicker deck boards, a third flat beam (helps, not enough), a handrail.
  Habit: *change one thing at a time*. Turning the beams on edge makes them 16× stiffer.
- **Machine Hall:** Coil-over suspension (spring, damper, mounts).

## Law 5 — It breaks at the weakest point
*Stress concentration and fatigue.*

- **Mnemonic:** "Cracks start at corners. Round them off."  **Icon:** a chain with one cracked link.
- **Formula:** `peak stress = Kt × average stress` — shown as flow lines crowding around a hole (round hole: Kt ≈ 3).
- **Story — The de Havilland Comet (1954).** The world's first jet airliner. Two broke up in mid-air.
  A whole fuselage was pressurised again and again in a water tank until it split — from the corner
  of an opening. Every flight bent the skin a little; the corners took the worst of it. That's why
  aircraft windows are rounded.
- **Play — Stress lab.** A plate under tension with a cut-out you choose and resize: round, square,
  rounded-square, slit. Live heatmap and peak-stress number. Then "fly" thousands of cycles and watch a
  crack grow from the hottest spot.
- **Fix it — The shaft that keeps snapping.** A conveyor shaft breaks every few weeks. The audit
  trail of past failures (habit: *keep an audit trail*) shows: always at the same shoulder. Root cause:
  a sharp 90° step. Red herrings: stronger steel (helps a bit), bigger motor, bearings. Add a fillet radius.
- **Machine Hall:** Airliner window (outer pane, inner pane, seal, rounded frame, doubler).

## Law 6 — Friction is the enemy and the tool
*Bearings, brakes, bolts.*

- **Mnemonic:** "Fight it where things move. Use it where things must hold."  **Icon:** a bolt and a bearing.
- **Formula:** `friction = μ × normal force` — shown with a block, a weight and a rough/smooth slider.
- **Story — Alaska Airlines 261 (2000).** The tail's angle was set by a jackscrew — a screw that holds
  position *because of* friction. Its nut's threads were supposed to be greased regularly; they weren't
  greased enough, and friction slowly wore the threads away until they stripped.
- **Play — Slide & bolt lab.** *Slide:* tilt a ramp until a block breaks free; swap material pairs,
  add oil. *Bolt:* tighten with a wrench and see where the torque goes (mostly friction!), dry vs oiled.
- **Fix it — The slow, smelly go-kart.** Engine screams, kart crawls. Habit: *measure halfway to halve the search* —
  measure rpm at the engine, the belt and the axle to find where speed is lost. Root cause: slack
  belt slipping. Red herrings: dry axle bearing, spark plug, bigger engine.
- **Machine Hall:** Ball bearing (races, balls, cage, seals).

## Law 7 — Push a fluid, it pushes everywhere
*Hydraulics.*

- **Mnemonic:** "Squeeze it here, it pushes back everywhere — equally."  **Icon:** a drop with arrows pointing out.
- **Formula:** `pressure = force ÷ area` (the same pressure everywhere in the fluid).
- **Story — The Boston Molasses Flood (1919).** A 15 m tank of molasses burst. Liquid doesn't just
  push down — it pushes sideways on every wall, harder the deeper it is. The thin walls
  split, and a wave of molasses swept through the streets. (The tank had never been properly tested.)
- **Play — Hydraulic lift.** Two connected cylinders; drag their sizes, push the small piston and lift
  a car. Pressure gauge and arrows on every wall; the small piston must travel far (Law 1 again).
  Add an air bubble and feel the pedal go spongy.
- **Fix it — The spongy brake pedal.** The pedal sinks and the car stops late. Habit: *ask a second
  opinion, with symptoms, not theories* — an old mechanic's question unlocks the clue (the hose was replaced last week). Root cause:
  air in the line; bleed it. Red herrings: new pads, top up fluid, bigger discs.
- **Machine Hall:** Hydraulic bottle jack (pump, ram, check valves, release valve, reservoir).

## Law 8 — Spinning things fight change
*Inertia, flywheels, balance, resonance.*

- **Mnemonic:** "Spin resists change. Push in rhythm and it grows."  **Icon:** a flywheel with a curved arrow.
- **Formula:** `I = m × r²` — shown as a ring vs a disc of the same mass.
- **Story — Tacoma Narrows Bridge (1940).** A slender bridge that twisted in a steady wind. Each twist
  let the wind push it a little harder at just the right moment, until the deck tore apart. Not a
  singer breaking a glass — the bridge fed its own motion.
- **Play — Rotor on a springy stand.** Spin a wheel up and down, stick an off-centre weight on it,
  watch the stand shake and peak at one speed (resonance); balance it with a counterweight; slide
  masses in and out to change how hard it is to spin up and how long it coasts.
- **Fix it — The walking washing machine.** A brand-new machine shakes and walks across the floor
  at full spin. Habit: *check the obvious things first* — the transport bolts are still in. Red herrings: new dampers,
  levelling the feet, a slightly unbalanced load.
- **Machine Hall:** Flywheel and clutch (flywheel, friction disc, pressure plate, release bearing).

## Law 9 — Heat moves and grows things
*Expansion, cooling, the four-stroke engine.*

- **Mnemonic:** "Hot grows, cold shrinks, and heat flows downhill."  **Icon:** a thermometer next to a growing bar.
- **Formula:** `ΔL = α × L × ΔT` — shown as a rail growing between two walls.
- **Story — Challenger (1986).** The coldest launch ever. The booster joints relied on rubber
  O-rings springing back to seal. Cold rubber is slow and stiff; hot gas got past in the first second.
  At the hearing, Richard Feynman dropped a piece of O-ring in ice water and showed it didn't spring back.
- **Play — Heat lab.** *Expand:* heat and cool a rail between two walls, pick the gap, watch it buckle
  if you guess wrong; a bimetal strip curls. *Engine:* a cut-away four-stroke you can crank by hand or
  run in slow motion — intake, squeeze, bang, blow — with temperature and pressure live.
- **Fix it — The car that overheats in traffic.** Fine on the motorway, boils in town. Habit: *prove the
  fix with the test that failed* — topping up coolant seems to help on the motorway test, but the
  traffic test proves it's not fixed. Root cause: the radiator fan doesn't run (blown fuse).
- **Machine Hall:** Single-cylinder four-stroke engine (head, valves, cam, piston, rod, crank) — runs and explodes.

---

## Capstone — The car with nine complaints
Unlocked after all nine laws. Dani (a made-up customer) has just bought a used hatchback, and it came
with a job card of nine complaints, one per law. Dani and the car are invented; each fault is a common
real one:

| # | Complaint | Law | What is really wrong |
|---|---|---|---|
| 1 | Shakes at 100 km/h | 8 | The front-left wheel lost a 45 g balance weight; near 100 km/h its tug matches the rhythm the front suspension likes to shake at (resonance) |
| 2 | Flat battery after two nights | 3 | A broken boot-light switch keeps a bulb on: 0.87 A drains the 45 Ah battery |
| 3 | Handbrake won't hold on a hill | 1 | The cable has stretched: the lever hits its top at 11 clicks before the brakes are firm |
| 4 | Runs hot everywhere | 9 | The thermostat is stuck shut: hot engine, cool top hose |
| 5 | Sits low at the back | 4 | Rear springs from the lighter three-door model, 40 % softer |
| 6 | Clunk when braking | 6 | Wheel bolts never torqued after a tyre change, so there is no clamping friction |
| 7 | Lazy uphill, slow speedometer | 2 | Off-road tyres 12 % taller: less push at the road, and the speedometer reads low |
| 8 | Brake pedal sinks | 7 | A rear brake hose weeps fluid, so the pressure leaks away |
| 9 | Rattle that keeps coming back | 5 | The exhaust bracket cracks at a sharp inside corner; welding it keeps the corner |

For each complaint: watch it happen in a test, pick the law that explains it, inspect parts (tap them
on the car, with x-ray views), change one thing, and test again. A change that doesn't help is put back.
Fixing all nine unlocks the whole car in the Machine Hall: it explodes into its systems, and each part
says which law it obeys. The job card lists the sources for the numbers.

## Machine Hall
Each completed law unlocks a machine you can orbit, run, explode into parts with a slider and tap part
by part to see which law it obeys. Capstone unlocks the full car.

## Spaced review
Each law's three questions enter a Leitner schedule. Before every new session a short warm-up asks the
questions that are due (by sessions completed and by days), and a Review screen shows everything due.

## Tech
Static Vite + TypeScript + Three.js app, hash routing, lazy-loaded 3D per law, one shared WebGL
renderer, render-on-demand, capped pixel ratio, no shadows (fake contact shadows), HTML labels.
Installable PWA with full offline precache. Progress in `localStorage`. English / Español toggle.
