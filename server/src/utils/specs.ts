// Turns a product's specs into readable table rows, e.g.
//   { ram_gb: 16, integrated_graphics: true }  ->  [{ label: "RAM", value: "16 GB" }, { label: "Integrated graphics", value: "Yes" }]
// Used by the product page (spec table) and the compare page.

// Label and unit for every spec key used in the catalog.
// The order here is also the order of the rows in the table.
export const SPEC_LABELS: Record<string, { label: string; unit?: string }> = {
  // phones and laptops
  cpu: { label: "Processor" },
  chipset: { label: "Chipset" },
  ram_gb: { label: "RAM", unit: "GB" },
  storage_gb: { label: "Storage", unit: "GB" },
  gpu: { label: "Graphics" },
  display_in: { label: "Display", unit: "inch" },
  screen_in: { label: "Screen size", unit: "inch" },
  refresh_hz: { label: "Refresh rate", unit: "Hz" },
  main_camera_mp: { label: "Main camera", unit: "MP" },
  battery_mah: { label: "Battery", unit: "mAh" },
  os: { label: "Operating system" },
  weight_kg: { label: "Weight", unit: "kg" },
  weight_g: { label: "Weight", unit: "g" },
  // CPUs
  cores: { label: "Cores" },
  threads: { label: "Threads" },
  base_clock_ghz: { label: "Base clock", unit: "GHz" },
  boost_clock_ghz: { label: "Boost clock", unit: "GHz" },
  integrated_graphics: { label: "Integrated graphics" },
  cooler_included: { label: "Cooler included" },
  // motherboards
  m2_slots: { label: "M.2 slots" },
  ram_slots: { label: "RAM slots" },
  max_ram_gb: { label: "Max RAM", unit: "GB" },
  wifi: { label: "Wi-Fi" },
  // RAM
  capacity_gb: { label: "Capacity", unit: "GB" },
  kit: { label: "Kit" },
  speed_mhz: { label: "Speed", unit: "MHz" },
  cas_latency: { label: "CAS latency" },
  // GPUs
  vram_gb: { label: "Video memory", unit: "GB" },
  memory_type: { label: "Memory type" },
  outputs: { label: "Outputs" },
  // power supplies
  wattage: { label: "Wattage", unit: "W" },
  efficiency: { label: "Efficiency" },
  modular: { label: "Modular" },
  // cases
  case_type: { label: "Case type" },
  form_factor: { label: "Form factor" },
  included_fans: { label: "Included fans" },
  side_panel: { label: "Side panel" },
  // storage
  interface: { label: "Interface" },
  read_mb_s: { label: "Read speed", unit: "MB/s" },
  write_mb_s: { label: "Write speed", unit: "MB/s" },
  // accessories
  type: { label: "Type" },
  connection: { label: "Connection" },
  dpi: { label: "Max DPI" },
  switches: { label: "Switches" },
  capacity_mah: { label: "Capacity", unit: "mAh" },
  output_w: { label: "Output", unit: "W" },
};

// "read_mb_s" -> "Read mb s" (only used if a key is missing from the list above)
function fallbackLabel(key: string) {
  const words = key.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function formatValue(value: unknown, unit?: string): string {
  if (value === true) return "Yes";
  if (value === false) return "No";
  if (Array.isArray(value)) return value.join(", ");
  return unit ? `${value} ${unit}` : String(value);
}

export type SpecRow = { key: string; label: string; value: string };

// The PC Builder compatibility columns, shown in the spec table too
type CompatibilityColumns = {
  socket: string | null;
  ramType: string | null;
  formFactor: string | null;
  tdpWatts: number | null;
  gpuLengthMm: number | null;
  psuWatts: number | null;
  caseMaxGpuMm: number | null;
  supportedFormFactors: string[];
};

export function buildSpecRows(specs: unknown, pc: CompatibilityColumns): SpecRow[] {
  const values = (specs ?? {}) as Record<string, unknown>;
  const known = Object.keys(SPEC_LABELS).filter((key) => values[key] != null);
  const unknown = Object.keys(values).filter((key) => !(key in SPEC_LABELS) && values[key] != null);

  const rows: SpecRow[] = [...known, ...unknown].map((key) => ({
    key,
    label: SPEC_LABELS[key]?.label ?? fallbackLabel(key),
    value: formatValue(values[key], SPEC_LABELS[key]?.unit),
  }));

  // Compatibility details (only the ones this product has)
  const extra: [string, string, unknown, string?][] = [
    ["socket", "Socket", pc.socket],
    ["ramType", "RAM type", pc.ramType],
    ["formFactor", "Form factor", pc.formFactor],
    ["tdpWatts", "Power draw (TDP)", pc.tdpWatts, "W"],
    ["gpuLengthMm", "Card length", pc.gpuLengthMm, "mm"],
    ["psuWatts", "Wattage", pc.psuWatts, "W"],
    ["caseMaxGpuMm", "Max GPU length", pc.caseMaxGpuMm, "mm"],
    ["supportedFormFactors", "Supported boards", pc.supportedFormFactors.length ? pc.supportedFormFactors : null],
  ];
  for (const [key, label, value, unit] of extra) {
    // Skip a value the specs already show (e.g. a PSU's "wattage")
    if (value == null || rows.some((r) => r.label === label)) continue;
    rows.push({ key, label, value: formatValue(value, unit) });
  }
  return rows;
}
