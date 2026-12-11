/* My Race Tracker — Car-Specific Adjustment Guide v3.0.0 */
(function () {
  'use strict';

  var VERSION = '3.0.0';
  var MAP_KEY = 'my-race-tracker-guide-type-by-car-v1';

  function step(change, amount, expected) {
    return { change: change, amount: amount, expected: expected };
  }

  function plan(label, symptom, first, next, verify, note) {
    return { label: label, symptom: symptom, first: first, next: next, verify: verify, note: note || '' };
  }

  var problems = [
    ['tightEntry', 'Tight on entry'],
    ['looseEntry', 'Loose on entry'],
    ['tightCenter', 'Tight in the center'],
    ['looseCenter', 'Loose in the center'],
    ['tightExit', 'Tight on exit'],
    ['looseExit', 'Loose on exit'],
    ['noForwardBite', 'No forward bite'],
    ['noSideBite', 'No side bite'],
    ['wheelspin', 'Excessive wheelspin'],
    ['roughBounce', 'Bounces / loses contact on rough track']
  ];

  var guides = {
    grt3link: {
      label: 'GRT 3-Link — Lift Bar',
      note: '<strong>Your lift-bar shock is non-adjustable.</strong> This guide never tells you to turn shock clicks. Inspect travel, temperature, leakage, shaft condition, bushings, and mounting freedom. If damping is wrong or the shock is damaged, use an approved replacement/revalve and record its valving. Keep both straight lower links square and free before moving holes.',
      plans: {
        tightEntry: plan('Tight on entry', 'Front tires slide or the car will not point while decelerating or braking.',
          step('Move brake bias rearward only if the rear tires remain stable.', '1 percentage point.', 'Adds rear braking contribution and may help rotation.'),
          step('Raise the J-bar at the pinion OR lower it at the frame.', '1/2 inch at one end; do not move both ends in the same test.', 'GRT lists these directions to free entry. Re-center the axle after the move.'),
          step('Compare entry before throttle pickup; inspect rear lockup and axle position.', 'Keep only if entry improves with no rear lockup or new center looseness.', 'A clean entry with repeatable rear stability.'),
          'If the problem exists only after throttle pickup, use the Tight on exit plan instead.'),
        looseEntry: plan('Loose on entry', 'Rear steps out while decelerating, braking, or first turning in.',
          step('Move brake bias forward.', '1 percentage point.', 'Reduces rear lockup and stabilizes deceleration.'),
          step('Lower the J-bar at the pinion OR raise it at the frame.', '1/2 inch at one end.', 'GRT lists these directions to tighten entry.'),
          step('Check rear brake temperature, lower-link bind, and RR shock location/travel.', 'Keep only if the rear stays behind the car without creating a center push.', 'Stable braking and turn-in with no rear hop.'),
          'Do not mask a dragging rear brake, bent link, or rear-steer problem with setup changes.'),
        tightCenter: plan('Tight in the center', 'Car takes a set but pushes at maintenance throttle.',
          step('Increase rear stagger.', '1/4 inch rollout difference.', 'Helps the car rotate at steady-state cornering.'),
          step('Raise the J-bar at the pinion OR lower it at the frame.', '1/2 inch at one end.', 'GRT lists these directions to free the center.'),
          step('Recheck hot stagger, axle centering, and crossweight.', 'Keep only if center rotation improves without making exit loose.', 'Less steering angle at the same line and speed.'),
          'Measure stagger hot; tire growth can change the actual race value.'),
        looseCenter: plan('Loose in the center', 'Rear slides after the chassis takes a set, before hard throttle.',
          step('Reduce rear stagger.', '1/4 inch rollout difference.', 'Calms center rotation.'),
          step('Lower the J-bar at the pinion OR raise it at the frame.', '1/2 inch at one end.', 'GRT lists these directions to tighten the center.'),
          step('Inspect rear tire temperatures and confirm both lower links move without bind.', 'Keep only if center stability improves without an entry push.', 'Rear follows the front through the middle.'),
          'Do not change crossweight and J-bar in the same test.'),
        tightExit: plan('Tight on exit', 'Car pushes when throttle is applied and will not finish the corner.',
          step('Increase rear stagger.', '1/4 inch.', 'Adds rotation under power.'),
          step('Reduce diagonal crossweight.', '10 lb of RF+LR cross or about 0.2 percentage point, whichever is smaller.', 'Frees the chassis under throttle.'),
          step('Measure lift-bar travel and verify the non-adjustable shock is not topping, bottoming, hot, or leaking.', 'Keep only if exit rotates without losing drive.', 'Cleaner wheel unwind with equal or better acceleration.'),
          'If the lift-bar shock has a travel problem, repair that before changing spring preload.'),
        looseExit: plan('Loose on exit', 'Rear steps out as power is applied.',
          step('Reduce rear stagger.', '1/4 inch.', 'Reduces power-on rotation.'),
          step('Increase diagonal crossweight.', '10 lb of RF+LR cross or about 0.2 percentage point.', 'Adds power-on stability.'),
          step('Check lift-bar spring seating/preload, shock travel, and link bind.', 'Keep only if the car accepts throttle sooner with no new center push.', 'Earlier, smoother throttle pickup.'),
          'Because the lift-bar shock is non-adjustable, replace/revalve only after travel and mechanical checks confirm a damping issue.'),
        noForwardBite: plan('No forward bite', 'Engine accelerates but the car does not drive off the corner.',
          step('Reduce rear stagger.', '1/4 inch.', 'Reduces tire-speed difference and can improve straight-ahead drive.'),
          step('Add lift-bar spring preload only when the adjuster, travel, and manufacturer range allow it.', 'One marked adjuster increment or 1/8 inch maximum for the first test.', 'Changes how quickly torque loads the rear tires.'),
          step('Zip-tie the lift-bar shock shaft, inspect temperature/leaks, and measure remaining compression and extension travel.', 'Keep only if wheelspin drops and the shock still has travel both directions.', 'Better acceleration without hop or binding.'),
          'No click adjustment is available on this shock. Use an approved different-valve shock only as a documented component change.'),
        noSideBite: plan('No side bite', 'Rear will not stay planted laterally through the corner, even before hard throttle.',
          step('Lower the complete J-bar while preserving its split/angle.', '1/2 inch at both ends; re-center the rear axle.', 'Lowers rear roll-center height and is a controlled side-bite test.'),
          step('Reduce rear stagger.', '1/4 inch.', 'Calms lateral rotation and reduces how hard the rear is asked to slide.'),
          step('Inspect sidewall condition, hot pressures, rear-end lateral movement, lower-link bind, and shock travel.', 'Keep only if the car holds the line without becoming tight on entry.', 'More lateral grip with predictable rotation.'),
          'Make the J-bar move only if driveshaft, frame, tire, and suspension clearances remain safe through full travel.'),
        wheelspin: plan('Excessive wheelspin', 'Rear tires break loose abruptly under throttle.',
          step('Reduce throttle-on rear stagger.', '1/4 inch.', 'Lowers the speed difference between rear tires.'),
          step('Reduce lift-bar spring preload if the car hits the tires too aggressively.', 'One marked increment or 1/8 inch maximum.', 'Softens the initial torque application.'),
          step('Measure shock travel and compare LR/RR hot pressures and tire temperatures.', 'Keep only if the car accelerates harder without lazy response or shock bottoming.', 'Longer hookup and less abrupt spin.'),
          'A glazed tire, bent shock shaft, or binding lift bar must be fixed before tuning.'),
        roughBounce: plan('Bounces / loses contact on rough track', 'Rear skips, hops, or repeatedly unloads over holes and ruts.',
          step('Restore suspension travel.', 'Raise ride height or remove preload only by the smallest legal amount needed to regain at least the manufacturer-required travel.', 'Prevents topping/bottoming from launching the tire.'),
          step('Inspect or replace the non-adjustable lift-bar shock with the same approved part if damaged or faded.', 'No click change; component service/replacement only.', 'Restores repeatable damping.'),
          step('Check spring seating, bump stops, limiters, link bind, and fastener torque.', 'Keep only if tires stay in contact and the car does not roll excessively.', 'One controlled movement instead of repeated bouncing.'),
          'Do not use more spring preload to cover up a bottoming or damaged-shock problem.')
      }
    },

    metric: {
      label: 'Metric Chassis — Factory Stock',
      note: '<strong>Factory-stock rule:</strong> keep stock pickup points, triangulated rear links, and legal spring/shock locations unless your rulebook clearly allows a change. Start with pressure, stagger, brake balance, crossweight, legal spring spacers, and component condition. Replace soft or torn control-arm bushings before tuning around bind.',
      plans: {
        tightEntry: plan('Tight on entry', 'Front washes out while braking or coasting into the turn.',
          step('Move brake bias rearward if adjustable and legal.', '1 percentage point.', 'Helps rotation under braking.'),
          step('Reduce RF+LR crossweight.', '10 lb or 0.2 percentage point.', 'Frees entry without changing stock rear geometry.'),
          step('Check front toe, RF tire rollover, sway-bar bind, and rear brake lockup.', 'Keep only if turn-in improves with stable braking.', 'Less steering input and no rear lock.'),
          'If brake bias is not adjustable, skip directly to the crossweight test.'),
        looseEntry: plan('Loose on entry', 'Rear rotates too quickly before throttle.',
          step('Move brake bias forward if adjustable and legal.', '1 percentage point.', 'Stabilizes deceleration.'),
          step('Increase RF+LR crossweight.', '10 lb or 0.2 percentage point.', 'Tightens entry.'),
          step('Inspect rear bushings, axle alignment, rear brakes, and loose shocks.', 'Keep only if entry stabilizes without a center push.', 'Rear tracks the front into the corner.'),
          'A stock rubber bushing can steer the rear if torn or preloaded.'),
        tightCenter: plan('Tight in the center', 'Front slides after the car takes a set.',
          step('Increase rear stagger.', '1/4 inch.', 'Helps the stock chassis rotate.'),
          step('Reduce RF+LR crossweight.', '10 lb or 0.2 percentage point.', 'Frees steady-state balance.'),
          step('Read hot tire temperatures and verify the front sway bar is not bound.', 'Keep only if center steering angle drops without loose exit.', 'Car holds a smaller radius at the same throttle.'),
          'Use legal wheel/tire combinations; do not create stagger with an unsafe pressure.'),
        looseCenter: plan('Loose in the center', 'Rear slides at maintenance throttle.',
          step('Reduce rear stagger.', '1/4 inch.', 'Calms center rotation.'),
          step('Increase RF+LR crossweight.', '10 lb or 0.2 percentage point.', 'Adds middle stability.'),
          step('Check rear toe/alignment, bushing condition, and hot pressures.', 'Keep only if rear grip improves without an entry push.', 'Predictable center balance.'),
          'Repair rear-steer from damaged factory parts before scaling around it.'),
        tightExit: plan('Tight on exit', 'Front pushes as throttle is added.',
          step('Increase rear stagger.', '1/4 inch.', 'Helps power-on rotation.'),
          step('Reduce RF+LR crossweight.', '10 lb or 0.2 percentage point.', 'Frees the car under power.'),
          step('Check rear spring seating and confirm the differential is not binding.', 'Keep only if wheel unwind improves with equal drive.', 'Car finishes the corner without scrubbing the front.'),
          'Do not use tire pressure below the tire maker or track minimum.'),
        looseExit: plan('Loose on exit', 'Rear steps out when throttle is applied.',
          step('Reduce rear stagger.', '1/4 inch.', 'Reduces power-on rotation.'),
          step('Increase RF+LR crossweight.', '10 lb or 0.2 percentage point.', 'Adds exit stability.'),
          step('Inspect rear shocks, spring seats, bushings, and axle alignment.', 'Keep only if throttle pickup improves without center tightness.', 'Earlier throttle with the rear staying under the car.'),
          'A weak RR shock or collapsed spring can look like a crossweight problem.'),
        noForwardBite: plan('No forward bite', 'Rear tires spin but acceleration is weak.',
          step('Reduce rear stagger.', '1/4 inch.', 'Improves straight-ahead drive.'),
          step('Add rear percentage with legal ballast placement.', 'Move 10–20 lb rearward, staying within all minimum-weight and mounting rules.', 'Adds static load to the drive tires.'),
          step('Check differential operation, rear shock condition, bushing bind, and hot pressures.', 'Keep only if lap drive improves without loose entry.', 'Less spin and stronger acceleration.'),
          'Use welded/locked differential changes only if explicitly legal and professionally prepared.'),
        noSideBite: plan('No side bite', 'Rear slides laterally through the center regardless of throttle.',
          step('Reduce RR hot pressure.', '1 psi, but never below tire/track minimum.', 'Increases the RR contact patch as a controlled test.'),
          step('Reduce rear stagger.', '1/4 inch.', 'Lowers lateral rotation demand.'),
          step('Inspect all four rear control-arm bushings, spring seating, lateral axle location, and wheel bearings.', 'Keep only if the rear holds the line without creating a push.', 'More lateral grip and repeatable yaw.'),
          'Do not relocate stock rear pickup points on a factory-stock car.'),
        wheelspin: plan('Excessive wheelspin', 'Rear tires spin abruptly on throttle.',
          step('Reduce rear stagger.', '1/4 inch.', 'Reduces rear tire speed split.'),
          step('Reduce LR pressure or RR pressure based on temperature/rollover evidence.', '1 psi on one tire only, within legal safe range.', 'Tests contact-patch grip without multiple changes.'),
          step('Check differential, rear shocks, spring seats, and throttle linkage.', 'Keep only if acceleration improves and tire rollover remains correct.', 'Smoother hookup with no sidewall abuse.'),
          'Use tire temperatures and sidewall marks to choose which rear pressure to change.'),
        roughBounce: plan('Bounces / loses contact on rough track', 'Stock chassis skips or pounds the stops over ruts.',
          step('Restore legal ride height and travel.', 'Remove the smallest spacer change or add 1/4 inch ride height needed to stop bottoming.', 'Keeps the suspension in its working range.'),
          step('Replace weak, leaking, or bent shocks with matched legal parts.', 'Matched pair on the affected axle when rules and budget allow.', 'Restores balanced damping.'),
          step('Inspect springs, seats, bump stops, sway-bar links, and wheel bearings.', 'Keep only if the tire follows the track without excess roll.', 'Controlled body motion and sustained contact.'),
          'Do not stiffen springs until travel and shock condition are verified.')
      }
    },

    fourlink: {
      label: '4-Link Dirt Late Model',
      note: '<strong>4-link rule:</strong> record all four bar angles, hole locations, J-bar heights, pinion angle, limiter/chain length, and shock travel before touching a bracket. Move one bar one hole at a time. Recheck birdcage indexing, driveshaft clearance, brake-line slack, and full-travel bind after every geometry change.',
      plans: {
        tightEntry: plan('Tight on entry', 'Car will not rotate while braking or coasting.',
          step('Move brake bias rearward if rear braking remains stable.', '1 percentage point.', 'Helps entry rotation.'),
          step('Raise one lower rear bar at the frame.', 'One hole on the side recommended by the chassis setup sheet; start with the smallest available angle change.', 'Adds rear-steer/geometry effect that can free entry.'),
          step('Recheck pinion angle, birdcage index, and rear steer through travel.', 'Keep only if entry improves without brake hop or unstable rear steer.', 'Cleaner turn-in with repeatable bar travel.'),
          'Use the chassis builder baseline to choose LR versus RR; bar-side effects vary with bracket layout.'),
        looseEntry: plan('Loose on entry', 'Rear comes around before throttle.',
          step('Move brake bias forward.', '1 percentage point.', 'Reduces rear lock and yaw.'),
          step('Lower one lower rear bar at the frame.', 'One hole on the builder-recommended side.', 'Reduces the geometry effect that is freeing entry.'),
          step('Inspect rear steer, birdcage bind, brake floaters, and shock travel.', 'Keep only if entry stabilizes without center push.', 'Rear follows the front under deceleration.'),
          'A bound birdcage or brake floater must be repaired, not tuned around.'),
        tightCenter: plan('Tight in the center', 'Front pushes after chassis set.',
          step('Increase rear stagger.', '1/4 inch.', 'Adds center rotation.'),
          step('Raise J-bar at pinion OR lower it at frame.', '1/2 inch at one end.', 'Frees the center according to the GRT adjustment direction.'),
          step('Check rear steer at ride height and at simulated roll.', 'Keep only if center rotation improves without loose exit.', 'Less front scrub with controlled rear steer.'),
          'Do not combine a bar-hole move and J-bar move in the same run.'),
        looseCenter: plan('Loose in the center', 'Rear slides once the car is set.',
          step('Reduce rear stagger.', '1/4 inch.', 'Calms center rotation.'),
          step('Lower J-bar at pinion OR raise it at frame.', '1/2 inch at one end.', 'Tightens the center according to the GRT adjustment direction.'),
          step('Inspect birdcage indexing, lateral axle movement, and hot tire balance.', 'Keep only if stability improves without tight entry.', 'Rear stays connected through the middle.'),
          'Re-center the axle whenever J-bar length or height changes its lateral position.'),
        tightExit: plan('Tight on exit', 'Car will not rotate under power.',
          step('Increase rear stagger.', '1/4 inch.', 'Helps power-on rotation.'),
          step('Lower the LR upper bar at the frame.', 'One hole.', 'Reduces LR indexing/drive effect and can free exit.'),
          step('Measure LR drop, limiter engagement, and shock travel.', 'Keep only if exit frees up without losing forward bite.', 'More wheel unwind with comparable acceleration.'),
          'One-hole moves can be large; return to baseline if the car loses drive.'),
        looseExit: plan('Loose on exit', 'Rear steps out as power is applied.',
          step('Reduce rear stagger.', '1/4 inch.', 'Reduces power-on rotation.'),
          step('Raise the LR upper bar at the frame.', 'One hole.', 'Adds anti-squat/indexing effect for a drive test.'),
          step('Check LR drop limiter, driveshaft clearance, pinion angle, and shock travel.', 'Keep only if drive improves without violent hike or wheelstand.', 'Earlier throttle with controlled LR rise.'),
          'Do not increase LR bar angle beyond the chassis builder limit.'),
        noForwardBite: plan('No forward bite', 'Car spins without driving ahead.',
          step('Raise the LR upper bar at the frame.', 'One hole.', 'Adds anti-squat and can load the LR tire sooner.'),
          step('Lengthen LR drop travel only if the shock, driveshaft, spring, and brake line have safe reserve.', '1/4 inch at the limiter/chain.', 'Allows more hike and dynamic loading.'),
          step('Measure LR shock travel, pinion angle through travel, and tire temperatures.', 'Keep only if acceleration improves without wheelstand, bind, or loose center.', 'More drive with controlled hike.'),
          'If the LR already hikes violently, use the Wheelspin plan instead of adding more angle.'),
        noSideBite: plan('No side bite', 'Rear will not hold laterally through center.',
          step('Lower the entire J-bar while maintaining its angle/split.', '1/2 inch at both ends; re-center axle.', 'Lowers the rear roll center as a side-bite test.'),
          step('Reduce LR bar hike aggressiveness if the car stands up and slides.', 'Lower LR upper bar one hole OR shorten drop 1/4 inch; choose one.', 'Keeps the tire loaded laterally instead of over-indexing.'),
          step('Inspect birdcage bind, lateral axle travel, tire sidewalls, and shock travel.', 'Keep only if lateral grip improves without tight entry.', 'Rear holds the groove with smoother roll.'),
          'Confirm J-bar and driveshaft clearance at full bump and full droop.'),
        wheelspin: plan('Excessive wheelspin', 'Car hits the rear tires hard and spins.',
          step('Lower the LR upper bar at the frame.', 'One hole.', 'Softens anti-squat/indexing application.'),
          step('Shorten LR drop travel.', '1/4 inch.', 'Limits hike and can smooth tire loading.'),
          step('Check shock travel, limiter impact marks, pinion angle, and tire temperatures.', 'Keep only if hookup lasts longer without becoming lazy.', 'Smoother acceleration and less abrupt tire hit.'),
          'If the car never hikes, do not shorten travel; diagnose shock/spring or bind first.'),
        roughBounce: plan('Bounces / loses contact on rough track', 'Car hikes, tops out, bottoms, or skips over rough sections.',
          step('Reduce aggressive LR hike.', 'Lower LR upper bar one hole OR shorten LR drop 1/4 inch.', 'Keeps the suspension from topping out violently.'),
          step('Soften shock compression only if the shock is adjustable and travel data shows it is too harsh.', 'One click or one numbered step.', 'Lets the tire follow the track.'),
          step('Inspect limiter, chain, bump stops, birdcages, springs, shock shafts, and full-travel bind.', 'Keep only if contact improves with no bottoming.', 'Controlled travel over repeated bumps.'),
          'Never add shock clicks without knowing whether the adjuster changes compression, rebound, or both.')
      }
    },

    crownvic: {
      label: 'Crown Vic — Factory Stock',
      note: '<strong>Crown Vic factory-stock rule:</strong> retain legal OEM suspension geometry and Watts-link/trailing-arm locations. Tune with legal pressures, stagger, alignment, crossweight or spring shims if allowed, matched stock-location shocks/springs, and brake balance if legal. The heavy chassis needs travel and heat control; never use unsafe tire pressure to create grip.',
      plans: {
        tightEntry: plan('Tight on entry', 'Heavy front end slides while braking or coasting.',
          step('Move brake bias rearward if an adjustable control is legal and the rear stays stable.', '1 percentage point.', 'Reduces front brake demand and helps rotation.'),
          step('Reduce RF+LR crossweight.', '10–15 lb or about 0.2 percentage point.', 'Frees entry.'),
          step('Check front toe, RF rollover, brake temperatures, sway-bar bushings, and front shock travel.', 'Keep only if turn-in improves without rear lock.', 'Earlier rotation with stable braking.'),
          'Stock brake heat or a dragging caliper can create a false handling problem.'),
        looseEntry: plan('Loose on entry', 'Rear rotates too quickly under braking.',
          step('Move brake bias forward if adjustable and legal.', '1 percentage point.', 'Stabilizes braking.'),
          step('Increase RF+LR crossweight.', '10–15 lb or about 0.2 percentage point.', 'Tightens entry.'),
          step('Inspect rear brakes, Watts-link bushings, trailing-arm bushings, and rear toe/alignment.', 'Keep only if entry stabilizes without a center push.', 'Rear stays aligned under deceleration.'),
          'Do not tune around worn rear axle-location bushings.'),
        tightCenter: plan('Tight in the center', 'Front tires scrub after the body takes a set.',
          step('Increase rear stagger.', '1/4 inch.', 'Helps the long-wheelbase car rotate.'),
          step('Reduce RF+LR crossweight.', '10–15 lb or about 0.2 percentage point.', 'Frees middle balance.'),
          step('Check front tire heat, sway-bar bind, ride height, and shock travel.', 'Keep only if steering angle drops without loose exit.', 'Smaller radius with less front scrub.'),
          'Use rollout-matched legal tires rather than extreme pressure differences.'),
        looseCenter: plan('Loose in the center', 'Rear slides laterally at maintenance throttle.',
          step('Reduce rear stagger.', '1/4 inch.', 'Calms center rotation.'),
          step('Increase RF+LR crossweight.', '10–15 lb or about 0.2 percentage point.', 'Adds stability.'),
          step('Inspect Watts-link center pivot, rear bushings, wheel bearings, and hot pressures.', 'Keep only if rear grip improves without tight entry.', 'Stable rear tracking through center.'),
          'Any play in the Watts link can feel exactly like missing side bite.'),
        tightExit: plan('Tight on exit', 'Front pushes as torque comes in.',
          step('Increase rear stagger.', '1/4 inch.', 'Helps power-on rotation.'),
          step('Reduce RF+LR crossweight.', '10–15 lb or about 0.2 percentage point.', 'Frees exit.'),
          step('Check differential action, rear spring seating, and front tire temperature.', 'Keep only if the car unwinds the wheel with no loss of drive.', 'Cleaner exit and less front scrub.'),
          'A differential problem can make the car push under throttle.'),
        looseExit: plan('Loose on exit', 'Rear steps out when throttle is applied.',
          step('Reduce rear stagger.', '1/4 inch.', 'Reduces power-on rotation.'),
          step('Increase RF+LR crossweight.', '10–15 lb or about 0.2 percentage point.', 'Adds exit stability.'),
          step('Inspect rear shocks, spring isolators, Watts link, trailing arms, and axle alignment.', 'Keep only if throttle can be applied earlier without center push.', 'More stable drive off.'),
          'Replace failed stock-location parts before changing spring rate.'),
        noForwardBite: plan('No forward bite', 'Rear spins and the car is slow off.',
          step('Reduce rear stagger.', '1/4 inch.', 'Improves straight-ahead drive.'),
          step('Add legal rear percentage.', 'Move 15–25 lb rearward while meeting mounting and total-weight rules.', 'Adds load to the drive tires.'),
          step('Check differential, rear shock fade, tire temperature, and trailing-arm/Watts-link bind.', 'Keep only if acceleration improves with stable entry.', 'Less spin and stronger drive.'),
          'The Crown Vic mass can overheat stock shocks; compare left/right temperatures and leakage.'),
        noSideBite: plan('No side bite', 'Rear slides laterally and will not take a set.',
          step('Reduce RR hot pressure.', '1 psi, never below the tire/track minimum.', 'Adds a measured RR contact-patch test.'),
          step('Reduce rear stagger.', '1/4 inch.', 'Reduces lateral rotation demand.'),
          step('Inspect Watts-link pivot/bushings, trailing-arm bushings, rear wheel bearings, and rear shock heat.', 'Keep only if the rear holds the groove without a new push.', 'More lateral grip and repeatability.'),
          'Do not relocate Watts-link or trailing-arm mounts in a factory-stock class.'),
        wheelspin: plan('Excessive wheelspin', 'Rear tires light up abruptly under throttle.',
          step('Reduce rear stagger.', '1/4 inch.', 'Reduces tire-speed split.'),
          step('Adjust one rear pressure based on temperature and rollover marks.', '1 psi, within the legal safe range.', 'Improves the overloaded tire contact patch.'),
          step('Check rear shock fade, differential action, tire glazing, and axle-location bushings.', 'Keep only if hookup improves without sidewall rollover.', 'Smoother, longer traction.'),
          'Let hot pressures stabilize before comparing runs.'),
        roughBounce: plan('Bounces / loses contact on rough track', 'Heavy body oscillates or tires skip over ruts.',
          step('Restore ride height and bump travel.', 'Add 1/4 inch legal ride height or remove the smallest spring shim causing bottoming.', 'Keeps the chassis off the stops.'),
          step('Replace overheated, leaking, bent, or weak stock-location shocks with matched legal parts.', 'Use a matched axle pair when practical.', 'Controls the heavy body consistently.'),
          step('Inspect springs, isolators, bump stops, sway-bar links, Watts link, and wheel bearings.', 'Keep only if the tire follows the surface without excess wallow.', 'One controlled body movement over a bump.'),
          'Do not stiffen the spring until shock condition and available travel are known.')
      }
    }
  };

  var trackNotes = {
    tacky: 'Heavy/tacky priority: keep the car controlled under high load. Watch rear steer, body roll, tire rollover, and shock travel before adding grip.',
    balanced: 'Average-track priority: use the listed smallest increment and compare repeatable laps before moving to Step 2.',
    slick: 'Dry-slick priority: preserve contact patch and apply load smoothly. Favor the tire/stagger or small roll-center test before aggressive bar angle or preload.',
    rough: 'Rough-track priority: fix bottoming, topping, bind, and damaged/faded shocks before using scale or geometry changes.'
  };

  function byId(id) { return document.getElementById(id); }
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function readMap() {
    try { return JSON.parse(localStorage.getItem(MAP_KEY) || '{}') || {}; }
    catch (_) { return {}; }
  }
  function writeMap(map) {
    try { localStorage.setItem(MAP_KEY, JSON.stringify(map)); } catch (_) {}
  }
  function inferType(label) {
    var value = String(label || '').toLowerCase();
    if (/crown\s*vic|victoria|panther/.test(value)) return 'crownvic';
    if (/4[- ]?link|four[- ]?link/.test(value)) return 'fourlink';
    if (/metric|monte carlo|malibu|factory stock|street stock/.test(value)) return 'metric';
    if (/grt|3[- ]?link|three[- ]?link|lift[- ]?bar/.test(value)) return 'grt3link';
    return '';
  }

  function syncProfileOptions() {
    var source = byId('carSelect');
    var target = byId('guideCarProfile');
    if (!source || !target) return;
    var current = target.value || source.value || '';
    var signature = Array.prototype.map.call(source.options, function (o) { return o.value + ':' + o.textContent; }).join('|');
    if (target.dataset.signature === signature) {
      if (!target.value && source.value) target.value = source.value;
      return;
    }
    target.dataset.signature = signature;
    target.innerHTML = '<option value="">Choose a saved car profile…</option>';
    Array.prototype.forEach.call(source.options, function (option) {
      if (!option.value) return;
      var clone = document.createElement('option');
      clone.value = option.value;
      clone.textContent = option.textContent;
      target.appendChild(clone);
    });
    if (Array.prototype.some.call(target.options, function (o) { return o.value === current; })) target.value = current;
    else if (source.value) target.value = source.value;
    applyProfileType(false);
  }

  function applyProfileType(alsoSwitchCar) {
    var profile = byId('guideCarProfile');
    var type = byId('guideCarType');
    var source = byId('carSelect');
    if (!profile || !type) return;
    var map = readMap();
    var selected = profile.options[profile.selectedIndex];
    var guessed = selected ? inferType(selected.textContent) : '';
    if (profile.value && (map[profile.value] || guessed)) type.value = map[profile.value] || guessed;
    if (alsoSwitchCar && source && profile.value) {
      source.value = profile.value;
      source.dispatchEvent(new Event('change', { bubbles: true }));
    }
    render();
  }

  function saveProfileType() {
    var profile = byId('guideCarProfile');
    var type = byId('guideCarType');
    if (profile && profile.value && type) {
      var map = readMap();
      map[profile.value] = type.value;
      writeMap(map);
    }
    render();
  }

  function stepHtml(number, title, item, className) {
    return '<article class="guide-step ' + className + '">' +
      '<span class="guide-step-number">' + number + '</span>' +
      '<h4>' + escapeHtml(title) + '</h4>' +
      '<dl><dt>Change</dt><dd>' + escapeHtml(item.change) + '</dd>' +
      '<dt>Amount</dt><dd>' + escapeHtml(item.amount) + '</dd>' +
      '<dt>Expected result</dt><dd>' + escapeHtml(item.expected) + '</dd></dl></article>';
  }

  function renderPlan(guide, key, track) {
    var item = guide.plans[key];
    var root = byId('guidePlan');
    if (!root || !item) return;
    root.innerHTML = '<div class="guide-plan-head">' +
      '<p class="eyebrow">' + escapeHtml(guide.label) + '</p>' +
      '<h3>' + escapeHtml(item.label) + '</h3>' +
      '<p>' + escapeHtml(item.symptom) + '</p></div>' +
      '<div class="guide-step-grid">' +
      stepHtml(1, 'First test', item.first, 'first') +
      stepHtml(2, 'Next test only if needed', item.next, 'next') +
      stepHtml(3, 'Verify and keep/revert', item.verify, 'verify') +
      '</div>' +
      (item.note ? '<p class="guide-condition-note"><strong>Chassis note:</strong> ' + escapeHtml(item.note) + '</p>' : '') +
      '<p class="guide-condition-note"><strong>Track note:</strong> ' + escapeHtml(trackNotes[track] || trackNotes.balanced) + '</p>';
  }

  function renderChart(guide, selectedKey) {
    var body = byId('guideChartBody');
    var title = byId('guideChartTitle');
    if (!body) return;
    if (title) title.textContent = guide.label + ' — Complete Adjustment Chart';
    body.innerHTML = problems.map(function (pair) {
      var key = pair[0];
      var item = guide.plans[key];
      return '<tr data-guide-row="' + key + '" class="' + (key === selectedKey ? 'is-selected' : '') + '">' +
        '<td><button type="button" data-guide-problem="' + key + '">' + escapeHtml(item.label) + '</button><small>' + escapeHtml(item.symptom) + '</small></td>' +
        '<td><strong>' + escapeHtml(item.first.change) + '</strong><small>' + escapeHtml(item.first.amount) + '</small></td>' +
        '<td><strong>' + escapeHtml(item.next.change) + '</strong><small>' + escapeHtml(item.next.amount) + '</small></td>' +
        '<td>' + escapeHtml(item.verify.change) + '<small>' + escapeHtml(item.verify.amount) + '</small></td>' +
      '</tr>';
    }).join('');
  }

  function render() {
    var typeSelect = byId('guideCarType');
    var problemSelect = byId('guideProblem');
    var trackSelect = byId('guideTrack');
    if (!typeSelect || !problemSelect || !trackSelect) return;
    var guide = guides[typeSelect.value] || guides.grt3link;
    var problem = problemSelect.value || 'tightEntry';
    var note = byId('guideCarNote');
    if (note) note.innerHTML = guide.note;
    renderPlan(guide, problem, trackSelect.value);
    renderChart(guide, problem);
  }

  function bind() {
    var profile = byId('guideCarProfile');
    var type = byId('guideCarType');
    var problem = byId('guideProblem');
    var track = byId('guideTrack');
    var table = byId('guideChartBody');
    if (!profile || !type || !problem || !track || !table) return;

    problem.innerHTML = problems.map(function (pair) {
      return '<option value="' + pair[0] + '">' + escapeHtml(pair[1]) + '</option>';
    }).join('');
    problem.value = 'tightEntry';

    profile.addEventListener('change', function () { applyProfileType(true); });
    type.addEventListener('change', saveProfileType);
    problem.addEventListener('change', render);
    track.addEventListener('change', render);
    table.addEventListener('click', function (event) {
      var button = event.target.closest && event.target.closest('[data-guide-problem]');
      if (!button) return;
      problem.value = button.getAttribute('data-guide-problem');
      render();
      var planRoot = byId('guidePlan');
      if (planRoot) planRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    var source = byId('carSelect');
    if (source) {
      source.addEventListener('change', function () {
        profile.value = source.value || '';
        applyProfileType(false);
      });
      new MutationObserver(syncProfileOptions).observe(source, { childList: true });
    }
    syncProfileOptions();
    render();
  }

  window.MyRaceTrackerCarGuide = {
    version: VERSION,
    guides: guides,
    problems: problems,
    render: render,
    inferType: inferType
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
}());
