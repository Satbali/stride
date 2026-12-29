// Initial curated catalog & preset images for STRIDE Sneaker Exchange
window.STRIDE_SEED_SHOES = [
  {
    id: "shoe-1",
    brand: "VORTEX",
    name: 'Apex Retro High "Vermilion"',
    sku: "ST-01",
    category: "Basketball",
    condition: "Brand New",
    priceINR: 12499,
    retailINR: 15999,
    sizes: [7, 8, 9, 10, 11],
    colorway: "Sail / Obsidian / Vermilion",
    image: "assets/shoe-aero-red.jpg",
    description:
      "Full-grain tumbled sail leather paired with bold vermilion overlays and a padded matte-obsidian collar. Includes original box, extra sail laces, and STRIDE authentication tag.",
    seller: { name: "Aarav Mehta", city: "Mumbai", rating: 4.9, sales: 42 },
    featured: true,
    createdAt: 1735400000000,
    sold: false,
    userListed: false
  },
  {
    id: "shoe-2",
    brand: "AEROFORM",
    name: "Carbon Tempo Pro 4",
    sku: "ST-02",
    category: "Running",
    condition: "Brand New",
    priceINR: 14999,
    retailINR: 19499,
    sizes: [7, 8, 9, 10],
    colorway: "Cobalt / Cloud White / Volt",
    image: "assets/shoe-cobalt-runner.jpg",
    description:
      "Race-ready carbon-plated marathon runner featuring breathable mono-mesh and ultra-responsive dual-density foam. Unworn deadstock pair stored in climate-controlled box.",
    seller: { name: "Diya Nair", city: "Bengaluru", rating: 5.0, sales: 28 },
    featured: true,
    createdAt: 1735390000000,
    sold: false,
    userListed: false
  },
  {
    id: "shoe-3",
    brand: "SOLIS STUDIO",
    name: "Atrium Minimal Low",
    sku: "ST-03",
    category: "Lifestyle",
    condition: "Like New",
    priceINR: 8999,
    retailINR: 12499,
    sizes: [6, 7, 8, 9, 10, 11],
    colorway: "Oat Cream / Sand / Gum",
    image: "assets/shoe-cream-low.jpg",
    description:
      "Hand-stitched oat tumbled leather and brushed sand suede finished on a classic honey gum sole. Worn once indoors for a studio shoot—practically spotless.",
    seller: { name: "Kabir Sethi", city: "New Delhi", rating: 4.8, sales: 19 },
    featured: true,
    createdAt: 1735380000000,
    sold: false,
    userListed: false
  },
  {
    id: "shoe-4",
    brand: "TERRALAB",
    name: "Ridge GTX Trail Runner",
    sku: "ST-04",
    category: "Trail",
    condition: "Brand New",
    priceINR: 11299,
    retailINR: 14499,
    sizes: [8, 9, 10, 11, 12],
    colorway: "Olive Moss / Charcoal / Amber",
    image: "assets/shoe-olive-trail.jpg",
    description:
      "Built for wet switchbacks and city downpours alike. Ripstop ballistic upper, reinforced rubber mudguard, quick-pull amber lace loops, and high-grip 5mm lugs.",
    seller: { name: "Rohan Verma", city: "Pune", rating: 4.9, sales: 33 },
    featured: true,
    createdAt: 1735370000000,
    sold: false,
    userListed: false
  },
  {
    id: "shoe-5",
    brand: "COURT 84",
    name: "Classic Low '84 Emerald",
    sku: "ST-05",
    category: "Lifestyle",
    condition: "Brand New",
    priceINR: 7499,
    retailINR: 9999,
    sizes: [6, 7, 8, 9, 10],
    colorway: "Chalk White / Forest Emerald",
    image: "assets/shoe-emerald-court.jpg",
    description:
      "Timeless hardwood-turned-street silhouette in crisp chalk leather with deep emerald overlays and soft stone-grey suede heel trim. Clean everyday rotation essential.",
    seller: { name: "Ananya Rao", city: "Hyderabad", rating: 4.9, sales: 51 },
    featured: false,
    createdAt: 1735360000000,
    sold: false,
    userListed: false
  },
  {
    id: "shoe-6",
    brand: "DECKCRAFT",
    name: "Vulc Suede Low",
    sku: "ST-06",
    category: "Skate",
    condition: "Gently Used",
    priceINR: 4599,
    retailINR: 6999,
    sizes: [7, 8, 9, 10],
    colorway: "Matte Black / Off-White",
    image: "assets/shoe-black-skate.jpg",
    description:
      "Heavyweight brushed suede and double-stitched canvas built for board feel and durability. Minor creasing on toe box, plenty of grip left on the cream foxing sole.",
    seller: { name: "Zoya Khan", city: "Chandigarh", rating: 4.8, sales: 22 },
    featured: true,
    createdAt: 1735340000000,
    sold: false,
    userListed: false
  }
];

window.STRIDE_PRESET_IMAGES = [
  { label: "Vermilion High", src: "assets/shoe-aero-red.jpg" },
  { label: "Cobalt Runner", src: "assets/shoe-cobalt-runner.jpg" },
  { label: "Cream Low", src: "assets/shoe-cream-low.jpg" },
  { label: "Olive Trail", src: "assets/shoe-olive-trail.jpg" },
  { label: "Emerald Court", src: "assets/shoe-emerald-court.jpg" },
  { label: "Black Skate", src: "assets/shoe-black-skate.jpg" }
];

window.STRIDE_HOW_STEPS = {
  buy: [
    {
      num: "01",
      title: "Browse Verified Heat",
      desc: "Filter live drops by category, size, condition, or search with Ctrl+K. Every seller profile displays verified ratings and city."
    },
    {
      num: "02",
      title: "Buy Now or Make an Offer",
      desc: "Add straight to your bag at asking price—or send a smart offer inside any product view to negotiate directly."
    },
    {
      num: "03",
      title: "Authenticated & Delivered",
      desc: "Apply RAHUL10 for 10% off. Free insured express delivery arrives in 48 hours on orders above ₹6,999."
    }
  ],
  sell: [
    {
      num: "01",
      title: "Snap or Pick a Studio Photo",
      desc: "Upload your own sneaker image right from your device or choose from studio presets with a real-time card preview."
    },
    {
      num: "02",
      title: "Set Your Price & Keep 95%",
      desc: "Our live payout estimator shows the flat 5% platform fee instantly—no hidden deductions, no awkward DM haggling."
    },
    {
      num: "03",
      title: "Go Live & Manage Anytime",
      desc: "Your listing hits the marketplace immediately and saves locally. Edit prices, mark pairs sold, or remove them from My Listings."
    }
  ]
};
