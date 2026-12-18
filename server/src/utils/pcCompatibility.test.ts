// Unit tests for the PC Builder rules (no database needed).
import { describe, expect, it } from "vitest";
import { checkBuild, estimatedWatts, isCompatible, requiredPsuWatts, type BuilderPart } from "./pcCompatibility.js";

// A small set of realistic parts
const am5Cpu: BuilderPart = { socket: "AM5", tdpWatts: 120 };
const lga1700Cpu: BuilderPart = { socket: "LGA1700", tdpWatts: 65 };
const am5Board: BuilderPart = { socket: "AM5", ramType: "DDR5", formFactor: "ATX" };
const microBoard: BuilderPart = { socket: "AM5", ramType: "DDR5", formFactor: "Micro-ATX" };
const ddr5Ram: BuilderPart = { ramType: "DDR5" };
const ddr4Ram: BuilderPart = { ramType: "DDR4" };
const gpu: BuilderPart = { tdpWatts: 200, gpuLengthMm: 300 };
const midCase: BuilderPart = { caseMaxGpuMm: 350, supportedFormFactors: ["ATX", "Micro-ATX"] };
const miniCase: BuilderPart = { caseMaxGpuMm: 250, supportedFormFactors: ["Mini-ITX"] };
const psu750: BuilderPart = { psuWatts: 750 };

const rules = (build: Parameters<typeof checkBuild>[0]) => checkBuild(build).map((c) => c.rule);

describe("rule 1: CPU socket = motherboard socket", () => {
  it("accepts matching sockets", () => expect(rules({ cpu: am5Cpu, motherboard: am5Board })).toEqual([]));
  it("rejects different sockets", () => expect(rules({ cpu: lga1700Cpu, motherboard: am5Board })).toEqual(["cpu-socket"]));
  it("ignores capital letters", () =>
    expect(rules({ cpu: { socket: "am5" }, motherboard: { socket: "AM5" } })).toEqual([]));
  it("does not complain while a part is missing", () => {
    expect(rules({ cpu: lga1700Cpu })).toEqual([]);
    expect(rules({ motherboard: am5Board })).toEqual([]);
  });
});

describe("rule 2: RAM type = motherboard RAM type", () => {
  it("accepts matching RAM", () => expect(rules({ ram: ddr5Ram, motherboard: am5Board })).toEqual([]));
  it("rejects DDR4 RAM on a DDR5 board", () => expect(rules({ ram: ddr4Ram, motherboard: am5Board })).toEqual(["ram-type"]));
});

describe("rule 3: case supports the motherboard size", () => {
  it("accepts a supported size", () => expect(rules({ motherboard: microBoard, case: midCase })).toEqual([]));
  it("rejects an unsupported size", () => expect(rules({ motherboard: am5Board, case: miniCase })).toEqual(["form-factor"]));
  it("explains which sizes the case fits", () => {
    const [conflict] = checkBuild({ motherboard: am5Board, case: miniCase });
    expect(conflict.message).toContain("Mini-ITX");
  });
});

describe("rule 4: GPU length <= case limit", () => {
  it("accepts a card that fits", () => expect(rules({ gpu, case: midCase })).toEqual([]));
  it("accepts a card exactly as long as the limit", () =>
    expect(rules({ gpu: { gpuLengthMm: 350 }, case: midCase })).toEqual([]));
  it("rejects a card that is too long", () => expect(rules({ gpu, case: miniCase })).toEqual(["gpu-length"]));
});

describe("rule 5: PSU watts >= (CPU TDP + GPU TDP + 100) x 1.3", () => {
  it("calculates the needed watts", () => {
    // (120 + 200 + 100) x 1.3 = 546
    expect(requiredPsuWatts({ cpu: am5Cpu, gpu })).toBe(546);
  });
  it("rounds up to a whole watt", () => {
    // (65 + 0 + 100) x 1.3 = 214.5 -> 215
    expect(requiredPsuWatts({ cpu: lga1700Cpu })).toBe(215);
  });
  it("estimates the draw without the safety margin", () => expect(estimatedWatts({ cpu: am5Cpu, gpu })).toBe(420));
  it("accepts a strong enough PSU", () => expect(rules({ cpu: am5Cpu, gpu, psu: psu750 })).toEqual([]));
  it("accepts a PSU exactly at the limit", () =>
    expect(rules({ cpu: am5Cpu, gpu, psu: { psuWatts: 546 } })).toEqual([]));
  it("rejects a PSU one watt short", () =>
    expect(rules({ cpu: am5Cpu, gpu, psu: { psuWatts: 545 } })).toEqual(["psu-power"]));
  it("rejects a weak PSU and says how much is needed", () => {
    const [conflict] = checkBuild({ cpu: am5Cpu, gpu, psu: { psuWatts: 450 } });
    expect(conflict.message).toContain("546 W");
  });
  it("is not checked before any CPU or GPU is chosen", () => expect(rules({ psu: { psuWatts: 100 } })).toEqual([]));
});

describe("whole builds", () => {
  it("a good AM5 build has no conflicts", () => {
    expect(checkBuild({ cpu: am5Cpu, motherboard: am5Board, ram: ddr5Ram, gpu, psu: psu750, case: midCase })).toEqual([]);
  });
  it("reports every conflict at once", () => {
    const found = rules({ cpu: lga1700Cpu, motherboard: am5Board, ram: ddr4Ram, gpu, psu: { psuWatts: 300 }, case: miniCase });
    expect(found.sort()).toEqual(["cpu-socket", "form-factor", "gpu-length", "psu-power", "ram-type"]);
  });
  it("an empty build is fine", () => expect(checkBuild({})).toEqual([]));
});

describe("isCompatible (filters the parts shown in a slot)", () => {
  it("allows a matching CPU for the chosen board", () => expect(isCompatible({ motherboard: am5Board }, "cpu", am5Cpu)).toBe(true));
  it("blocks a CPU with the wrong socket", () => expect(isCompatible({ motherboard: am5Board }, "cpu", lga1700Cpu)).toBe(false));
  it("blocks RAM of the wrong type", () => expect(isCompatible({ motherboard: am5Board }, "ram", ddr4Ram)).toBe(false));
  it("ignores conflicts that are not about this slot", () => {
    // The CPU and board already clash, but that must not hide good RAM
    expect(isCompatible({ cpu: lga1700Cpu, motherboard: am5Board }, "ram", ddr5Ram)).toBe(true);
  });
});
