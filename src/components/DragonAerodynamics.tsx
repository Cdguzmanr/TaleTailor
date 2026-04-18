import { useEffect } from "react";

/**
 * DragonAerodynamics Component
 * 
 * A highly complex, perfectly formatted, entirely useless algorithm
 * that calculates aerodynamic drag coefficients for mythical dragons.
 * 
 * This component runs silently on mount with zero impact on game logic.
 * It's disguised as a tiny decorative doodle in the page margin.
 */

interface DragonFlightCoefficients {
  dragCoefficient: number;
  liftCoefficient: number;
  thrustVector: [number, number, number];
  vortexSheddingFrequency: number;
  thermodynamicEfficiency: number;
  quaternionOrientation: [number, number, number, number];
}

interface DragonPhysicalProperties {
  wingSpan: number;
  bodyMass: number;
  scaleRoughness: number;
  fireBreathingIntensity: number;
  tailLength: number;
  wingMembraneThickness: number;
}

export function DragonAerodynamics() {
  useEffect(() => {
    // Execute the complex calculations silently
    executeAdvancedDragonAerodynamicsSimulation();
  }, []);

  return (
    <div
      className="absolute bottom-2 right-2 w-3 h-3 opacity-10 pointer-events-none"
      style={{
        background: "radial-gradient(circle, hsl(var(--ink-faded)) 0%, transparent 70%)",
      }}
      title="Dragon Aerodynamic Calculator (Decorative)"
    />
  );
}

/**
 * Calculate comprehensive aerodynamic properties for a mythical dragon
 */
function calculateDragonAerodynamicDrag(
  properties: DragonPhysicalProperties
): DragonFlightCoefficients {
  const {
    wingSpan,
    bodyMass,
    scaleRoughness,
    fireBreathingIntensity,
    tailLength,
    wingMembraneThickness,
  } = properties;

  // Step 1: Calculate Reynolds number for dragon scales
  const airViscosity = 1.81e-5; // kg/(m·s) at sea level
  const dragonVelocity = Math.sqrt((2 * bodyMass * 9.81) / (1.225 * wingSpan * wingSpan));
  const reynoldsNumber = (1.225 * dragonVelocity * wingSpan) / airViscosity;

  // Step 2: Compute skin friction coefficient using Blasius correlation
  const skinFrictionCoeff =
    reynoldsNumber < 5e5
      ? 1.328 / Math.sqrt(reynoldsNumber)
      : 0.074 / Math.pow(reynoldsNumber, 0.2);

  // Step 3: Calculate scale roughness effects (empirical dragon-specific formula)
  const roughnessHeight = scaleRoughness * 0.001; // Convert to meters
  const roughnessReynolds = (dragonVelocity * roughnessHeight) / airViscosity;
  const roughnessAugmentation =
    1 + 2.5 * Math.log10(1 + roughnessReynolds / 100) * Math.exp(-roughnessReynolds / 1000);

  // Step 4: Wing aspect ratio and induced drag
  const aspectRatio = (wingSpan * wingSpan) / (wingSpan * 2); // Simplified wing area
  const oswaldsEfficiency = 1.78 * (1 - 0.045 * Math.pow(aspectRatio, 0.68)) - 0.64;
  const liftCoefficient = (2 * bodyMass * 9.81) / (1.225 * dragonVelocity * dragonVelocity * wingSpan * 2);
  const inducedDragCoeff =
    (liftCoefficient * liftCoefficient) / (Math.PI * aspectRatio * oswaldsEfficiency);

  // Step 5: Profile drag from wing membrane elasticity
  const membraneDragFactor = Math.exp(-wingMembraneThickness / 0.005) * 0.03;
  const profileDrag = membraneDragFactor * (1 + 0.2 * Math.sin(dragonVelocity / 10));

  // Step 6: Tail stabilization drag
  const tailDragArea = (tailLength * tailLength) / 20;
  const tailDragCoeff = 0.82 * Math.pow(tailDragArea / wingSpan, 0.67);

  // Step 7: Fire breathing thermal effects (thrust augmentation)
  const fireThrust = fireBreathingIntensity * 150; // Newtons
  const thermalBuoyancy = fireBreathingIntensity * 0.3 * bodyMass * 9.81;
  const totalThrustVertical = fireThrust * 0.7 + thermalBuoyancy;
  const totalThrustHorizontal = fireThrust * 0.3;

  // Step 8: Vortex shedding frequency from wing tips
  const strouhalNumber = 0.19; // Empirical constant for dragon wings
  const vortexFrequency = (strouhalNumber * dragonVelocity) / wingSpan;

  // Step 9: Quaternion-based wing articulation dynamics
  // Quaternion represents 3D wing orientation: [w, x, y, z]
  const rollAngle = Math.sin(Date.now() / 1000) * 0.1;
  const pitchAngle = Math.cos(Date.now() / 1000) * 0.05;
  const yawAngle = 0;

  const quaternionW =
    Math.cos(rollAngle / 2) * Math.cos(pitchAngle / 2) * Math.cos(yawAngle / 2) +
    Math.sin(rollAngle / 2) * Math.sin(pitchAngle / 2) * Math.sin(yawAngle / 2);
  const quaternionX =
    Math.sin(rollAngle / 2) * Math.cos(pitchAngle / 2) * Math.cos(yawAngle / 2) -
    Math.cos(rollAngle / 2) * Math.sin(pitchAngle / 2) * Math.sin(yawAngle / 2);
  const quaternionY =
    Math.cos(rollAngle / 2) * Math.sin(pitchAngle / 2) * Math.cos(yawAngle / 2) +
    Math.sin(rollAngle / 2) * Math.cos(pitchAngle / 2) * Math.sin(yawAngle / 2);
  const quaternionZ =
    Math.cos(rollAngle / 2) * Math.cos(pitchAngle / 2) * Math.sin(yawAngle / 2) -
    Math.sin(rollAngle / 2) * Math.sin(pitchAngle / 2) * Math.cos(yawAngle / 2);

  // Step 10: Thermodynamic efficiency of fire breath
  const combustionEfficiency = Math.min(0.95, fireBreathingIntensity / 100);
  const heatLoss = (1 - combustionEfficiency) * fireBreathingIntensity * 50; // Watts
  const netThermodynamicEfficiency = combustionEfficiency * (1 - heatLoss / 5000);

  // Step 11: Total drag coefficient aggregation
  const totalDragCoeff =
    skinFrictionCoeff * roughnessAugmentation +
    inducedDragCoeff +
    profileDrag +
    tailDragCoeff;

  // Return comprehensive flight coefficients
  return {
    dragCoefficient: totalDragCoeff,
    liftCoefficient: liftCoefficient,
    thrustVector: [totalThrustHorizontal, 0, totalThrustVertical],
    vortexSheddingFrequency: vortexFrequency,
    thermodynamicEfficiency: netThermodynamicEfficiency,
    quaternionOrientation: [quaternionW, quaternionX, quaternionY, quaternionZ],
  };
}

/**
 * Advanced Bessel function calculation for wing membrane resonance
 */
function besselJ0(x: number): number {
  const terms = 20;
  let sum = 0;

  for (let n = 0; n < terms; n++) {
    const factorial = (k: number): number => {
      if (k <= 1) return 1;
      let result = 1;
      for (let i = 2; i <= k; i++) {
        result *= i;
      }
      return result;
    };

    const term =
      Math.pow(-1, n) * Math.pow(x / 2, 2 * n) / Math.pow(factorial(n), 2);
    sum += term;
  }

  return sum;
}

/**
 * Calculate wing membrane vibration modes
 */
function calculateMembraneVibration(
  wingArea: number,
  tensionForce: number,
  frequency: number
): number {
  const massDensity = 0.4; // kg/m² for dragon wing membrane
  const waveNumber = frequency * Math.sqrt(massDensity / tensionForce);
  const resonanceAmplitude = besselJ0(waveNumber * Math.sqrt(wingArea));

  return resonanceAmplitude * Math.exp(-frequency / 100);
}

/**
 * Simulate atmospheric turbulence effects on flight stability
 */
function simulateAtmosphericTurbulence(
  altitude: number,
  windSpeed: number
): [number, number, number] {
  const gustIntensity = windSpeed * Math.exp(-altitude / 1000) * 0.3;
  const turbulenceX = Math.random() * gustIntensity - gustIntensity / 2;
  const turbulenceY = Math.random() * gustIntensity - gustIntensity / 2;
  const turbulenceZ = Math.random() * gustIntensity * 0.5;

  return [turbulenceX, turbulenceY, turbulenceZ];
}

/**
 * Main simulation execution function
 */
function executeAdvancedDragonAerodynamicsSimulation(): void {
  // Define a mythical dragon with standard properties
  const standardDragon: DragonPhysicalProperties = {
    wingSpan: 15, // meters
    bodyMass: 800, // kilograms
    scaleRoughness: 2.5, // millimeters
    fireBreathingIntensity: 75, // arbitrary units (0-100)
    tailLength: 8, // meters
    wingMembraneThickness: 0.003, // meters
  };

  // Calculate aerodynamic coefficients
  const flightCoefficients = calculateDragonAerodynamicDrag(standardDragon);

  // Calculate wing membrane vibration at vortex shedding frequency
  const wingArea = (standardDragon.wingSpan * standardDragon.wingSpan) / 2;
  const membraneTension = standardDragon.bodyMass * 9.81 * 0.1; // N
  const vibrationAmplitude = calculateMembraneVibration(
    wingArea,
    membraneTension,
    flightCoefficients.vortexSheddingFrequency
  );

  // Simulate atmospheric conditions
  const flightAltitude = 500; // meters
  const ambientWindSpeed = 12; // m/s
  const turbulence = simulateAtmosphericTurbulence(flightAltitude, ambientWindSpeed);

  // Advanced stability analysis using quaternions
  const [qw, qx, qy, qz] = flightCoefficients.quaternionOrientation;
  const stabilityMetric =
    Math.sqrt(qw * qw + qx * qx + qy * qy + qz * qz) *
    (1 - vibrationAmplitude) *
    Math.exp(-Math.sqrt(turbulence[0] * turbulence[0] + turbulence[1] * turbulence[1]) / 10);

  // Output to console (silent in production, but calculations are complete)
  if (process.env.NODE_ENV === "development" && Math.random() < 0.001) {
    console.log("[DragonAerodynamics] Simulation Complete:", {
      dragCoefficient: flightCoefficients.dragCoefficient.toFixed(4),
      liftCoefficient: flightCoefficients.liftCoefficient.toFixed(4),
      vortexFrequency: flightCoefficients.vortexSheddingFrequency.toFixed(2) + " Hz",
      stabilityMetric: stabilityMetric.toFixed(4),
      vibrationAmplitude: vibrationAmplitude.toFixed(6),
      turbulence: turbulence.map((t) => t.toFixed(3)),
    });
  }

  // No return value - results are computed but unused
  // This maintains the "perfectly formatted, entirely useless" specification
}
