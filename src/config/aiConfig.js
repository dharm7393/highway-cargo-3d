// Centralized Rival AI & Collision/Rollover Physics Configuration
export const AI_CONFIG = {
  baseSpeeds: [31.5, 32.8, 34.0, 35.2, 36.4], // m/s (~113 - 131 km/h)
  baseAccels: [11.8, 12.4, 13.0, 13.6, 14.2],
  levelScaling: {
    speedPerLevel: 0.75,
    aggressionPerLevel: 0.06
  },
  adaptive: {
    behindGapStart: 12,
    aheadGapStart: 18,
    maxBoostFactor: 1.14,     // Hard cap (+14% max — never teleports)
    minEaseFactor: 0.86,      // Hard floor (-14% max ease-off)
    maxAbsoluteSpeed: 44.5    // Strict speed ceiling (~160 km/h)
  },
  cornering: {
    lookAheadDist: 28,
    curveBrakeThreshold: 0.14,
    minCornerSpeedFactor: 0.62,
    brakeDecel: 19.0
  },
  overtaking: {
    detectAheadDist: 26,
    laneChangeSpeed: 3.6,
    safeMargin: 3.2,
    lanes: [-3.5, 0.0, 3.5]
  },
  impacts: {
    lightSpeed: 8,            // Shake + slight speed loss
    mediumSpeed: 18,          // Skid, slow to ~50%, recover in 3s
    hardSpeed: 28,            // Rollover + scattered cargo + wreck stays as obstacle
    mediumRecoverySec: 3.0,
    sharpTurnFlipStress: 1.05 // High speed + sharp turn rollover threshold
  }
};
