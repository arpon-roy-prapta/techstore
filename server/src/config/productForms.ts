// What the "Add product" form asks for, per category.
//
// 1. SPEC_FORMS: the spec fields of each top-level category
//    (a laptop asks for CPU, RAM, ...; a GPU asks for video memory, ...).
// 2. PC_SLOT_BY_CATEGORY + PC_FIELDS: which PC Builder compatibility fields a
//    PC part must have (a CPU needs its socket and TDP, a case its max GPU length, ...).
//
// The API sends this to the form, and uses the same lists to validate what comes back,
// so the browser and the server always agree.
import { z } from "zod";
import type { PcSlot } from "../generated/prisma/enums.js";
import { SPEC_LABELS } from "../utils/specs.js";

export type FormField = {
  key: string;
  label: string;
  type: "number" | "text" | "boolean" | "select";
  unit?: string;
  options?: string[]; // for "select"
  required?: boolean;
};

// Short helpers so the lists below stay readable. Label + unit come from SPEC_LABELS.
const label = (key: string) => SPEC_LABELS[key]?.label ?? key;
const unit = (key: string) => SPEC_LABELS[key]?.unit;
const num = (key: string): FormField => ({ key, label: label(key), type: "number", unit: unit(key) });
const text = (key: string): FormField => ({ key, label: label(key), type: "text" });
const yesNo = (key: string): FormField => ({ key, label: label(key), type: "boolean" });
const pick = (key: string, options: string[]): FormField => ({ key, label: label(key), type: "select", options });

// ---------------------------------------------------------------------
// Spec fields per top-level category (slug)
// ---------------------------------------------------------------------
export const SPEC_FORMS: Record<string, FormField[]> = {
  phones: [text("chipset"), num("ram_gb"), num("display_in"), num("main_camera_mp"), num("battery_mah"), text("os")],
  laptops: [text("cpu"), text("gpu"), num("ram_gb"), num("storage_gb"), num("screen_in"), num("refresh_hz"), num("weight_kg")],
  cpus: [num("cores"), num("threads"), num("base_clock_ghz"), num("boost_clock_ghz"), yesNo("integrated_graphics"), yesNo("cooler_included")],
  motherboards: [text("chipset"), num("ram_slots"), num("max_ram_gb"), num("m2_slots"), yesNo("wifi")],
  ram: [num("capacity_gb"), pick("kit", ["1x8GB", "1x16GB", "2x8GB", "2x16GB", "2x24GB", "2x32GB"]), num("speed_mhz"), num("cas_latency")],
  gpus: [text("chipset"), num("vram_gb"), pick("memory_type", ["GDDR6", "GDDR6X", "GDDR7"]), text("outputs")],
  "power-supplies": [
    num("wattage"),
    pick("efficiency", ["80 PLUS White", "80 PLUS Bronze", "80 PLUS Gold", "80 PLUS Platinum", "80 PLUS Titanium"]),
    pick("modular", ["Non-modular", "Semi-modular", "Full"]),
  ],
  cases: [
    pick("case_type", ["Full Tower", "Mid Tower", "Micro Tower", "Small Form Factor"]),
    num("included_fans"),
    pick("side_panel", ["Tempered glass", "Steel mesh", "Solid steel"]),
  ],
  storage: [
    num("capacity_gb"),
    pick("interface", ["PCIe 5.0 NVMe", "PCIe 4.0 NVMe", "PCIe 3.0 NVMe", "SATA III", "USB 3.2 Gen 2", "USB 3.2 Gen 2x2"]),
    pick("form_factor", ["M.2 2280", "2.5-inch", "Portable"]),
    num("read_mb_s"),
    num("write_mb_s"),
  ],
  accessories: [text("type"), text("connection"), num("dpi"), text("switches"), num("output_w"), num("capacity_mah"), num("weight_g")],
};

// ---------------------------------------------------------------------
// PC Builder compatibility fields
// ---------------------------------------------------------------------

// Which builder slot a category's products fill (other categories are not PC parts)
export const PC_SLOT_BY_CATEGORY: Record<string, PcSlot> = {
  cpus: "CPU",
  motherboards: "MOTHERBOARD",
  ram: "RAM",
  gpus: "GPU",
  "internal-ssds": "STORAGE",
  "power-supplies": "PSU",
  cases: "CASE",
};

const SOCKETS = ["AM4", "AM5", "LGA1700", "LGA1851"];
const RAM_TYPES = ["DDR4", "DDR5"];
const FORM_FACTORS = ["E-ATX", "ATX", "Micro-ATX", "Mini-ITX"];

export type PcFieldKey =
  | "socket"
  | "ramType"
  | "formFactor"
  | "tdpWatts"
  | "gpuLengthMm"
  | "psuWatts"
  | "caseMaxGpuMm"
  | "supportedFormFactors";

export type PcFormField = Omit<FormField, "key" | "type"> & {
  key: PcFieldKey;
  type: "number" | "select" | "multiselect";
};

const PC_FIELD_INFO: Record<PcFieldKey, PcFormField> = {
  socket: { key: "socket", label: "CPU socket", type: "select", options: SOCKETS, required: true },
  ramType: { key: "ramType", label: "RAM type", type: "select", options: RAM_TYPES, required: true },
  formFactor: { key: "formFactor", label: "Board form factor", type: "select", options: FORM_FACTORS, required: true },
  tdpWatts: { key: "tdpWatts", label: "Power draw (TDP)", type: "number", unit: "W", required: true },
  gpuLengthMm: { key: "gpuLengthMm", label: "Card length", type: "number", unit: "mm", required: true },
  psuWatts: { key: "psuWatts", label: "Power output", type: "number", unit: "W", required: true },
  caseMaxGpuMm: { key: "caseMaxGpuMm", label: "Max GPU length", type: "number", unit: "mm", required: true },
  supportedFormFactors: {
    key: "supportedFormFactors",
    label: "Supported board sizes",
    type: "multiselect",
    options: FORM_FACTORS,
    required: true,
  },
};

// The fields each slot needs (these are exactly what the compatibility rules use)
const PC_FIELDS_BY_SLOT: Record<PcSlot, PcFieldKey[]> = {
  CPU: ["socket", "tdpWatts"],
  MOTHERBOARD: ["socket", "ramType", "formFactor"],
  RAM: ["ramType"],
  GPU: ["tdpWatts", "gpuLengthMm"],
  STORAGE: [],
  PSU: ["psuWatts"],
  CASE: ["caseMaxGpuMm", "supportedFormFactors"],
};

export function pcFieldsFor(slot: PcSlot | null): PcFormField[] {
  return slot ? PC_FIELDS_BY_SLOT[slot].map((key) => PC_FIELD_INFO[key]) : [];
}

// ---------------------------------------------------------------------
// Validation built from the lists above
// ---------------------------------------------------------------------

// Form inputs arrive as text: "" means "not filled in", "16" becomes 16
function clean(value: unknown) {
  if (value === "" || value === null) return undefined;
  if (typeof value === "string" && value.trim() !== "" && !Number.isNaN(Number(value))) return Number(value);
  return value;
}

// One field's rule. Optional fields may be left empty; required ones may not.
function fieldSchema(field: { type: string; options?: string[]; label: string; required?: boolean }) {
  const name = field.label;
  const message = (what: string) => (issue: { input: unknown }) =>
    issue.input === undefined ? `${name} is required` : what;

  let schema: z.ZodType;
  switch (field.type) {
    case "number":
      schema = z.number({ error: message(`${name} must be a number`) }).min(0, `${name} can't be negative`).max(1_000_000);
      break;
    case "boolean":
      schema = z.boolean({ error: message(`${name} must be yes or no`) });
      break;
    case "select":
      schema = z.enum(field.options as [string, ...string[]], { error: message(`Choose a valid ${name}`) });
      break;
    case "multiselect":
      return z
        .array(z.enum(field.options as [string, ...string[]]), { error: `${name}: choose at least one` })
        .min(1, `${name}: choose at least one`);
    default:
      // text: kept as text even if it looks like a number (e.g. chipset "780")
      return z.preprocess(
        (v) => (v === "" || v === null ? undefined : typeof v === "number" ? String(v) : v),
        field.required ? z.string().trim().max(120) : z.string().trim().max(120).optional(),
      );
  }
  return z.preprocess(clean, field.required ? schema : schema.optional());
}

// e.g. for laptops: z.object({ cpu: text?, ram_gb: number?, ... }). Unknown keys are dropped.
export function specsSchema(rootCategorySlug: string) {
  const shape: Record<string, z.ZodType> = {};
  for (const field of SPEC_FORMS[rootCategorySlug] ?? []) shape[field.key] = fieldSchema(field);
  return z.object(shape);
}

// e.g. for CPUs: z.object({ socket: "AM5" | ..., tdpWatts: number }), all required
export function pcSchema(slot: PcSlot | null) {
  const shape: Record<string, z.ZodType> = {};
  for (const field of pcFieldsFor(slot)) shape[field.key] = fieldSchema(field);
  return z.object(shape);
}
