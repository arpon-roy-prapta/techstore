// Smart PC Builder: ALL compatibility rules live in this one file.
//
// The functions are "pure" (no database, no network): give them the parts and
// they return a list of problems. That makes them easy to unit test
// (pcCompatibility.test.ts) and easy to explain.
//
// The five rules:
//   1. CPU socket          = motherboard socket
//   2. RAM type            = motherboard RAM type
//   3. Motherboard size    is supported by the case
//   4. GPU length          <= the longest GPU the case fits
//   5. PSU watts           >= (CPU TDP + GPU TDP + 100) x 1.3
//
// A rule is only checked when BOTH parts are chosen and have the needed data;
// a missing part is simply "not picked yet", not an error.

// The part fields we need (the same names as the columns on the products table)
export type BuilderPart = {
  socket?: string | null; // CPU, motherboard
  ramType?: string | null; // RAM, motherboard
  formFactor?: string | null; // motherboard
  tdpWatts?: number | null; // CPU, GPU
  gpuLengthMm?: number | null; // GPU
  psuWatts?: number | null; // PSU
  caseMaxGpuMm?: number | null; // case
  supportedFormFactors?: string[] | null; // case
};

export type Build = {
  cpu?: BuilderPart | null;
  motherboard?: BuilderPart | null;
  ram?: BuilderPart | null;
  gpu?: BuilderPart | null;
  psu?: BuilderPart | null;
  case?: BuilderPart | null;
};

export type SlotName = keyof Build;

// One problem found in a build; `slots` says which parts are in conflict
export type Conflict = { rule: string; slots: SlotName[]; message: string };

// Extra watts for storage, fans, USB devices, and so on
export const BASE_SYSTEM_WATTS = 100;
// Safety margin: a PSU should never run at its limit
export const PSU_HEADROOM = 1.3;

// Watts the PSU must supply: (CPU + GPU + 100) x 1.3, rounded up to a whole watt.
// A missing CPU or GPU counts as 0 W, so the number grows as the user picks parts.
export function requiredPsuWatts(build: Pick<Build, "cpu" | "gpu">): number {
  const cpu = build.cpu?.tdpWatts ?? 0;
  const gpu = build.gpu?.tdpWatts ?? 0;
  return Math.ceil((cpu + gpu + BASE_SYSTEM_WATTS) * PSU_HEADROOM);
}

// Estimated power use shown to the user (without the safety margin)
export function estimatedWatts(build: Pick<Build, "cpu" | "gpu">): number {
  return (build.cpu?.tdpWatts ?? 0) + (build.gpu?.tdpWatts ?? 0) + BASE_SYSTEM_WATTS;
}

// Case-insensitive comparison, so "am5" and "AM5" match
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// Checks a whole build and returns every conflict (an empty list = compatible)
export function checkBuild(build: Build): Conflict[] {
  const conflicts: Conflict[] = [];
  const { cpu, motherboard, ram, gpu, psu } = build;
  const pcCase = build.case;

  // Rule 1: CPU socket = motherboard socket
  if (cpu?.socket && motherboard?.socket && !same(cpu.socket, motherboard.socket)) {
    conflicts.push({
      rule: "cpu-socket",
      slots: ["cpu", "motherboard"],
      message: `The CPU uses socket ${cpu.socket}, but the motherboard has socket ${motherboard.socket}.`,
    });
  }

  // Rule 2: RAM type = motherboard RAM type
  if (ram?.ramType && motherboard?.ramType && !same(ram.ramType, motherboard.ramType)) {
    conflicts.push({
      rule: "ram-type",
      slots: ["ram", "motherboard"],
      message: `The RAM is ${ram.ramType}, but the motherboard supports ${motherboard.ramType}.`,
    });
  }

  // Rule 3: the case must support the motherboard's size
  if (motherboard?.formFactor && pcCase?.supportedFormFactors?.length) {
    const fits = pcCase.supportedFormFactors.some((f) => same(f, motherboard.formFactor!));
    if (!fits) {
      conflicts.push({
        rule: "form-factor",
        slots: ["motherboard", "case"],
        message: `The motherboard is ${motherboard.formFactor}, but the case only fits ${pcCase.supportedFormFactors.join(", ")}.`,
      });
    }
  }

  // Rule 4: the graphics card must not be longer than the case allows
  if (gpu?.gpuLengthMm != null && pcCase?.caseMaxGpuMm != null && gpu.gpuLengthMm > pcCase.caseMaxGpuMm) {
    conflicts.push({
      rule: "gpu-length",
      slots: ["gpu", "case"],
      message: `The graphics card is ${gpu.gpuLengthMm} mm long, but the case fits at most ${pcCase.caseMaxGpuMm} mm.`,
    });
  }

  // Rule 5: the power supply must be strong enough (needs a PSU and at least a CPU or GPU)
  if (psu?.psuWatts != null && (cpu?.tdpWatts != null || gpu?.tdpWatts != null)) {
    const needed = requiredPsuWatts({ cpu, gpu });
    if (psu.psuWatts < needed) {
      conflicts.push({
        rule: "psu-power",
        slots: ["psu", "cpu", "gpu"],
        message: `This build needs a power supply of at least ${needed} W, but the chosen one is ${psu.psuWatts} W.`,
      });
    }
  }

  return conflicts;
}

// Can `candidate` be added to the build without creating a conflict?
// Used to show only compatible parts in the later slots.
export function isCompatible(build: Build, slot: SlotName, candidate: BuilderPart): boolean {
  // Only conflicts that involve this slot count; problems elsewhere in the build are not its fault
  return !checkBuild({ ...build, [slot]: candidate }).some((c) => c.slots.includes(slot));
}
