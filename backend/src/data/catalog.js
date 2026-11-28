/**
 * Sample marketplace data loaded by `npm run seed`.
 *
 * - Products are real, commonly sold construction items. Their prices are
 *   SAMPLE figures for demonstration only (stored with source: 'sample',
 *   verified: false and shown as "Sample price - not live").
 * - Sample suppliers are fictional and generically named. They carry only a
 *   city-centre location - no street address, phone number, rating, stock
 *   level or delivery claim - and can never be marked verified or reviewed.
 */

export const BUDGET_CATEGORIES = ['Foundation', 'Structure', 'Electrical', 'Plumbing', 'Finishing', 'Others'];

// Photos self-hosted in frontend/public/materials; `source` keeps attribution.
const img = (slug, source) => ({ imageUrl: `/materials/${slug}.webp`, imageSource: source });

export const CATALOG = {
  Cement: [
    { name: 'UltraTech OPC 53 Grade Cement (50kg)', unit: 'bag', price: 410, brand: 'UltraTech', grade: 'OPC 53', ...img('cement-opc', 'https://commons.wikimedia.org/wiki/File:Cement_bags.jpg') },
    { name: 'ACC Cement PPC (50kg)', unit: 'bag', price: 380, brand: 'ACC', grade: 'PPC', ...img('cement-ppc', 'https://commons.wikimedia.org/wiki/File:Portland_Cement_Bags.jpg') },
    { name: 'White Cement (1kg)', unit: 'pack', price: 95, ...img('cement-white', 'https://commons.wikimedia.org/wiki/File:Bolsa_de_cemento_Plasticor_40_kg.jpg') },
  ],
  Steel: [
    { name: 'TMT Bar 8mm', unit: 'kg', price: 68, grade: 'Fe 500', ...img('steel-tmt-8mm', 'https://commons.wikimedia.org/wiki/File:A_bunch_of_rebar.jpg') },
    { name: 'TMT Bar 12mm', unit: 'kg', price: 66, grade: 'Fe 500', ...img('steel-tmt-12mm', 'https://commons.wikimedia.org/wiki/File:A_bunch_of_rebar_up_close.jpg') },
    { name: 'MS Angle 2x2 inch', unit: 'kg', price: 72, ...img('steel-ms-angle', 'https://commons.wikimedia.org/wiki/File:Installation_of_a_stainless-steel_angle_at_the_bottom_of_a_column_in_the_future_LIRR_Concourse._11-12-2019_(49070775291).jpg') },
    { name: 'Binding Wire (1kg roll)', unit: 'roll', price: 85, ...img('steel-binding-wire', 'https://commons.wikimedia.org/wiki/File:Binding_Wire_for_Construction_in_Awka.jpg') },
  ],
  Bricks: [
    { name: 'Red Clay Bricks (per 1000)', unit: 'lot of 1000', price: 6500, ...img('brick-red-clay', 'https://commons.wikimedia.org/wiki/File:Brick_and_pallet_stack_at_Hatfield_Broad_Oak,_Essex,_England.jpg') },
    { name: 'AAC Blocks 600x200x100mm', unit: 'piece', price: 58, ...img('brick-aac', 'https://commons.wikimedia.org/wiki/File:Siporex-bricks.jpg') },
    { name: 'Fly Ash Bricks (per 1000)', unit: 'lot of 1000', price: 5200, ...img('brick-flyash', 'https://commons.wikimedia.org/wiki/File:Fly_Ash_Bricks.jpg') },
  ],
  'Sand & Aggregates': [
    { name: 'River Sand', unit: 'ton', price: 2200, ...img('sand-river', 'https://commons.wikimedia.org/wiki/File:River_Sand_-_geograph.org.uk_-_218038.jpg') },
    { name: 'M-Sand', unit: 'ton', price: 1800 },
    { name: '20mm Aggregate', unit: 'ton', price: 1500, ...img('aggregate-20mm', 'https://commons.wikimedia.org/wiki/File:20mm-aggregate.jpg') },
  ],
  Paint: [
    { name: 'Asian Paints Tractor Emulsion (20L)', unit: 'bucket', price: 3200, brand: 'Asian Paints', grade: 'Interior' },
    { name: 'Asian Paints Royale Luxury (10L)', unit: 'bucket', price: 5800, brand: 'Asian Paints', grade: 'Interior Premium', ...img('paint-premium', 'https://commons.wikimedia.org/wiki/File:GreenPaintBucketRome.jpg') },
    { name: 'Exterior Weatherproof Paint (20L)', unit: 'bucket', price: 4500, grade: 'Exterior', ...img('paint-exterior', 'https://commons.wikimedia.org/wiki/File:Plastsic_pail_of_paint.jpg') },
  ],
  Tiles: [
    { name: 'Vitrified Floor Tiles 2x2ft (box of 4)', unit: 'box', price: 1450 },
    { name: 'Ceramic Wall Tiles 1x2ft (box)', unit: 'box', price: 850, ...img('tile-ceramic-wall', 'https://www.pexels.com/photo/colorful-ceramic-tiles-7794427/') },
    { name: 'Anti-skid Bathroom Tiles (box)', unit: 'box', price: 1200 },
  ],
  Plumbing: [
    { name: 'PVC Pipe 4 inch (3m)', unit: 'length', price: 650 },
    { name: 'CPVC Pipe 1 inch (3m)', unit: 'length', price: 320 },
    { name: 'PVC Fittings Set', unit: 'set', price: 450 },
  ],
  Electrical: [
    { name: 'Havells Wire 1.5 sqmm (90m coil)', unit: 'coil', price: 1850, brand: 'Havells', ...img('electrical-wire', 'https://pixabay.com/photos/wire-spool-coil-copper-equipment-962753/') },
    { name: 'MCB Switch 32A', unit: 'piece', price: 220 },
    { name: 'LED Panel Light 18W', unit: 'piece', price: 280, ...img('electrical-led-panel', 'https://www.pexels.com/photo/light-on-a-white-ceiling-11105159/') },
  ],
  Hardware: [
    { name: 'Cement Trowel', unit: 'piece', price: 180 },
    { name: 'Spirit Level 24 inch', unit: 'piece', price: 450, ...img('hardware-spirit-level', 'https://www.pexels.com/photo/a-person-using-spirit-level-4981785/') },
    { name: 'Door Hinges (pair)', unit: 'pair', price: 120 },
  ],
  Sanitaryware: [
    { name: 'Wall-mounted WC', unit: 'piece', price: 8500 },
    { name: 'Wash Basin with Pedestal', unit: 'piece', price: 3200, ...img('sanitary-basin', 'https://www.pexels.com/photo/simple-bathroom-interior-design-8634462/') },
    { name: 'Bathroom Fittings Set', unit: 'set', price: 2800, ...img('sanitary-fittings', 'https://www.pexels.com/photo/chrome-dual-faucet-on-ceramic-surface-5869443/') },
  ],
  Wood: [
    { name: 'Plywood 19mm (8x4 ft sheet)', unit: 'sheet', price: 3200, grade: 'BWP' },
    { name: 'MDF Board 18mm (8x4 ft sheet)', unit: 'sheet', price: 2600 },
  ],
  Roofing: [
    { name: 'GC Roofing Sheet (12ft)', unit: 'sheet', price: 950 },
    { name: 'Clay Roof Tile', unit: 'piece', price: 28 },
  ],
  'Construction Chemicals': [
    { name: 'Tile Adhesive (20kg bag)', unit: 'bag', price: 550, ...img('chemical-tile-adhesive', 'https://commons.wikimedia.org/wiki/File:Sopro_auf_Baustelle.jpg') },
    { name: 'Waterproofing Coating (20L)', unit: 'container', price: 3800, ...img('chemical-waterproofing', 'https://pixabay.com/photos/waterproofing-workers-7508362/') },
  ],
  Tools: [
    { name: 'Claw Hammer', unit: 'piece', price: 350, ...img('tool-hammer', 'https://commons.wikimedia.org/wiki/File:Claw-hammer.jpg') },
    { name: 'Cordless Drill Machine', unit: 'piece', price: 3200 },
    { name: 'Measuring Tape (5m)', unit: 'piece', price: 180, ...img('tool-tape', 'https://commons.wikimedia.org/wiki/File:Measuring-tape.jpg') },
  ],
  Safety: [
    { name: 'Safety Helmet', unit: 'piece', price: 220 },
    { name: 'Safety Shoes', unit: 'pair', price: 950 },
    { name: 'Safety Gloves', unit: 'pair', price: 150, ...img('safety-gloves', 'https://commons.wikimedia.org/wiki/File:New_leather_gloves_P1000061.jpg') },
    { name: 'Safety Vest', unit: 'piece', price: 280, ...img('safety-vest', 'https://commons.wikimedia.org/wiki/File:Warnweste_gelb.jpg') },
  ],
};

// City-centre coordinates [lat, lng] - accurate to the city, not to any address.
export const CITY_COORDS = {
  Hyderabad: ['Telangana', 17.385, 78.4867], Mumbai: ['Maharashtra', 19.076, 72.8777], Delhi: ['Delhi', 28.7041, 77.1025],
  Chennai: ['Tamil Nadu', 13.0827, 80.2707], Bengaluru: ['Karnataka', 12.9716, 77.5946], Pune: ['Maharashtra', 18.5204, 73.8567],
  Kolkata: ['West Bengal', 22.5726, 88.3639], Ahmedabad: ['Gujarat', 23.0225, 72.5714], Jaipur: ['Rajasthan', 26.9124, 75.7873],
  Lucknow: ['Uttar Pradesh', 26.8467, 80.9462], Warangal: ['Telangana', 17.9689, 79.5941], Nashik: ['Maharashtra', 19.9975, 73.7898],
  Gurugram: ['Haryana', 28.4595, 77.0266], Coimbatore: ['Tamil Nadu', 11.0168, 76.9558], Mysuru: ['Karnataka', 12.2958, 76.6394],
  Siliguri: ['West Bengal', 26.7271, 88.3953], Rajkot: ['Gujarat', 22.3039, 70.8022], Udaipur: ['Rajasthan', 24.5854, 73.7125],
  Varanasi: ['Uttar Pradesh', 25.3176, 82.9739], Vijayawada: ['Andhra Pradesh', 16.5062, 80.648], Visakhapatnam: ['Andhra Pradesh', 17.6868, 83.2185],
};

// Which categories a sample store carries in which city (one store per pair).
export const SAMPLE_STORES = [
  ['Cement', 'Hyderabad'], ['Cement', 'Mumbai'], ['Cement', 'Delhi'], ['Cement', 'Nashik'], ['Cement', 'Udaipur'], ['Cement', 'Vijayawada'],
  ['Steel', 'Hyderabad'], ['Steel', 'Chennai'], ['Steel', 'Pune'], ['Steel', 'Warangal'], ['Steel', 'Siliguri'], ['Steel', 'Vijayawada'],
  ['Bricks', 'Hyderabad'], ['Bricks', 'Bengaluru'], ['Bricks', 'Kolkata'], ['Bricks', 'Mysuru'], ['Bricks', 'Visakhapatnam'],
  ['Sand & Aggregates', 'Hyderabad'], ['Sand & Aggregates', 'Ahmedabad'], ['Sand & Aggregates', 'Jaipur'], ['Sand & Aggregates', 'Mysuru'], ['Sand & Aggregates', 'Rajkot'],
  ['Paint', 'Hyderabad'], ['Paint', 'Mumbai'], ['Paint', 'Lucknow'], ['Paint', 'Coimbatore'], ['Paint', 'Varanasi'],
  ['Tiles', 'Hyderabad'], ['Tiles', 'Chennai'], ['Tiles', 'Delhi'], ['Tiles', 'Gurugram'], ['Tiles', 'Rajkot'],
  ['Plumbing', 'Hyderabad'], ['Plumbing', 'Bengaluru'], ['Plumbing', 'Pune'], ['Plumbing', 'Coimbatore'], ['Plumbing', 'Varanasi'],
  ['Electrical', 'Hyderabad'], ['Electrical', 'Mumbai'], ['Electrical', 'Kolkata'], ['Electrical', 'Gurugram'], ['Electrical', 'Udaipur'], ['Electrical', 'Vijayawada'],
  ['Hardware', 'Hyderabad'], ['Hardware', 'Ahmedabad'], ['Hardware', 'Chennai'], ['Hardware', 'Warangal'], ['Hardware', 'Siliguri'],
  ['Sanitaryware', 'Hyderabad'], ['Sanitaryware', 'Delhi'], ['Sanitaryware', 'Bengaluru'], ['Sanitaryware', 'Nashik'],
  ['Wood', 'Hyderabad'], ['Roofing', 'Hyderabad'], ['Construction Chemicals', 'Hyderabad'], ['Tools', 'Hyderabad'], ['Safety', 'Hyderabad'],
];

export const MIN_ORDER_BY_UNIT = {
  bag: 5, kg: 25, roll: 2, piece: 10, pair: 2, set: 1, box: 2, bucket: 1, coil: 1, length: 5, sheet: 5, container: 1, pack: 5, ton: 1, 'lot of 1000': 1,
};
