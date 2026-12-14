// Sample catalogue for development and demos. Product photos are served from Unsplash
// (free to use under the Unsplash License, https://unsplash.com/license).
// Prices are in US cents.

const u = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=80`;

export const categories = [
  { name: 'Electronics', description: 'Audio, wearables, cameras and smart gadgets.', image: u('1498049794561-7780e7231661') },
  { name: 'Fashion', description: 'Everyday wardrobe essentials and statement pieces.', image: u('1445205170230-053b83016050') },
  { name: 'Beauty', description: 'Skincare, fragrance and cosmetics you will love.', image: u('1596462502278-27bfdc403348') },
  { name: 'Home & Living', description: 'Furniture, lighting and decor for calmer spaces.', image: u('1484101403633-562f891dc89a') },
  { name: 'Sports', description: 'Gear for training, running and the great outdoors.', image: u('1517836357463-d25dfeac3438') },
  { name: 'Accessories', description: 'Bags, watches, sunglasses and finishing touches.', image: u('1523275335684-37898b6baf30') },
];

export const brands = ['Aurora', 'Nordlys', 'Velvet & Co', 'Terra Home', 'Peak Athletics', 'Maison Lune', 'Voltix', 'Sable'];

const days = (n) => new Date(Date.now() + n * 86400000);

export const products = [
  // ---------- Electronics ----------
  {
    name: 'Aurora Studio Wireless Headphones', category: 'Electronics', brand: 'Aurora', price: 19900, compareAtPrice: 24900, stock: 42, featured: true, flash: days(3),
    images: [u('1505740420928-5e560c06d30e'), u('1583394838336-acd977736f90'), u('1546435770-a3e426bf472b')],
    short: 'Immersive sound with adaptive noise cancelling and 40-hour battery.',
    description: 'Studio-tuned 40 mm drivers deliver rich, detailed sound while adaptive noise cancelling blocks out the world. Memory-foam ear cushions keep you comfortable on long flights, and a quick 10-minute charge gives you 5 hours of playback.',
    specs: { 'Battery life': '40 hours', Connectivity: 'Bluetooth 5.3, 3.5 mm', 'Noise cancelling': 'Adaptive ANC', Weight: '250 g', Warranty: '2 years' },
    variants: [{ color: 'Midnight Black', colorHex: '#111827', stock: 20 }, { color: 'Pearl White', colorHex: '#f3f4f6', stock: 14 }, { color: 'Sage', colorHex: '#84a98c', stock: 8 }],
  },
  {
    name: 'Voltix Pro True Wireless Earbuds', category: 'Electronics', brand: 'Voltix', price: 12900, compareAtPrice: 15900, stock: 75, featured: true,
    images: [u('1590658268037-6bf12165a8df'), u('1606220588913-b3aacb4d2f46')],
    short: 'Pocket-size earbuds with spatial audio and wireless charging case.',
    description: 'Crystal-clear calls with six beamforming microphones, spatial audio for movies and music, and IPX5 sweat resistance for workouts. The compact case supports wireless charging and adds 24 hours of listening time.',
    specs: { 'Battery life': '8 h (32 h with case)', 'Water resistance': 'IPX5', Charging: 'USB-C & Qi wireless', Microphones: '6' },
  },
  {
    name: 'Aurora Smartwatch Series 5', category: 'Electronics', brand: 'Aurora', price: 29900, stock: 30, featured: true,
    images: [u('1579586337278-3befd40fd17a'), u('1508685096489-7aacd43bd3b1')],
    short: 'Health tracking, GPS and a bright always-on AMOLED display.',
    description: 'Track heart rate, sleep, blood oxygen and over 100 workout types. Built-in GPS maps your runs without your phone, and the sapphire-coated display stays readable in direct sunlight. Up to 7 days battery life.',
    specs: { Display: '1.4" AMOLED always-on', GPS: 'Dual-band', 'Battery life': 'Up to 7 days', 'Water resistance': '5 ATM' },
    variants: [{ size: '41 mm', color: 'Graphite', colorHex: '#374151', stock: 12 }, { size: '45 mm', color: 'Graphite', colorHex: '#374151', stock: 10 }, { size: '41 mm', color: 'Rose Gold', colorHex: '#e8b4a0', stock: 8 }],
  },
  {
    name: 'Nordlys Instant Film Camera', category: 'Electronics', brand: 'Nordlys', price: 8900, compareAtPrice: 10900, stock: 25, flash: days(3),
    images: [u('1526170375885-4d8ecf77b99f'), u('1495121553079-4c61bcce1894')],
    short: 'Retro-styled instant camera that prints memories in seconds.',
    description: 'Point, shoot and hold a real print in seconds. Automatic exposure, a built-in flash and a selfie mirror make every shot easy, while the vintage-inspired body looks great on any shelf.',
    specs: { 'Film type': 'Instant mini film', Focus: '0.3 m to infinity', Power: '2 × AA batteries', Weight: '310 g' },
  },
  {
    name: 'Voltix Smart Home Speaker', category: 'Electronics', brand: 'Voltix', price: 9900, stock: 50,
    images: [u('1543512214-318c7553f230'), u('1589003077984-894e133dabab')],
    short: '360° room-filling sound with voice assistant built in.',
    description: 'Fill any room with balanced 360° sound. Control your smart home, set timers and stream music with simple voice commands. Pair two speakers for true stereo.',
    specs: { Audio: '360° omnidirectional', Connectivity: 'Wi-Fi, Bluetooth 5.0', Microphones: '4 far-field', Power: 'AC adapter' },
  },
  {
    name: 'Nordlys Mechanical Keyboard', category: 'Electronics', brand: 'Nordlys', price: 13900, stock: 4,
    images: [u('1587829741301-dc798b83add3'), u('1618384887929-16ec33fab9ef')],
    short: 'Hot-swappable 75% keyboard with tactile switches and RGB.',
    description: 'A compact 75% layout with gasket-mounted plate for a soft, satisfying typing feel. Hot-swappable switches, PBT keycaps and per-key RGB lighting. Connect by USB-C, Bluetooth or 2.4 GHz.',
    specs: { Layout: '75% (84 keys)', Switches: 'Tactile brown, hot-swap', Connectivity: 'USB-C, Bluetooth, 2.4 GHz', Battery: '4000 mAh' },
  },
  {
    name: 'Aurora UltraBook 14', category: 'Electronics', brand: 'Aurora', price: 109900, compareAtPrice: 124900, stock: 12, featured: true,
    images: [u('1496181133206-80ce9b88a853'), u('1517336714731-489689fd1ca8')],
    short: 'Featherweight 14" laptop with all-day battery and 2.8K display.',
    description: 'At just 1.2 kg, the UltraBook 14 goes wherever you do. A vivid 2.8K OLED display, 16 GB of memory and a fast 1 TB SSD power through creative work, while the battery lasts a full working day.',
    specs: { Display: '14" 2.8K OLED', Memory: '16 GB', Storage: '1 TB SSD', Weight: '1.2 kg', 'Battery life': 'Up to 15 hours' },
  },
  {
    name: 'Voltix 6.5" Smartphone X2', category: 'Electronics', brand: 'Voltix', price: 69900, stock: 18,
    images: [u('1511707171634-5f897ff02aa9'), u('1592899677977-9c10ca588bbd')],
    short: 'Triple-camera flagship with a 120 Hz display.',
    description: 'A 50 MP triple-camera system captures sharp detail day and night. The 120 Hz display makes scrolling silky smooth, and fast 65 W charging takes you from 0 to 80% in 25 minutes.',
    specs: { Display: '6.5" 120 Hz AMOLED', Camera: '50 + 12 + 8 MP', Storage: '256 GB', Charging: '65 W wired' },
    variants: [{ color: 'Obsidian', colorHex: '#1f2937', stock: 10 }, { color: 'Glacier Blue', colorHex: '#93c5fd', stock: 8 }],
  },

  // ---------- Fashion ----------
  {
    name: 'Essential Organic Cotton T-Shirt', category: 'Fashion', brand: 'Maison Lune', price: 2900, stock: 160,
    images: [u('1521572163474-6864f9cf17ab'), u('1583743814966-8936f5b7be1a')],
    short: 'A heavyweight everyday tee made from 100% organic cotton.',
    description: 'Cut from soft, heavyweight organic cotton with a relaxed fit that keeps its shape wash after wash. The perfect foundation for any outfit.',
    specs: { Material: '100% organic cotton, 220 gsm', Fit: 'Relaxed', Care: 'Machine wash cold' },
    variants: ['S', 'M', 'L', 'XL'].flatMap((size) => [
      { size, color: 'White', colorHex: '#ffffff', stock: 20 },
      { size, color: 'Black', colorHex: '#111111', stock: 20 },
    ]),
  },
  {
    name: 'Classic Leather Biker Jacket', category: 'Fashion', brand: 'Sable', price: 24900, compareAtPrice: 32900, stock: 22, featured: true, flash: days(3),
    images: [u('1551028719-00167b16eac5'), u('1520975954732-35dd22299614')],
    short: 'Timeless biker jacket in buttery-soft lambskin leather.',
    description: 'Crafted from supple lambskin with silver-tone hardware, an asymmetric zip and a quilted satin lining. Designed to soften and develop character with every wear.',
    specs: { Material: '100% lambskin leather', Lining: 'Quilted satin', Closure: 'Asymmetric zip', Care: 'Specialist leather clean' },
    variants: ['S', 'M', 'L'].map((size) => ({ size, color: 'Black', colorHex: '#111111', stock: 7 })),
  },
  {
    name: 'Floral Midi Wrap Dress', category: 'Fashion', brand: 'Maison Lune', price: 7900, stock: 40,
    images: [u('1595777457583-95e059d581b8'), u('1572804013309-59a88b7e92f1')],
    short: 'Flowing wrap dress with a flattering tie waist.',
    description: 'A lightweight, breathable viscose dress with a wrap silhouette, flutter sleeves and a midi hem. Effortless for summer weddings and weekend brunches alike.',
    specs: { Material: '100% viscose', Length: 'Midi', Fit: 'True to size', Care: 'Hand wash' },
    variants: ['XS', 'S', 'M', 'L'].map((size) => ({ size, color: 'Blush Floral', colorHex: '#f9a8d4', stock: 10 })),
  },
  {
    name: 'Slim Fit Selvedge Jeans', category: 'Fashion', brand: 'Sable', price: 8900, stock: 70,
    images: [u('1542272604-787c3835535d'), u('1604176354204-9268737828e4')],
    short: 'Japanese selvedge denim in a modern slim fit.',
    description: 'Rigid 14 oz Japanese selvedge denim that fades beautifully over time. A modern slim fit through the thigh with a tapered leg.',
    specs: { Material: '100% cotton selvedge denim, 14 oz', Fit: 'Slim tapered', Rise: 'Mid' },
    variants: ['30', '32', '34', '36'].map((size) => ({ size, color: 'Indigo', colorHex: '#1e3a8a', stock: 17 })),
  },
  {
    name: 'Cloudstep Everyday Sneakers', category: 'Fashion', brand: 'Peak Athletics', price: 11900, compareAtPrice: 13900, stock: 64, featured: true,
    images: [u('1542291026-7eec264c27ff'), u('1460353581641-37baddab0fa2')],
    short: 'Lightweight knit sneakers with all-day cushioning.',
    description: 'A breathable knit upper, responsive foam midsole and grippy rubber outsole make these the most comfortable sneakers you will own.',
    specs: { Upper: 'Recycled knit', Midsole: 'Responsive foam', Weight: '260 g (UK 8)' },
    variants: ['7', '8', '9', '10', '11'].map((size) => ({ size, color: 'Crimson', colorHex: '#dc2626', stock: 12 })),
  },
  {
    name: 'Merino Wool Beanie', category: 'Fashion', brand: 'Nordlys', price: 3500, stock: 3,
    images: [u('1576871337622-98d48d1cf531')],
    short: 'Soft, itch-free merino beanie for cold mornings.',
    description: 'Knitted from extra-fine merino wool that regulates temperature and never itches. A classic ribbed design with a fold-over cuff.',
    specs: { Material: '100% extra-fine merino wool', Size: 'One size' },
  },

  // ---------- Beauty ----------
  {
    name: 'Velvet Rose Eau de Parfum', category: 'Beauty', brand: 'Velvet & Co', price: 8900, compareAtPrice: 11000, stock: 35, featured: true, flash: days(3),
    images: [u('1541643600914-78b084683601'), u('1592945403244-b3fbafd7f539')],
    short: 'A romantic blend of Damask rose, pink pepper and amber.',
    description: 'Opening with sparkling pink pepper and bergamot, Velvet Rose reveals a heart of Damask rose before settling into warm amber and musk. Long-lasting and unforgettable.',
    specs: { Volume: '50 ml', Concentration: 'Eau de Parfum', 'Top notes': 'Pink pepper, bergamot', 'Base notes': 'Amber, musk' },
  },
  {
    name: 'Hydra Glow Vitamin C Serum', category: 'Beauty', brand: 'Velvet & Co', price: 4200, stock: 90,
    images: [u('1620916566398-39f1143ab7be'), u('1608248543803-ba4f8c70ae0b')],
    short: 'Brightening serum with 15% vitamin C and hyaluronic acid.',
    description: 'A lightweight serum that visibly brightens and evens skin tone while hyaluronic acid locks in hydration. Suitable for all skin types. Dermatologist tested.',
    specs: { Volume: '30 ml', 'Key ingredients': '15% vitamin C, hyaluronic acid, vitamin E', 'Skin type': 'All' },
  },
  {
    name: 'Satin Matte Lipstick Set', category: 'Beauty', brand: 'Velvet & Co', price: 3600, stock: 55,
    images: [u('1586495777744-4413f21062fa')],
    short: 'Four long-wear shades with a comfortable satin-matte finish.',
    description: 'A curated set of four everyday shades from soft nude to classic red. Enriched with shea butter for comfort that lasts up to 8 hours.',
    specs: { Contents: '4 × 3.5 g', Finish: 'Satin matte', Wear: 'Up to 8 hours' },
  },
  {
    name: 'Botanical Skincare Ritual Kit', category: 'Beauty', brand: 'Terra Home', price: 6800, compareAtPrice: 8500, stock: 28,
    images: [u('1556228578-8c89e6adf883')],
    short: 'Cleanser, toner and moisturiser powered by botanicals.',
    description: 'A complete three-step routine made with plant-based ingredients: a gentle gel cleanser, a balancing rose toner and a lightweight daily moisturiser.',
    specs: { Contents: 'Cleanser 150 ml, Toner 100 ml, Moisturiser 50 ml', Vegan: 'Yes', 'Cruelty free': 'Yes' },
  },
  {
    name: 'Professional Makeup Brush Set', category: 'Beauty', brand: 'Maison Lune', price: 4900, stock: 2,
    images: [u('1512496015851-a90fb38ba796')],
    short: '12 ultra-soft synthetic brushes with a vegan leather roll.',
    description: 'Everything you need for a flawless face and eye look. Dense, ultra-soft synthetic bristles blend powders and creams beautifully.',
    specs: { Pieces: '12 brushes + roll case', Bristles: 'Synthetic, vegan' },
  },

  // ---------- Home & Living ----------
  {
    name: 'Terra Ceramic Table Lamp', category: 'Home & Living', brand: 'Terra Home', price: 11900, stock: 20, featured: true,
    images: [u('1507473885765-e6ed057f782c'), u('1513506003901-1e6a229e2d15')],
    short: 'Hand-glazed ceramic base with a natural linen shade.',
    description: 'Each lamp base is thrown and glazed by hand, so no two are exactly alike. Paired with a natural linen shade for warm, diffused light.',
    specs: { Height: '52 cm', Base: 'Hand-glazed ceramic', Shade: 'Linen', Bulb: 'E27, LED recommended' },
  },
  {
    name: 'Nordic Lounge Armchair', category: 'Home & Living', brand: 'Terra Home', price: 44900, compareAtPrice: 52900, stock: 8,
    images: [u('1567538096630-e0c55bd6374c'), u('1586023492125-27b2c045efd7')],
    short: 'Mid-century armchair in solid oak and boucle fabric.',
    description: 'A sculptural armchair with a solid oak frame and deep, supportive cushions upholstered in textured boucle. Comfortable enough for long reads, beautiful enough to be the centrepiece of a room.',
    specs: { Dimensions: 'W 76 × D 82 × H 78 cm', Frame: 'Solid oak', Upholstery: 'Boucle', 'Assembly': 'Legs attach in minutes' },
  },
  {
    name: 'Stoneware Coffee Mug Set', category: 'Home & Living', brand: 'Terra Home', price: 3900, stock: 80,
    images: [u('1514228742587-6b1558fcca3d'), u('1577937927133-66ef06acdf18')],
    short: 'Set of four speckled stoneware mugs.',
    description: 'Generously sized 350 ml mugs with a reactive speckled glaze. Dishwasher and microwave safe.',
    specs: { Contents: '4 mugs', Capacity: '350 ml each', Care: 'Dishwasher & microwave safe' },
  },
  {
    name: 'Soy Wax Scented Candle Trio', category: 'Home & Living', brand: 'Velvet & Co', price: 4500, stock: 60,
    images: [u('1602874801007-bd458bb1b8b6'), u('1603006905003-be475563bc59')],
    short: 'Three hand-poured candles: fig, cedar and sea salt.',
    description: 'Hand-poured soy wax candles with cotton wicks for a clean, even burn. Each candle burns for approximately 40 hours.',
    specs: { Contents: '3 × 200 g', 'Burn time': '~40 hours each', Wax: '100% soy' },
  },
  {
    name: 'Linen Bedding Set', category: 'Home & Living', brand: 'Nordlys', price: 15900, stock: 26,
    images: [u('1522771739844-6a9f6d5f14af'), u('1505693416388-ac5ce068fe85')],
    short: 'Stonewashed French linen duvet cover and pillowcases.',
    description: 'Breathable, temperature-regulating French linen that gets softer with every wash. Includes a duvet cover and two pillowcases.',
    specs: { Material: '100% French linen', Includes: 'Duvet cover + 2 pillowcases', Care: 'Machine wash 40°C' },
    variants: [{ size: 'Double', color: 'Oat', colorHex: '#d6c7a1', stock: 9 }, { size: 'King', color: 'Oat', colorHex: '#d6c7a1', stock: 9 }, { size: 'King', color: 'Sage', colorHex: '#84a98c', stock: 8 }],
  },
  {
    name: 'Potted Monstera Plant', category: 'Home & Living', brand: 'Terra Home', price: 5500, stock: 15,
    images: [u('1485955900006-10f4d324d411'), u('1459411552884-841db9b3cc2a')],
    short: 'An easy-care statement plant in a ceramic pot.',
    description: 'A lush, healthy Monstera deliciosa supplied in a matte ceramic pot. Thrives in bright, indirect light and needs watering just once a week.',
    specs: { Height: '60-70 cm including pot', Pot: 'Matte ceramic, 17 cm', Light: 'Bright, indirect' },
  },

  // ---------- Sports ----------
  {
    name: 'Peak Pro Yoga Mat', category: 'Sports', brand: 'Peak Athletics', price: 6900, stock: 45, featured: true,
    images: [u('1601925260368-ae2f83cf8b7f'), u('1592432678016-e910b452f9a2')],
    short: 'Non-slip natural rubber mat with alignment lines.',
    description: 'A 5 mm natural rubber mat with a grippy polyurethane top layer that stays non-slip even during hot yoga. Laser-etched alignment lines help perfect your poses.',
    specs: { Thickness: '5 mm', Dimensions: '183 × 68 cm', Material: 'Natural rubber + PU' },
  },
  {
    name: 'Adjustable Dumbbell Pair', category: 'Sports', brand: 'Peak Athletics', price: 27900, compareAtPrice: 32900, stock: 10,
    images: [u('1517836357463-d25dfeac3438'), u('1638536532686-d610adfc8e5c')],
    short: 'Replace 15 sets of weights with one compact pair.',
    description: 'Dial from 2.5 kg to 24 kg in seconds. A space-saving solution for complete home strength training.',
    specs: { 'Weight range': '2.5-24 kg each', Increments: '15 settings', Includes: '2 dumbbells + trays' },
  },
  {
    name: 'Insulated Steel Water Bottle', category: 'Sports', brand: 'Peak Athletics', price: 3200, stock: 120,
    images: [u('1602143407151-7111542de6e8'), u('1523362628745-0c100150b504')],
    short: 'Keeps drinks cold 24 h or hot 12 h.',
    description: 'Double-wall vacuum insulated stainless steel with a leak-proof lid. Fits most cup holders and is completely BPA free.',
    specs: { Capacity: '750 ml', Material: '18/8 stainless steel', Insulation: 'Cold 24 h / hot 12 h' },
    variants: [{ color: 'Forest', colorHex: '#166534', stock: 40 }, { color: 'Sand', colorHex: '#e7d7b5', stock: 40 }, { color: 'Charcoal', colorHex: '#374151', stock: 40 }],
  },
  {
    name: 'Trail Running Shoes', category: 'Sports', brand: 'Peak Athletics', price: 13900, stock: 48,
    images: [u('1606107557195-0e29a4b5b4aa'), u('1491553895911-0055eca6402d')],
    short: 'Aggressive grip and protective cushioning for any trail.',
    description: 'Deep 5 mm lugs bite into mud and loose rock while a rock plate protects underfoot. Breathable mesh upper with reinforced toe cap.',
    specs: { Drop: '6 mm', Lugs: '5 mm', Weight: '290 g (UK 8)' },
    variants: ['7', '8', '9', '10', '11'].map((size) => ({ size, color: 'Volt', colorHex: '#bef264', stock: 10 })),
  },
  {
    name: 'Pro Carbon Tennis Racket', category: 'Sports', brand: 'Peak Athletics', price: 18900, stock: 14,
    images: [u('1622279457486-62dcc4a431d6')],
    short: 'Lightweight carbon frame for power and control.',
    description: 'A 290 g graphite frame with an open string pattern for effortless spin and power. Supplied strung with a protective cover.',
    specs: { Weight: '290 g unstrung', 'Head size': '100 sq in', Balance: '320 mm' },
  },

  // ---------- Accessories ----------
  {
    name: 'Minimalist Leather Watch', category: 'Accessories', brand: 'Sable', price: 15900, compareAtPrice: 19900, stock: 33, featured: true,
    images: [u('1523275335684-37898b6baf30'), u('1524592094714-0f0654e20314')],
    short: 'Clean dial, sapphire crystal and Italian leather strap.',
    description: 'A refined everyday watch with a Japanese quartz movement, scratch-resistant sapphire crystal and a vegetable-tanned Italian leather strap.',
    specs: { Case: '40 mm stainless steel', Glass: 'Sapphire crystal', Movement: 'Japanese quartz', 'Water resistance': '5 ATM' },
  },
  {
    name: 'Polarised Aviator Sunglasses', category: 'Accessories', brand: 'Sable', price: 9900, stock: 50,
    images: [u('1572635196237-14b3f281503f'), u('1511499767150-a48a237f0083')],
    short: 'Classic aviators with polarised UV400 lenses.',
    description: 'Lightweight metal frames with polarised lenses that cut glare and block 100% of UVA/UVB rays. Includes a protective case.',
    specs: { Lens: 'Polarised, UV400', Frame: 'Metal alloy', Includes: 'Case & cleaning cloth' },
  },
  {
    name: 'Everyday Leather Tote Bag', category: 'Accessories', brand: 'Maison Lune', price: 18900, stock: 19,
    images: [u('1584917865442-de89df76afd3'), u('1590874103328-eac38a683ce7')],
    short: 'Roomy full-grain leather tote with laptop sleeve.',
    description: 'A structured full-grain leather tote that fits a 14" laptop, with an interior zip pocket and magnetic closure. Ages beautifully over time.',
    specs: { Material: 'Full-grain leather', Dimensions: '38 × 30 × 14 cm', 'Laptop sleeve': 'Up to 14"' },
    variants: [{ color: 'Cognac', colorHex: '#9a5b2a', stock: 10 }, { color: 'Black', colorHex: '#111111', stock: 9 }],
  },
  {
    name: 'Urban Commuter Backpack', category: 'Accessories', brand: 'Nordlys', price: 11900, compareAtPrice: 13900, stock: 37,
    images: [u('1553062407-98eeb64c6a62'), u('1622560480605-d83c853bc5c3')],
    short: 'Water-resistant 22 L backpack with padded laptop sleeve.',
    description: 'Made from recycled water-resistant fabric with a padded 16" laptop compartment, hidden anti-theft pocket and luggage pass-through.',
    specs: { Capacity: '22 L', Material: 'Recycled polyester', 'Laptop sleeve': 'Up to 16"' },
  },
  {
    name: 'Slim RFID Card Wallet', category: 'Accessories', brand: 'Sable', price: 3900, stock: 0,
    images: [u('1627123424574-724758594e93')],
    short: 'Ultra-slim leather wallet with RFID protection.',
    description: 'Carries up to 8 cards and folded notes in a slim profile. RFID-blocking lining protects your contactless cards.',
    specs: { Capacity: '8 cards + notes', Material: 'Full-grain leather', RFID: 'Blocking lining' },
  },
];

export const reviewTemplates = [
  { rating: 5, title: 'Absolutely love it', comment: 'Exceeded my expectations. The quality is outstanding and it arrived quickly and well packaged.' },
  { rating: 5, title: 'Worth every penny', comment: 'I have been using this daily for weeks and it still feels brand new. Highly recommend.' },
  { rating: 4, title: 'Great quality', comment: 'Very happy with the purchase. Only small niggle is that I wish there were more colour options.' },
  { rating: 4, title: 'Really good', comment: 'Looks exactly like the photos and works great. Delivery took a day longer than expected.' },
  { rating: 3, title: 'Decent', comment: 'It does the job, but I expected slightly better finishing for the price.' },
  { rating: 5, title: 'Perfect gift', comment: 'Bought this as a present and they loved it. The packaging felt premium too.' },
  { rating: 2, title: 'Not for me', comment: 'The product is fine but it did not suit my needs. Returns process was easy though.' },
];
