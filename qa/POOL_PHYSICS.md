# Eight-ball precision pass

The game uses a level planar cloth, a 100:50 inch scale and 2.25-inch balls.
Finite cushion-nose segments correspond to the actual table mesh, with recessed
throats and tapered jaw facings. Sliding and rolling friction, equal-mass
impacts, tangential cushion friction and per-ball spin are integrated at 240 Hz.
The guide copies the current ball state and runs the same deterministic tick
function through the cue ball's first contact and the struck object's next
contact; it does not modify a live shot or guarantee a later outcome.

Equipment dimensions reference [WPA equipment specifications](https://wpapool.com/wp-content/uploads/2024/01/RECOMMENDED-EQUIPMENT-SPECIFICATIONS.pdf).
Cushion friction and spin are informed by [Mathavan, Jackson and Parkin,
A theoretical analysis of billiard ball dynamics under cushion impacts (2010)](https://doi.org/10.1243/09544062JMES1964).
These are physically motivated planar approximations with tuned game constants,
not a calibrated tournament simulator. Airborne jump/massé, deformable rubber,
full 3D spin and measured cloth conditions are not simulated. The selected
house rule is call pocket on the final black eight only.

Run the standalone geometry and solver tests with:
`node qa/pool-solver-qa.cjs`.
Run the actual controls, camera, spin, guide, and full-game tests with jsdom.
A public release remains contingent on owner visual/play approval.
