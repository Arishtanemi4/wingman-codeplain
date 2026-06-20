/**
 * Computes aggregate photo strength based on a collection of photo analyses.
 * Formula:
 * base = 0.5 * best_overall + 0.3 * first_photo_overall + 0.2 * avg_overall
 * penalty = max(0, 5 - worst_overall) * 0.5
 * strength = clamp(base - penalty, 1.0, 10.0) rounded to 1 decimal
 * 
 * @param {Array} analyses - List of PhotoAnalysis objects
 * @returns {Object|null} PhotoStrength object or null if empty
 */
export const photoStrength = (analyses) => {
  if (!analyses || analyses.length === 0) {
    return null;
  }

  const scores = analyses.map(a => a.overall);
  const count = scores.length;
  
  const best = Math.max(...scores);
  const worst_overall = Math.min(...scores);
  const weakestIndex = scores.indexOf(worst_overall);
  const first_photo_overall = scores[0];
  const avg_overall = scores.reduce((a, b) => a + b, 0) / count;

  const base = (0.5 * best) + (0.3 * first_photo_overall) + (0.2 * avg_overall);
  const penalty = Math.max(0, 5 - worst_overall) * 0.5;
  
  let strength = base - penalty;
  strength = Math.max(1.0, Math.min(10.0, strength));
  
  return {
    strength: parseFloat(strength.toFixed(1)),
    best,
    weakestIndex,
    weakestScore: worst_overall,
    count
  };
};