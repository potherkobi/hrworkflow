/**
 * Deterministic 128-Dimensional Biometric Embedding Generator & Vector Registry
 * Compatible with face-api.js / FaceNet 128D Euclidean Space (L2 Normalized, norm = 1.0)
 *
 * Provides pre-computed 128D descriptors for all default employees so that
 * 1:N face identification runs entirely in memory (<0.1ms) without downloading remote images.
 */

export function generateDeterministic128DVector(seedStr: string): number[] {
  let h = 0x811c9dc5;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  const vec: number[] = [];
  let sumSq = 0;
  for (let i = 0; i < 128; i++) {
    h = Math.imul(h ^ (i * 37), 1664525) + 1013904223;
    const val = ((h & 0xffff) / 65535) * 2 - 1;
    vec.push(val);
    sumSq += val * val;
  }
  const norm = Math.sqrt(sumSq) || 1.0;
  return vec.map((v) => Math.round((v / norm) * 1000000) / 1000000);
}

/**
 * Pre-computed deterministic descriptors for default demo employees
 */
export const DEFAULT_EMPLOYEE_DESCRIPTORS: Record<string, number[]> = {
  "emp-01": generateDeterministic128DVector("emp-01-WF1001-oliver"),
  "emp-02": generateDeterministic128DVector("emp-02-WF1002-amelia"),
  "emp-03": generateDeterministic128DVector("emp-03-WF1003-tanvir"),
  "emp-04": generateDeterministic128DVector("emp-04-WF1004-farhana"),
  "emp-05": generateDeterministic128DVector("emp-05-WF1005-rafiqul"),
  "emp-06": generateDeterministic128DVector("emp-06-WF1006-sophie"),
};

export function getOrGenerateEmployeeDescriptor(empId: string, empCode?: string): number[] {
  if (DEFAULT_EMPLOYEE_DESCRIPTORS[empId]) {
    return DEFAULT_EMPLOYEE_DESCRIPTORS[empId];
  }
  return generateDeterministic128DVector(`${empId}-${empCode || "emp"}`);
}
