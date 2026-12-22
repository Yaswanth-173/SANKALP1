/**
 * Reference data loaded by `npm run seed`: the budget categories and the
 * product catalog (real, commonly sold construction items).
 *
 * There are no shops, prices or stock here. Shops, their prices and stock
 * come only from suppliers who register and are approved by the Sankalp team.
 */

export const BUDGET_CATEGORIES = ['Foundation', 'Structure', 'Electrical', 'Plumbing', 'Finishing', 'Others'];

// Photos self-hosted in frontend/public/materials; `source` keeps attribution.
const img = (slug, source) => ({ imageUrl: `/materials/${slug}.webp`, imageSource: source });

export const CATALOG = {
  Cement: [
    { name: 'UltraTech OPC 53 Grade Cement (50kg)', unit: 'bag', brand: 'UltraTech', grade: 'OPC 53', ...img('cement-opc', 'https://commons.wikimedia.org/wiki/File:Cement_bags.jpg') },
    { name: 'ACC Cement PPC (50kg)', unit: 'bag', brand: 'ACC', grade: 'PPC', ...img('cement-ppc', 'https://commons.wikimedia.org/wiki/File:Portland_Cement_Bags.jpg') },
    { name: 'White Cement (1kg)', unit: 'pack', ...img('cement-white', 'https://commons.wikimedia.org/wiki/File:Bolsa_de_cemento_Plasticor_40_kg.jpg') },
  ],
  Steel: [
    { name: 'TMT Bar 8mm', unit: 'kg', grade: 'Fe 500', ...img('steel-tmt-8mm', 'https://commons.wikimedia.org/wiki/File:A_bunch_of_rebar.jpg') },
    { name: 'TMT Bar 12mm', unit: 'kg', grade: 'Fe 500', ...img('steel-tmt-12mm', 'https://commons.wikimedia.org/wiki/File:A_bunch_of_rebar_up_close.jpg') },
    { name: 'MS Angle 2x2 inch', unit: 'kg', ...img('steel-ms-angle', 'https://commons.wikimedia.org/wiki/File:Installation_of_a_stainless-steel_angle_at_the_bottom_of_a_column_in_the_future_LIRR_Concourse._11-12-2019_(49070775291).jpg') },
    { name: 'Binding Wire (1kg roll)', unit: 'roll', ...img('steel-binding-wire', 'https://commons.wikimedia.org/wiki/File:Binding_Wire_for_Construction_in_Awka.jpg') },
  ],
  Bricks: [
    { name: 'Red Clay Bricks (per 1000)', unit: 'lot of 1000', ...img('brick-red-clay', 'https://commons.wikimedia.org/wiki/File:Brick_and_pallet_stack_at_Hatfield_Broad_Oak,_Essex,_England.jpg') },
    { name: 'AAC Blocks 600x200x100mm', unit: 'piece', ...img('brick-aac', 'https://commons.wikimedia.org/wiki/File:Siporex-bricks.jpg') },
    { name: 'Fly Ash Bricks (per 1000)', unit: 'lot of 1000', ...img('brick-flyash', 'https://commons.wikimedia.org/wiki/File:Fly_Ash_Bricks.jpg') },
  ],
  'Sand & Aggregates': [
    { name: 'River Sand', unit: 'ton', ...img('sand-river', 'https://commons.wikimedia.org/wiki/File:River_Sand_-_geograph.org.uk_-_218038.jpg') },
    { name: 'M-Sand', unit: 'ton' },
    { name: '20mm Aggregate', unit: 'ton', ...img('aggregate-20mm', 'https://commons.wikimedia.org/wiki/File:20mm-aggregate.jpg') },
  ],
  Paint: [
    { name: 'Asian Paints Tractor Emulsion (20L)', unit: 'bucket', brand: 'Asian Paints', grade: 'Interior' },
    { name: 'Asian Paints Royale Luxury (10L)', unit: 'bucket', brand: 'Asian Paints', grade: 'Interior Premium', ...img('paint-premium', 'https://commons.wikimedia.org/wiki/File:GreenPaintBucketRome.jpg') },
    { name: 'Exterior Weatherproof Paint (20L)', unit: 'bucket', grade: 'Exterior', ...img('paint-exterior', 'https://commons.wikimedia.org/wiki/File:Plastsic_pail_of_paint.jpg') },
  ],
  Tiles: [
    { name: 'Vitrified Floor Tiles 2x2ft (box of 4)', unit: 'box' },
    { name: 'Ceramic Wall Tiles 1x2ft (box)', unit: 'box', ...img('tile-ceramic-wall', 'https://www.pexels.com/photo/colorful-ceramic-tiles-7794427/') },
    { name: 'Anti-skid Bathroom Tiles (box)', unit: 'box' },
  ],
  Plumbing: [
    { name: 'PVC Pipe 4 inch (3m)', unit: 'length' },
    { name: 'CPVC Pipe 1 inch (3m)', unit: 'length' },
    { name: 'PVC Fittings Set', unit: 'set' },
  ],
  Electrical: [
    { name: 'Havells Wire 1.5 sqmm (90m coil)', unit: 'coil', brand: 'Havells', ...img('electrical-wire', 'https://pixabay.com/photos/wire-spool-coil-copper-equipment-962753/') },
    { name: 'MCB Switch 32A', unit: 'piece' },
    { name: 'LED Panel Light 18W', unit: 'piece', ...img('electrical-led-panel', 'https://www.pexels.com/photo/light-on-a-white-ceiling-11105159/') },
  ],
  Hardware: [
    { name: 'Cement Trowel', unit: 'piece' },
    { name: 'Spirit Level 24 inch', unit: 'piece', ...img('hardware-spirit-level', 'https://www.pexels.com/photo/a-person-using-spirit-level-4981785/') },
    { name: 'Door Hinges (pair)', unit: 'pair' },
  ],
  Sanitaryware: [
    { name: 'Wall-mounted WC', unit: 'piece' },
    { name: 'Wash Basin with Pedestal', unit: 'piece', ...img('sanitary-basin', 'https://www.pexels.com/photo/simple-bathroom-interior-design-8634462/') },
    { name: 'Bathroom Fittings Set', unit: 'set', ...img('sanitary-fittings', 'https://www.pexels.com/photo/chrome-dual-faucet-on-ceramic-surface-5869443/') },
  ],
  Wood: [
    { name: 'Plywood 19mm (8x4 ft sheet)', unit: 'sheet', grade: 'BWP' },
    { name: 'MDF Board 18mm (8x4 ft sheet)', unit: 'sheet' },
  ],
  Roofing: [
    { name: 'GC Roofing Sheet (12ft)', unit: 'sheet' },
    { name: 'Clay Roof Tile', unit: 'piece' },
  ],
  'Construction Chemicals': [
    { name: 'Tile Adhesive (20kg bag)', unit: 'bag', ...img('chemical-tile-adhesive', 'https://commons.wikimedia.org/wiki/File:Sopro_auf_Baustelle.jpg') },
    { name: 'Waterproofing Coating (20L)', unit: 'container', ...img('chemical-waterproofing', 'https://pixabay.com/photos/waterproofing-workers-7508362/') },
  ],
  Tools: [
    { name: 'Claw Hammer', unit: 'piece', ...img('tool-hammer', 'https://commons.wikimedia.org/wiki/File:Claw-hammer.jpg') },
    { name: 'Cordless Drill Machine', unit: 'piece' },
    { name: 'Measuring Tape (5m)', unit: 'piece', ...img('tool-tape', 'https://commons.wikimedia.org/wiki/File:Measuring-tape.jpg') },
  ],
  Safety: [
    { name: 'Safety Helmet', unit: 'piece' },
    { name: 'Safety Shoes', unit: 'pair' },
    { name: 'Safety Gloves', unit: 'pair', ...img('safety-gloves', 'https://commons.wikimedia.org/wiki/File:New_leather_gloves_P1000061.jpg') },
    { name: 'Safety Vest', unit: 'piece', ...img('safety-vest', 'https://commons.wikimedia.org/wiki/File:Warnweste_gelb.jpg') },
  ],
};
