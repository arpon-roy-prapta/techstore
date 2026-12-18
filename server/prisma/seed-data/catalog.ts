// Categories, brands and sellers used by the demo seed.
// Kept separate from the products so each file stays easy to read.

// ---------------------------------------------------------------------
// Brands (15 real brands)
// ---------------------------------------------------------------------
export const brands = [
  "Apple",
  "Samsung",
  "Xiaomi",
  "ASUS",
  "Lenovo",
  "HP",
  "Dell",
  "MSI",
  "Gigabyte",
  "Intel",
  "AMD",
  "NVIDIA",
  "Corsair",
  "Kingston",
  "Logitech",
];

// ---------------------------------------------------------------------
// Categories: 10 top-level categories, some with subcategories.
// specFields = the filters the catalog shows for this category.
// Each filter reads its values from one of three places ("source"):
//   "spec"    -> the product's JSON specs, e.g. specs.ram_gb        (default)
//   "variant" -> a variant column, e.g. variant.storage ("256GB")
//   "column"  -> a product column, e.g. product.socket ("AM5")
// Products are attached to the most specific (leaf) category.
// ---------------------------------------------------------------------
export type SpecField = {
  key: string;
  label: string;
  type: "number" | "text" | "boolean";
  unit?: string;
  source?: "spec" | "variant" | "column";
};

export type SeedCategory = {
  name: string;
  slug: string;
  description: string;
  specFields?: SpecField[];
  children?: { name: string; slug: string; description: string }[];
};

export const categories: SeedCategory[] = [
  {
    name: "Phones",
    slug: "phones",
    description: "Latest smartphones from Apple, Samsung and Xiaomi.",
    specFields: [
      { key: "storage", label: "Storage", type: "text", source: "variant" },
      { key: "ram_gb", label: "RAM", type: "number", unit: "GB" },
      { key: "chipset", label: "Chipset", type: "text" },
    ],
  },
  {
    name: "Laptops",
    slug: "laptops",
    description: "Gaming, everyday and creator laptops.",
    specFields: [
      { key: "cpu", label: "Processor", type: "text" },
      { key: "ram_gb", label: "RAM", type: "number", unit: "GB" },
      { key: "storage_gb", label: "Storage", type: "number", unit: "GB" },
      { key: "gpu", label: "Graphics", type: "text" },
      { key: "screen_in", label: "Screen size", type: "number", unit: "inch" },
    ],
    children: [
      { name: "Gaming Laptops", slug: "gaming-laptops", description: "High refresh screens and dedicated GPUs." },
      { name: "Everyday Laptops", slug: "everyday-laptops", description: "Thin, light laptops for study and work." },
      { name: "MacBooks", slug: "macbooks", description: "Apple MacBook Air and MacBook Pro." },
    ],
  },
  {
    name: "CPUs",
    slug: "cpus",
    description: "Desktop processors from AMD and Intel.",
    specFields: [
      { key: "socket", label: "Socket", type: "text", source: "column" },
      { key: "cores", label: "Cores", type: "number" },
      { key: "integrated_graphics", label: "Integrated graphics", type: "boolean" },
    ],
  },
  {
    name: "Motherboards",
    slug: "motherboards",
    description: "AM5 and LGA1700 motherboards.",
    specFields: [
      { key: "socket", label: "Socket", type: "text", source: "column" },
      { key: "ramType", label: "Memory type", type: "text", source: "column" },
      { key: "formFactor", label: "Form factor", type: "text", source: "column" },
      { key: "chipset", label: "Chipset", type: "text" },
      { key: "wifi", label: "Wi-Fi", type: "boolean" },
    ],
  },
  {
    name: "RAM",
    slug: "ram",
    description: "DDR4 and DDR5 desktop memory kits.",
    specFields: [
      { key: "ramType", label: "Memory type", type: "text", source: "column" },
      { key: "capacity_gb", label: "Capacity", type: "number", unit: "GB" },
      { key: "speed_mhz", label: "Speed", type: "number", unit: "MHz" },
    ],
  },
  {
    name: "GPUs",
    slug: "gpus",
    description: "NVIDIA GeForce and AMD Radeon graphics cards.",
    specFields: [
      { key: "vram_gb", label: "Memory", type: "number", unit: "GB" },
      { key: "chipset", label: "GPU chip", type: "text" },
      { key: "memory_type", label: "Memory type", type: "text" },
    ],
  },
  {
    name: "Power Supplies",
    slug: "power-supplies",
    description: "ATX power supplies from 550W to 1000W.",
    specFields: [
      { key: "wattage", label: "Wattage", type: "number", unit: "W" },
      { key: "efficiency", label: "Efficiency", type: "text" },
      { key: "modular", label: "Modular", type: "text" },
    ],
  },
  {
    name: "Cases",
    slug: "cases",
    description: "Mid tower, micro-ATX and mini-ITX PC cases.",
    specFields: [
      { key: "case_type", label: "Case type", type: "text" },
      { key: "included_fans", label: "Included fans", type: "number" },
    ],
  },
  {
    name: "Storage",
    slug: "storage",
    description: "NVMe, SATA and portable SSDs.",
    specFields: [
      { key: "capacity_gb", label: "Capacity", type: "number", unit: "GB" },
      { key: "interface", label: "Interface", type: "text" },
    ],
    children: [
      { name: "Internal SSDs", slug: "internal-ssds", description: "M.2 NVMe and 2.5-inch SATA drives." },
      { name: "Portable SSDs", slug: "portable-ssds", description: "Pocket-sized USB-C drives." },
    ],
  },
  {
    name: "Accessories",
    slug: "accessories",
    description: "Mice, keyboards, audio and charging gear.",
    specFields: [
      { key: "connection", label: "Connection", type: "text" },
      { key: "type", label: "Type", type: "text" },
    ],
    children: [
      { name: "Mice", slug: "mice", description: "Gaming and productivity mice." },
      { name: "Keyboards", slug: "keyboards", description: "Mechanical and wireless keyboards." },
      { name: "Audio", slug: "audio", description: "Headsets and earbuds." },
      { name: "Chargers & Power Banks", slug: "chargers-power-banks", description: "Fast chargers and power banks." },
    ],
  },
];

// ---------------------------------------------------------------------
// Sellers (all approved). The key is used by products to pick their seller.
// ---------------------------------------------------------------------
export const sellers = [
  {
    key: "techhub",
    email: "seller@test.com",
    name: "Tanvir Hasan",
    storeName: "TechHub BD",
    slug: "techhub-bd",
    description: "PC components specialist in Dhaka: CPUs, GPUs, motherboards and more.",
    phone: "01711000001",
    address: "Shop 4-12, Multiplan Center, New Elephant Road, Dhaka 1205",
  },
  {
    key: "gadget",
    email: "seller2@test.com",
    name: "Nusrat Jahan",
    storeName: "Gadget Galaxy",
    slug: "gadget-galaxy",
    description: "Official-warranty phones and accessories.",
    phone: "01711000002",
    address: "Level 3, Bashundhara City, Panthapath, Dhaka 1215",
  },
  {
    key: "laptop",
    email: "seller3@test.com",
    name: "Imran Hossain",
    storeName: "Laptop Point",
    slug: "laptop-point",
    description: "Gaming and everyday laptops with brand warranty.",
    phone: "01711000003",
    address: "Shop 21, IDB Bhaban, Agargaon, Dhaka 1207",
  },
] as const;

export type SellerKey = (typeof sellers)[number]["key"];
