#!/bin/sh
# Screenshot every drawing view and page into .shots/ so changes can be checked by eye.
# Needs the dev server running: npm run dev
set -e
URL="${URL:-http://localhost:5173}"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
mkdir -p .shots
shot() { # name, hash, window size
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size="$3" \
    --virtual-time-budget=4000 --screenshot=".shots/$1.png" "$URL/#$2" >/dev/null 2>&1
  echo ".shots/$1.png"
}
# The 3D page is WebGL, which --screenshot captures unreliably, so it goes through DevTools.
node scripts/shot3d.mjs \
  b-strip=build/strip/aisle b-layout=build/layout/top b-postholes=build/post-holes/under b-floor=build/floor-insulate/aisle \
  b-rivnuts=build/rivnuts/side b-wires=build/wires/side b-plumbing=build/plumbing/side b-check=build/rough-check/aisle \
  b-panels=build/wall-panels/aisle b-posts=build/posts/aisle b-posts-under=build/posts/under b-lift=build/lift/aisle b-slab=build/slab/rear
# The bench holes step of the family build (cargo van): four bolts through the floor, seen from underneath
SIZE=1400x1000 node scripts/shot3d.mjs b-benchholes=build/bench-holes/under
# Family build with painted walls and ceiling, at the wall-finish step (shows once `finishes` survives loading, FS-07)
SEED=scripts/shots-finish.json SIZE=1400x1000 node scripts/shot3d.mjs b-wallfinish=build/wall-finish/aisle
# Family build at the solar panels step: the panels and rack overhang the shell, so the dashed outline carries on under them
SEED=scripts/shots-builds.json SIZE=1400x1000 node scripts/shot3d.mjs b-solar-family=build/solar-panels/top
SEED=scripts/shots-builds.json SIZE=390x844 node scripts/shot3d.mjs b-solar-family-phone=build/solar-panels/top
# Family build with the 120V water heater under the galley sink (its own seed: the other seeds have no water heater), at the hot-water step
SEED=scripts/shots-hotwater.json SIZE=1400x1000 node scripts/shot3d.mjs b-hotwater=build/hot-water/aisle
SEED=scripts/shots-hotwater.json SIZE=390x844 node scripts/shot3d.mjs b-hotwater-phone=build/hot-water/aisle
shot side drawings/side 1600,1000
shot side-raised drawings/side/raised 1600,1000
shot rear drawings/rear 1600,1000
shot plan drawings/plan 1600,1000
shot corner drawings/corner 1600,1000
shot floor drawings/floor 1600,1000
shot cutlist cutlist 1400,1300
# The Wiring page of the family build (the default build is the family sample)
shot wiring wiring 1400,1600
shot budget budget 1400,1300
# Budget of the family build with purchases: one full, one partial, one other option, one extra
SEED=scripts/shots-purchases.json SIZE=1400x1300 node scripts/shot3d.mjs budget-purchases=budget
shot sources sources 1400,1800
shot about about 1400,1000
shot setup setup 1400,2400
# Setup with three saved builds and "My builds, share and save" open, at desktop and phone width
SEED=scripts/shots-builds.json SIZE=1400x1600 node scripts/shot3d.mjs setup-builds=setup
SEED=scripts/shots-builds.json SIZE=390x2000 node scripts/shot3d.mjs setup-builds-phone=setup
# Setup map, Rear doors tab, for each under-bed option (one seed each: the same three builds, a different one active)
for u in slab-drawers drawer-bank open-garage; do
  SEED="scripts/shots-underbed-$u.json" SIZE=1400x1600 node scripts/shot3d.mjs "setup-rear-$u=setup!click:#lm-tab-rear"
done
# Setup with "Colours and finishes" open on a build with finishes set, at desktop width
SEED=scripts/shots-finish.json SIZE=1400x1600 node scripts/shot3d.mjs 'setup-finishes=setup!click:#fold-finishes .fold-head button'
# Compare builds with three builds (family, couple, family with the bathroom by the bench): three columns and three floor plans
SEED=scripts/shots-compare.json SIZE=1400x1600 node scripts/shot3d.mjs compare=compare
# Compare builds, Colours and finishes: the family build with navy fronts and a factory van paint against the plain one
SEED=scripts/shots-compare-finish.json SIZE=1400x1600 node scripts/shot3d.mjs compare-finish=compare
# Every page at phone width. Headless --screenshot lays a narrow window out wider than it is; DevTools
# emulates a real phone. shot3d.mjs prints OVERFLOW and exits non-zero for a page that scrolls sideways;
# that is kept until the end so the shots above are still taken.
status=0
SIZE=390x844 node scripts/shot3d.mjs \
  build-strip-phone=build/strip/aisle build-posts-phone=build/posts/aisle setup-phone=setup \
  drawings-phone=drawings/side drawings-rear-phone=drawings/rear drawings-plan-phone=drawings/plan \
  drawings-corner-phone=drawings/corner drawings-floor-phone=drawings/floor cutlist-phone=cutlist budget-phone=budget tools-phone=tools parts-phone=parts \
  wiring-phone=wiring sources-phone=sources about-phone=about || status=1
SIZE=390x844 node scripts/shot3d.mjs b-benchholes-phone=build/bench-holes/under || status=1
# A build with a 120V air conditioner and an inverter-charger: shore power in Charging and a 120 V section
SEED=scripts/shots-shore.json SIZE=390x1600 node scripts/shot3d.mjs wiring-shore-phone=wiring || status=1
# A build on a portable power station: no battery bank, so a different drawing at 390 px
SEED=scripts/shots-station.json SIZE=390x1600 node scripts/shot3d.mjs wiring-station-phone=wiring || status=1
# Budget with purchases, and with the Bought form open on the first line (Save must show, no sideways scroll)
SEED=scripts/shots-purchases.json SIZE=390x1600 node scripts/shot3d.mjs budget-purchases-phone=budget || status=1
SEED=scripts/shots-purchases.json SIZE=390x844 node scripts/shot3d.mjs 'budget-form-phone=budget!click:button.boughtbtn' || status=1
# Compare builds at phone width: the whole view (no sideways scroll, values readable), then scrolled to the first fold so the header with the A/B/C letters and selects shows it stays at the top
SEED=scripts/shots-compare.json SIZE=390x1800 node scripts/shot3d.mjs compare-phone=compare || status=1
SEED=scripts/shots-compare.json SIZE=390x844 node scripts/shot3d.mjs 'compare-scrolled-phone=compare!click:.cmp-fold' || status=1
# The same at phone width with the Colours and finishes fold open: both swatches readable, no sideways scroll
SEED=scripts/shots-compare-finish.json SIZE=390x844 node scripts/shot3d.mjs 'compare-finish-phone=compare!click:.cmp-sec-finishes .cmp-fold' || status=1
# Setup with "Colours and finishes" open at phone width: every group readable, 44 px swatches, no sideways scroll
SEED=scripts/shots-finish.json SIZE=390x2000 node scripts/shot3d.mjs 'setup-finishes-phone=setup!click:#fold-finishes .fold-head button' || status=1
# Setup map, Rear doors tab, at phone width: the floor plan is folded, so open it first (;), then the tab. 44 px tabs, no sideways scroll
for u in slab-drawers drawer-bank open-garage; do
  SEED="scripts/shots-underbed-$u.json" SIZE=390x1400 node scripts/shot3d.mjs "setup-rear-$u-phone=setup!click:.map-head button;#lm-tab-rear" || status=1
done
exit $status
