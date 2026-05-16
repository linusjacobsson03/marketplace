/* eslint-disable @typescript-eslint/no-explicit-any */
import { config as loadEnv } from "dotenv";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

loadEnv({ path: path.resolve(process.cwd(), ".env.local") });
loadEnv({ path: path.resolve(process.cwd(), ".env"), override: false });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const serviceKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";

if (!url || !serviceKey) {
  console.error(
    "Saknar NEXT_PUBLIC_SUPABASE_URL eller SUPABASE_SECRET_KEY (alternativt SUPABASE_SERVICE_ROLE_KEY) i .env.local",
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

// =============================================================================
// Categories — full 4-level English taxonomy
// =============================================================================
type CatNode = { slug: string; name: string; image?: string; children?: CatNode[] };

const heroImg = (kw: string) => `https://images.unsplash.com/${kw}?auto=format&fit=crop&w=900&q=80`;

const categoryTree: CatNode[] = [
  {
    slug: "women",
    name: "Women",
    image: heroImg("photo-1485231183945-fffde7cc051e"),
    children: [
      {
        slug: "women-clothing",
        name: "Clothing",
        children: [
          { slug: "women-tops", name: "Tops & T-Shirts" },
          { slug: "women-dresses", name: "Dresses" },
          { slug: "women-skirts", name: "Skirts" },
          { slug: "women-trousers", name: "Trousers & Jeans" },
          { slug: "women-jackets", name: "Jackets & Coats" },
          { slug: "women-knitwear", name: "Sweaters & Knitwear" },
          { slug: "women-blazers", name: "Blazers & Suits" },
          { slug: "women-blouses", name: "Blouses & Shirts" },
          {
            slug: "women-activewear",
            name: "Activewear",
            children: [
              { slug: "women-sports-bras", name: "Sports Bras" },
              { slug: "women-leggings", name: "Leggings" },
              { slug: "women-running-tops", name: "Running Tops" },
              { slug: "women-training-jackets", name: "Training Jackets" },
              { slug: "women-yoga-wear", name: "Yoga Wear" },
            ],
          },
          { slug: "women-lingerie", name: "Lingerie & Underwear" },
          { slug: "women-swimwear", name: "Swimwear" },
          { slug: "women-nightwear", name: "Nightwear" },
        ],
      },
      {
        slug: "women-shoes",
        name: "Shoes",
        children: [
          { slug: "women-shoes-sneakers", name: "Sneakers" },
          { slug: "women-shoes-boots", name: "Boots" },
          { slug: "women-shoes-heels", name: "Heels" },
          { slug: "women-shoes-flats", name: "Flats" },
          { slug: "women-shoes-sandals", name: "Sandals" },
          { slug: "women-shoes-loafers", name: "Loafers" },
          { slug: "women-shoes-slippers", name: "Slippers" },
        ],
      },
      {
        slug: "women-bags",
        name: "Bags",
        children: [
          { slug: "women-handbags", name: "Handbags" },
          { slug: "women-shoulder-bags", name: "Shoulder Bags" },
          { slug: "women-backpacks", name: "Backpacks" },
          { slug: "women-clutches", name: "Clutches" },
          { slug: "women-totes", name: "Tote Bags" },
          { slug: "women-wallets", name: "Wallets" },
        ],
      },
      {
        slug: "women-accessories",
        name: "Accessories",
        children: [
          { slug: "women-jewellery", name: "Jewellery" },
          { slug: "women-watches", name: "Watches" },
          { slug: "women-sunglasses", name: "Sunglasses" },
          { slug: "women-scarves", name: "Scarves" },
          { slug: "women-belts", name: "Belts" },
          { slug: "women-hats", name: "Hats" },
          { slug: "women-hair-accessories", name: "Hair Accessories" },
        ],
      },
    ],
  },
  {
    slug: "men",
    name: "Men",
    image: heroImg("photo-1490114538077-0a7f8cb49891"),
    children: [
      {
        slug: "men-clothing",
        name: "Clothing",
        children: [
          { slug: "men-tshirts", name: "T-Shirts & Tops" },
          { slug: "men-shirts", name: "Shirts" },
          { slug: "men-trousers", name: "Trousers & Jeans" },
          { slug: "men-jackets", name: "Jackets & Coats" },
          { slug: "men-knitwear", name: "Sweaters & Knitwear" },
          { slug: "men-suits", name: "Suits & Blazers" },
          {
            slug: "men-activewear",
            name: "Activewear",
            children: [
              { slug: "men-sports-tshirts", name: "Sports T-Shirts" },
              { slug: "men-training-trousers", name: "Training Trousers" },
              { slug: "men-running-gear", name: "Running Gear" },
              { slug: "men-training-jackets", name: "Training Jackets" },
            ],
          },
          { slug: "men-underwear", name: "Underwear" },
          { slug: "men-swimwear", name: "Swimwear" },
        ],
      },
      {
        slug: "men-shoes",
        name: "Shoes",
        children: [
          { slug: "men-shoes-sneakers", name: "Sneakers" },
          { slug: "men-shoes-boots", name: "Boots" },
          { slug: "men-shoes-loafers", name: "Loafers" },
          { slug: "men-shoes-dress", name: "Dress Shoes" },
          { slug: "men-shoes-sandals", name: "Sandals" },
          { slug: "men-shoes-slippers", name: "Slippers" },
        ],
      },
      {
        slug: "men-bags",
        name: "Bags",
        children: [
          { slug: "men-backpacks", name: "Backpacks" },
          { slug: "men-briefcases", name: "Briefcases" },
          { slug: "men-wallets", name: "Wallets" },
          { slug: "men-messenger-bags", name: "Messenger Bags" },
        ],
      },
      {
        slug: "men-accessories",
        name: "Accessories",
        children: [
          { slug: "men-ties", name: "Ties & Bow Ties" },
          { slug: "men-watches", name: "Watches" },
          { slug: "men-sunglasses", name: "Sunglasses" },
          { slug: "men-belts", name: "Belts" },
          { slug: "men-cufflinks", name: "Cufflinks" },
          { slug: "men-hats", name: "Hats" },
          { slug: "men-scarves", name: "Scarves" },
        ],
      },
      {
        slug: "men-grooming",
        name: "Grooming & Care",
        children: [
          { slug: "men-grooming-face",      name: "Face Care" },
          { slug: "men-grooming-shaving",   name: "Shaving" },
          { slug: "men-grooming-hair",      name: "Hair & Beard" },
          { slug: "men-grooming-body",      name: "Body Care" },
          { slug: "men-grooming-fragrance", name: "Fragrance" },
        ],
      },
    ],
  },
  {
    slug: "kids",
    name: "Kids",
    image: heroImg("photo-1503944583220-79d8926ad5e2"),
    children: [
      {
        slug: "kids-baby",
        name: "Baby 0–24 months",
        children: [
          { slug: "kids-baby-bodysuits", name: "Bodysuits & Onesies" },
          { slug: "kids-baby-tops", name: "Tops & Sweaters" },
          { slug: "kids-baby-trousers", name: "Trousers & Leggings" },
          { slug: "kids-baby-dresses", name: "Dresses & Skirts" },
          { slug: "kids-baby-outerwear", name: "Outerwear" },
          { slug: "kids-baby-shoes", name: "Shoes & Socks" },
        ],
      },
      {
        slug: "kids-girls",
        name: "Girls 2–14 years",
        children: [
          { slug: "kids-girls-tops", name: "Tops & T-Shirts" },
          { slug: "kids-girls-dresses", name: "Dresses & Skirts" },
          { slug: "kids-girls-trousers", name: "Trousers & Leggings" },
          { slug: "kids-girls-outerwear", name: "Outerwear" },
          { slug: "kids-girls-shoes", name: "Shoes" },
          { slug: "kids-girls-accessories", name: "Accessories" },
        ],
      },
      {
        slug: "kids-boys",
        name: "Boys 2–14 years",
        children: [
          { slug: "kids-boys-tshirts", name: "T-Shirts & Tops" },
          { slug: "kids-boys-trousers", name: "Trousers & Jeans" },
          { slug: "kids-boys-shirts", name: "Shirts" },
          { slug: "kids-boys-outerwear", name: "Outerwear" },
          { slug: "kids-boys-shoes", name: "Shoes" },
          { slug: "kids-boys-accessories", name: "Accessories" },
        ],
      },
      {
        slug: "kids-teens",
        name: "Teens 14–18 years",
        children: [
          {
            slug: "kids-teens-girls",
            name: "Girls Teens",
            children: [
              { slug: "kids-teens-girls-tops", name: "Tops & Dresses" },
              { slug: "kids-teens-girls-trousers", name: "Trousers & Jeans" },
              { slug: "kids-teens-girls-outerwear", name: "Outerwear" },
            ],
          },
          {
            slug: "kids-teens-boys",
            name: "Boys Teens",
            children: [
              { slug: "kids-teens-boys-tshirts", name: "T-Shirts & Tops" },
              { slug: "kids-teens-boys-trousers", name: "Trousers & Jeans" },
              { slug: "kids-teens-boys-outerwear", name: "Outerwear" },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "home",
    name: "Home",
    image: heroImg("photo-1556909114-f6e7ad7d3136"),
    children: [
      {
        slug: "home-bedding",
        name: "Bedding & Textiles",
        children: [
          { slug: "home-bed-linen", name: "Bed Linen" },
          { slug: "home-pillows", name: "Pillows & Quilts" },
          { slug: "home-towels", name: "Towels" },
          { slug: "home-blankets", name: "Blankets & Throws" },
        ],
      },
      {
        slug: "home-decor",
        name: "Décor & Interior",
        children: [
          { slug: "home-cushions", name: "Cushions" },
          { slug: "home-candles", name: "Candles & Scents" },
          { slug: "home-rugs", name: "Rugs" },
          { slug: "home-curtains", name: "Curtains & Blinds" },
          { slug: "home-mirrors", name: "Mirrors" },
          { slug: "home-wall-art", name: "Wall Art" },
        ],
      },
      {
        slug: "home-kitchen",
        name: "Kitchen & Dining",
        children: [
          { slug: "home-tableware", name: "Tableware" },
          { slug: "home-glasses", name: "Glasses & Mugs" },
          { slug: "home-kitchen-textiles", name: "Kitchen Textiles" },
          { slug: "home-storage", name: "Storage & Organisation" },
        ],
      },
      {
        slug: "home-bathroom",
        name: "Bathroom",
        children: [
          { slug: "home-bath-textiles", name: "Bath Textiles" },
          { slug: "home-bath-accessories", name: "Bath Accessories" },
          { slug: "home-bath-storage", name: "Bathroom Storage" },
        ],
      },
    ],
  },
  {
    slug: "beauty",
    name: "Beauty",
    image: heroImg("photo-1522335789203-aabd1fc54bc9"),
    children: [
      {
        slug: "beauty-skincare",
        name: "Skincare",
        children: [
          {
            slug: "beauty-face-care",
            name: "Face Care",
            children: [
              { slug: "beauty-cleansers", name: "Cleansers & Toners" },
              { slug: "beauty-moisturisers", name: "Moisturisers" },
              { slug: "beauty-serums", name: "Serums & Treatments" },
              { slug: "beauty-eye-care", name: "Eye Care" },
              { slug: "beauty-sun-protection", name: "Sun Protection" },
            ],
          },
          {
            slug: "beauty-body-care",
            name: "Body Care",
            children: [
              { slug: "beauty-body-lotions", name: "Body Lotions" },
              { slug: "beauty-body-wash", name: "Body Wash" },
              { slug: "beauty-exfoliants", name: "Exfoliants" },
            ],
          },
          { slug: "beauty-lip-care", name: "Lip Care" },
        ],
      },
      {
        slug: "beauty-hair",
        name: "Hair Care",
        children: [
          { slug: "beauty-shampoo", name: "Shampoo & Conditioner" },
          { slug: "beauty-hair-styling", name: "Hair Styling" },
          { slug: "beauty-hair-treatments", name: "Hair Treatments" },
          { slug: "beauty-hair-accessories", name: "Hair Accessories" },
        ],
      },
      {
        slug: "beauty-makeup",
        name: "Makeup",
        children: [
          {
            slug: "beauty-face-makeup",
            name: "Face Makeup",
            children: [
              { slug: "beauty-foundation", name: "Foundation & Concealer" },
              { slug: "beauty-blush", name: "Blush & Bronzer" },
              { slug: "beauty-primers", name: "Primers" },
            ],
          },
          {
            slug: "beauty-eye-makeup",
            name: "Eye Makeup",
            children: [
              { slug: "beauty-mascara", name: "Mascara" },
              { slug: "beauty-eyeliner", name: "Eyeliner" },
              { slug: "beauty-eyeshadow", name: "Eyeshadow" },
            ],
          },
          {
            slug: "beauty-lip-makeup",
            name: "Lip Makeup",
            children: [
              { slug: "beauty-lipstick", name: "Lipstick" },
              { slug: "beauty-lip-gloss", name: "Lip Gloss" },
              { slug: "beauty-lip-liner", name: "Lip Liner" },
            ],
          },
        ],
      },
      {
        slug: "beauty-fragrance",
        name: "Fragrance",
        children: [
          { slug: "beauty-fragrance-women", name: "Women's Fragrance" },
          { slug: "beauty-fragrance-men", name: "Men's Fragrance" },
          { slug: "beauty-fragrance-unisex", name: "Unisex Fragrance" },
        ],
      },
      {
        slug: "beauty-nails",
        name: "Nail Care",
        children: [
          { slug: "beauty-nail-polish", name: "Nail Polish" },
          { slug: "beauty-nail-tools", name: "Nail Tools" },
        ],
      },
    ],
  },
];

// =============================================================================
// Märken
// =============================================================================
const brands = [
  { slug: "stockholm-supply", name: "Stockholm Supply", description: "Stilrent vardagsmode från Stockholm." },
  { slug: "nord-atelier", name: "Nord Atelier", description: "Skandinaviskt designat, gjort i Portugal." },
  { slug: "frost-co", name: "Frost & Co", description: "Funktion möter form. Tidlös design." },
  { slug: "lagom", name: "Lagom", description: "Hållbart mode utan kompromisser." },
  { slug: "bjork-bohem", name: "Björk Bohem", description: "Romantiskt och poetiskt mode." },
  { slug: "kallt-nordic", name: "Kallt Nordic", description: "Outdoor & vardag i nordiska material." },
  { slug: "stallarholmen", name: "Stallarholmen", description: "Klassisk herrelegans." },
];

// =============================================================================
// Demo-handlare
// =============================================================================
const merchantSeeds = [
  {
    slug: "studio-norden",
    store_name: "Studio Norden",
    description:
      "Curerad kollektion från oberoende nordiska designers. Hållbara material, små upplagor och hantverk i fokus.",
    banner: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1600&q=80",
    logo: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=200&q=80",
    email: "demo+studio@nordmark.test",
  },
  {
    slug: "atelier-blanc",
    store_name: "Atelier Blanc",
    description: "Modern, minimalistisk stil i naturliga material. Vi tror på kläder som håller säsong efter säsong.",
    banner: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1600&q=80",
    logo: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=200&q=80",
    email: "demo+blanc@nordmark.test",
  },
  {
    slug: "uppsala-mode",
    store_name: "Uppsala Mode",
    description: "Klassiska plagg med modern silhuett. Designat i Uppsala, sytt i Europa.",
    banner: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1600&q=80",
    logo: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=200&q=80",
    email: "demo+uppsala@nordmark.test",
  },
];

// =============================================================================
// Products — mapped to new English leaf categories
// =============================================================================
type ProdTpl = { title: string; description: string; category: string; brand: string; price: number; image: string };

const productTemplates: ProdTpl[] = [
  // Women — Clothing
  { title: "Linen Overshirt", description: "Relaxed overshirt in 100% European linen. Timeless silhouette.", category: "women-blouses", brand: "nord-atelier", price: 899, image: "photo-1517438476312-10d79c077509" },
  { title: "Midi Wrap Dress", description: "Romantic midi in viscose. High waist and flared skirt.", category: "women-dresses", brand: "bjork-bohem", price: 1199, image: "photo-1539109136881-3be0616acf4b" },
  { title: "Bohemian Maxi Dress", description: "Floor-length maxi in block-printed fabric.", category: "women-dresses", brand: "bjork-bohem", price: 1499, image: "photo-1496217590455-aa63a8350eea" },
  { title: "High-Waist Mom Jeans", description: "Vintage-inspired jeans in washed denim. 100% cotton.", category: "women-trousers", brand: "stockholm-supply", price: 999, image: "photo-1541099649105-f69ad21f3246" },
  { title: "Cashmere Knit Sweater", description: "Soft cashmere knit. Relaxed fit.", category: "women-knitwear", brand: "lagom", price: 1899, image: "photo-1576566588028-4147f3842f27" },
  { title: "Cropped Organic T-Shirt", description: "Cropped tee in organic cotton.", category: "women-tops", brand: "lagom", price: 299, image: "photo-1521572163474-6864f9cf17ab" },
  { title: "Wide-Leg Pressed Trousers", description: "Wide trousers with a centre crease. High waist.", category: "women-trousers", brand: "stockholm-supply", price: 999, image: "photo-1573879500-1d2d8b0c41bc" },
  { title: "Pleated Satin Skirt", description: "Pleated midi skirt in satin.", category: "women-skirts", brand: "bjork-bohem", price: 799, image: "photo-1583496661160-fb5886a13d44" },
  { title: "Oversized Hoodie", description: "Soft hoodie in organic cotton.", category: "women-knitwear", brand: "lagom", price: 599, image: "photo-1556821840-3a63f95609a7" },
  { title: "Classic Trench Coat", description: "Timeless trench coat with double-breasted front.", category: "women-jackets", brand: "frost-co", price: 2499, image: "photo-1539109136881-3be0616acf4b" },
  { title: "Longline Wool Coat", description: "Timeless wool coat in 90% wool blend.", category: "women-jackets", brand: "frost-co", price: 2899, image: "photo-1539109136881-3be0616acf4b" },

  // Women — Activewear
  { title: "High-Waist Training Tights", description: "High-waisted training tights with side pocket.", category: "women-leggings", brand: "kallt-nordic", price: 499, image: "photo-1506629082955-511b1aa562c8" },
  { title: "Medium-Support Sports Bra", description: "Sports bra with medium support and mesh panel.", category: "women-sports-bras", brand: "kallt-nordic", price: 349, image: "photo-1506629082955-511b1aa562c8" },
  { title: "Yoga Flow Top", description: "Lightweight yoga top with built-in support.", category: "women-yoga-wear", brand: "kallt-nordic", price: 399, image: "photo-1545205597-3d9d02c29597" },

  // Women — Swimwear
  { title: "Recycled Bikini Set", description: "Classic two-piece bikini in recycled polyester.", category: "women-swimwear", brand: "lagom", price: 499, image: "photo-1571513722275-4b41940f54b8" },

  // Women — Shoes
  { title: "White Leather Sneakers", description: "Minimalist sneakers in Italian leather.", category: "women-shoes-sneakers", brand: "nord-atelier", price: 1399, image: "photo-1542291026-7eec264c27ff" },
  { title: "Italian Suede Chelsea Boots", description: "Classic Chelsea boots in Italian suede.", category: "women-shoes-boots", brand: "frost-co", price: 2299, image: "photo-1542838132-92c53300491e" },
  { title: "Patent Leather Pumps", description: "Sharp pumps in patent leather, 7 cm heel.", category: "women-shoes-heels", brand: "stallarholmen", price: 1599, image: "photo-1543163521-1bf539c55dd2" },
  { title: "Tasselled Leather Loafers", description: "Tassel loafers in nappa leather.", category: "women-shoes-loafers", brand: "nord-atelier", price: 1299, image: "photo-1582897085656-c636d006a246" },
  { title: "Strappy Summer Sandals", description: "Open sandals with cross-strap detail.", category: "women-shoes-sandals", brand: "bjork-bohem", price: 799, image: "photo-1603487742131-4160ec999306" },

  // Women — Bags
  { title: "Structured Nappa Handbag", description: "Elegant handbag in nappa leather.", category: "women-handbags", brand: "frost-co", price: 1999, image: "photo-1584917865442-de89df76afd3" },
  { title: "Leather Crossbody Bag", description: "Small shoulder bag in soft leather.", category: "women-shoulder-bags", brand: "nord-atelier", price: 1499, image: "photo-1591561954555-607968c989ab" },
  { title: "Veg-Tan Tote Bag", description: "Spacious tote in vegetable-tanned leather.", category: "women-totes", brand: "stallarholmen", price: 1799, image: "photo-1591561954555-607968c989ab" },

  // Women — Accessories
  { title: "Cat-Eye Sunglasses", description: "Cat-eye frame sunglasses. UV400 protection.", category: "women-sunglasses", brand: "stockholm-supply", price: 499, image: "photo-1572635196237-14b3f281503f" },
  { title: "Aviator Sunglasses", description: "Classic aviator in matte brushed metal.", category: "women-sunglasses", brand: "stockholm-supply", price: 599, image: "photo-1511499767150-a48a237f0083" },
  { title: "Thin Gold Chain Necklace", description: "Delicate necklace in 18k gold-plated brass.", category: "women-jewellery", brand: "bjork-bohem", price: 599, image: "photo-1611652022419-a9419f74343d" },
  { title: "Pearl Drop Earrings", description: "Classic pearl drop earrings.", category: "women-jewellery", brand: "stallarholmen", price: 399, image: "photo-1535632787350-4e68ef0ac584" },
  { title: "Leather-Strap Watch", description: "Minimal wristwatch on a slim leather strap.", category: "women-watches", brand: "frost-co", price: 1499, image: "photo-1524805444758-089113d48a6d" },
  { title: "Veg-Tan Leather Belt", description: "Hand-stitched belt in vegetable-tanned leather.", category: "women-belts", brand: "stallarholmen", price: 499, image: "photo-1624222247344-550fb60583dc" },
  { title: "Silk Print Scarf", description: "Italian silk scarf, 90x90 cm.", category: "women-scarves", brand: "bjork-bohem", price: 699, image: "photo-1601762603339-fd61e28b698a" },
  { title: "Merino Wool Beanie", description: "Soft beanie in 100% merino wool.", category: "women-hats", brand: "lagom", price: 299, image: "photo-1517941875100-3e2cf91d4527" },

  // Men — Clothing
  { title: "Oxford Button-Down Shirt", description: "Classic Oxford shirt with button-down collar.", category: "men-shirts", brand: "stockholm-supply", price: 699, image: "photo-1564584217132-2271feaeb3c5" },
  { title: "Linen Summer Shirt", description: "Lightweight shirt in 100% European linen.", category: "men-shirts", brand: "nord-atelier", price: 899, image: "photo-1602810318383-e386cc2a3ccf" },
  { title: "Premium Organic T-Shirt", description: "Heavyweight tee in organic cotton.", category: "men-tshirts", brand: "lagom", price: 299, image: "photo-1521572163474-6864f9cf17ab" },
  { title: "Slim Selvedge Jeans", description: "Premium selvedge denim from Japan.", category: "men-trousers", brand: "stockholm-supply", price: 1599, image: "photo-1542272604-787c3835535d" },
  { title: "Slim-Fit Chinos", description: "Slim-fit chinos in heavy cotton.", category: "men-trousers", brand: "nord-atelier", price: 899, image: "photo-1551488831-00ddcb6c6bd3" },
  { title: "Cashmere Roll-Neck", description: "Soft roll-neck in 100% cashmere.", category: "men-knitwear", brand: "lagom", price: 2199, image: "photo-1551488831-00ddcb6c6bd3" },
  { title: "Merino Wool Polo", description: "Classic polo knit in merino wool.", category: "men-knitwear", brand: "stallarholmen", price: 1299, image: "photo-1593030103066-0093718fbb09" },
  { title: "Heavyweight Hoodie", description: "Thick hoodie in heavyweight cotton.", category: "men-knitwear", brand: "lagom", price: 699, image: "photo-1556821840-3a63f95609a7" },
  { title: "Relaxed Linen Jacket", description: "Lightweight linen jacket for spring and summer.", category: "men-jackets", brand: "nord-atelier", price: 1499, image: "photo-1591047139829-d91aecb6caea" },
  { title: "Classic Denim Jacket", description: "Short classic denim jacket.", category: "men-jackets", brand: "stockholm-supply", price: 1199, image: "photo-1591047139829-d91aecb6caea" },
  { title: "Navy Wool Overcoat", description: "Timeless overcoat in navy wool.", category: "men-jackets", brand: "stallarholmen", price: 3499, image: "photo-1539533018447-63fcce2678e3" },
  { title: "Italian Wool Two-Piece Suit", description: "2-button suit in Italian wool cloth.", category: "men-suits", brand: "stallarholmen", price: 4999, image: "photo-1593032465175-481ac7f401a0" },
  { title: "Relaxed Linen Blazer", description: "Unstructured linen blazer.", category: "men-suits", brand: "nord-atelier", price: 1999, image: "photo-1593030103066-0093718fbb09" },
  { title: "Retro Swim Shorts", description: "Quick-dry retro swim shorts.", category: "men-swimwear", brand: "kallt-nordic", price: 499, image: "photo-1556909114-f6e7ad7d3136" },

  // Men — Activewear
  { title: "Lightweight Running Shorts", description: "Light running shorts with inner brief.", category: "men-running-gear", brand: "kallt-nordic", price: 399, image: "photo-1551698618-1dfe5d97d256" },
  { title: "Training T-Shirt", description: "Moisture-wicking training tee.", category: "men-sports-tshirts", brand: "kallt-nordic", price: 299, image: "photo-1506629082955-511b1aa562c8" },

  // Men — Shoes
  { title: "White Italian Leather Sneakers", description: "Timeless sneakers in Italian leather.", category: "men-shoes-sneakers", brand: "nord-atelier", price: 1499, image: "photo-1542291026-7eec264c27ff" },
  { title: "Italian Suede Boots", description: "Robust boots in Italian suede.", category: "men-shoes-boots", brand: "frost-co", price: 2499, image: "photo-1542838132-92c53300491e" },
  { title: "Brogue Oxford Shoes", description: "Laced brogues in calf leather.", category: "men-shoes-dress", brand: "stallarholmen", price: 2999, image: "photo-1614252369475-531eba835eb1" },
  { title: "Classic Penny Loafers", description: "Classic penny loafers in brown leather.", category: "men-shoes-loafers", brand: "stallarholmen", price: 2199, image: "photo-1582897085656-c636d006a246" },

  // Men — Accessories
  { title: "Italian Silk Tie", description: "Classic tie in Italian silk, 7 cm wide.", category: "men-ties", brand: "stallarholmen", price: 599, image: "photo-1593030089208-3bb31fbe5a48" },
  { title: "Patterned Wool Tie", description: "Tie in wool cloth with subtle pattern.", category: "men-ties", brand: "stallarholmen", price: 549, image: "photo-1593030089208-3bb31fbe5a48" },
  { title: "Polished Brass Cufflinks", description: "Classic cufflinks in polished brass.", category: "men-cufflinks", brand: "stallarholmen", price: 499, image: "photo-1611652022419-a9419f74343d" },
  { title: "925 Silver Cufflinks", description: "Cufflinks in 925 sterling silver.", category: "men-cufflinks", brand: "stallarholmen", price: 899, image: "photo-1611652022419-a9419f74343d" },
  { title: "Dark Brown Leather Belt", description: "Belt in veg-tanned leather, brass buckle.", category: "men-belts", brand: "stallarholmen", price: 599, image: "photo-1624222247344-550fb60583dc" },
  { title: "Black Leather Belt", description: "Classic black belt in full-grain leather.", category: "men-belts", brand: "frost-co", price: 549, image: "photo-1624222247344-550fb60583dc" },
  { title: "Automatic Steel Watch", description: "Modern automatic watch with steel bracelet.", category: "men-watches", brand: "frost-co", price: 3499, image: "photo-1524805444758-089113d48a6d" },
  { title: "Polarised Wayfarer Sunglasses", description: "Timeless wayfarer with polarised lenses.", category: "men-sunglasses", brand: "stockholm-supply", price: 599, image: "photo-1511499767150-a48a237f0083" },
  { title: "Pure Cashmere Scarf", description: "Soft scarf in pure cashmere.", category: "men-scarves", brand: "lagom", price: 899, image: "photo-1601762603339-fd61e28b698a" },
  { title: "Merino Wool Beanie", description: "Classic beanie in soft merino wool.", category: "men-hats", brand: "lagom", price: 299, image: "photo-1517941875100-3e2cf91d4527" },

  // Kids — Baby
  { title: "Organic Baby Onesie", description: "Soft all-in-one in 100% organic cotton.", category: "kids-baby-bodysuits", brand: "lagom", price: 399, image: "photo-1519689680058-324335c77eba" },
  { title: "Baby Soft-Sole Sneakers", description: "Soft-soled sneakers for tiny feet.", category: "kids-baby-shoes", brand: "kallt-nordic", price: 299, image: "photo-1542291026-7eec264c27ff" },

  // Kids — Girls
  { title: "Floral Cotton Girl Dress", description: "Sweet dress in cotton with floral print.", category: "kids-girls-dresses", brand: "bjork-bohem", price: 499, image: "photo-1519689680058-324335c77eba" },

  // Kids — Boys
  { title: "Rugby-Print Boy T-Shirt", description: "T-shirt with rugby print, 100% cotton.", category: "kids-boys-tshirts", brand: "stockholm-supply", price: 199, image: "photo-1503944583220-79d8926ad5e2" },
  { title: "Slim-Fit Kids Jeans", description: "Slim-fit jeans for kids.", category: "kids-boys-trousers", brand: "stockholm-supply", price: 399, image: "photo-1541099649105-f69ad21f3246" },
  { title: "Water-Resistant Kids Jacket", description: "Water-repellent winter jacket.", category: "kids-boys-outerwear", brand: "kallt-nordic", price: 999, image: "photo-1545194445-dddb8f4487c6" },

  // Home — Bedding & Textiles
  { title: "Terry Cotton Towel 70×140", description: "Thick bath towel in 100% cotton, 600 g/m².", category: "home-towels", brand: "lagom", price: 299, image: "photo-1556909114-f6e7ad7d3136" },
  { title: "4-Pack Towel Bundle", description: "Set of 4 towels in multiple sizes.", category: "home-towels", brand: "lagom", price: 699, image: "photo-1556909114-f6e7ad7d3136" },
  { title: "Washed Linen Bedding Set", description: "Duvet cover set in washed linen, double size.", category: "home-bed-linen", brand: "nord-atelier", price: 1499, image: "photo-1631679706909-1844bbd07221" },
  { title: "Lambswool Throw Blanket", description: "Soft throw in 100% lambswool.", category: "home-blankets", brand: "frost-co", price: 999, image: "photo-1555041469-a586c61ea9bc" },

  // Home — Décor
  { title: "Brushed Brass Pillar Candle Holder", description: "Modern candle holder in matte brushed brass.", category: "home-candles", brand: "frost-co", price: 799, image: "photo-1513506003901-1e6a229e2d15" },
  { title: "Linen Cushion Cover", description: "Stonewashed linen cushion cover, 50×50 cm.", category: "home-cushions", brand: "nord-atelier", price: 349, image: "photo-1555041469-a586c61ea9bc" },
];

// =============================================================================
// Färger & storlekar
// =============================================================================
const colors = [
  { name: "Svart", hex: "#0F172A" },
  { name: "Vit", hex: "#FFFFFF" },
  { name: "Beige", hex: "#D6CDB8" },
  { name: "Blå", hex: "#274690" },
  { name: "Grå", hex: "#7E8895" },
  { name: "Brun", hex: "#7A4E2D" },
  { name: "Grön", hex: "#2F5D3A" },
];

function sizesForCategory(slug: string): string[] {
  if (slug.includes("-shoes")) return ["38", "39", "40", "41", "42", "43", "44"];
  if (slug.startsWith("kids-baby")) return ["50", "56", "62", "68", "74", "80"];
  if (slug.startsWith("kids-")) return ["98", "104", "110", "116", "122", "128", "134", "140", "146", "152"];
  if (
    slug.startsWith("home-") ||
    slug.startsWith("beauty-") ||
    slug.includes("-bags") ||
    slug.includes("-handbags") ||
    slug.includes("-shoulder-bags") ||
    slug.includes("-backpacks") ||
    slug.includes("-clutches") ||
    slug.includes("-totes") ||
    slug.includes("-wallets") ||
    slug.includes("-briefcases") ||
    slug.includes("-messenger-bags") ||
    slug.includes("-jewellery") ||
    slug.includes("-watches") ||
    slug.includes("-sunglasses") ||
    slug.includes("-scarves") ||
    slug.includes("-belts") ||
    slug.includes("-hats") ||
    slug.includes("-hair-accessories") ||
    slug.includes("-ties") ||
    slug.includes("-cufflinks") ||
    slug.includes("-candles") ||
    slug.includes("-cushions")
  ) {
    return ["One size"];
  }
  return ["XS", "S", "M", "L", "XL", "XXL"];
}

// =============================================================================
// Hjälpfunktioner
// =============================================================================
async function ensureUser(email: string, fullName: string) {
  const { data: list } = await supabase.auth.admin.listUsers();
  const existing = list?.users.find((u) => u.email === email);
  if (existing) return existing;
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password: "demo1234",
    email_confirm: true,
    user_metadata: { full_name: fullName, role: "merchant" },
  });
  if (error) throw error;
  return data.user!;
}

async function upsertCategoryNode(node: CatNode, parentId: string | null, sortOrder: number) {
  await supabase.from("categories").upsert(
    {
      slug: node.slug,
      name: node.name,
      parent_id: parentId,
      image_url: node.image ?? null,
      sort_order: sortOrder,
    },
    { onConflict: "slug" },
  );
  const { data: row } = await supabase.from("categories").select("id").eq("slug", node.slug).single();
  return row!.id as string;
}

async function recurseCats(nodes: CatNode[], parentId: string | null) {
  let order = 0;
  for (const n of nodes) {
    const id = await upsertCategoryNode(n, parentId, order++);
    if (n.children?.length) await recurseCats(n.children, id);
  }
}

// =============================================================================
// Main
// =============================================================================
async function main() {
  console.log("→ Seeding categories");
  await recurseCats(categoryTree, null);

  console.log("→ Seeding brands");
  for (const b of brands) {
    await supabase.from("brands").upsert(b, { onConflict: "slug" });
  }

  console.log("→ Seeding merchants & demo users");
  for (const ms of merchantSeeds) {
    const user = await ensureUser(ms.email, ms.store_name);
    await supabase.from("profiles").update({ role: "merchant", full_name: ms.store_name }).eq("id", user.id);
    await supabase
      .from("merchants")
      .upsert(
        {
          owner_id: user.id,
          slug: ms.slug,
          store_name: ms.store_name,
          description: ms.description,
          banner_url: ms.banner,
          logo_url: ms.logo,
          approved: true,
          onboarding_complete: true,
          stripe_account_id: `acct_demo_${ms.slug}`,
        },
        { onConflict: "owner_id" },
      );
  }

  const { data: allMerchants } = await supabase.from("merchants").select("id, slug").in(
    "slug",
    merchantSeeds.map((m) => m.slug),
  );
  const { data: allCats } = await supabase.from("categories").select("id, slug");
  const { data: allBrands } = await supabase.from("brands").select("id, slug");

  console.log("→ Rensar gamla demo-produkter");
  if (allMerchants && allMerchants.length) {
    await supabase
      .from("products")
      .delete()
      .in("merchant_id", allMerchants.map((m) => m.id));
  }

  console.log(`→ Seeding ${productTemplates.length} produkter över ${allCats?.length ?? 0} kategorier`);
  let i = 0;
  for (const t of productTemplates) {
    const cat = allCats?.find((c) => c.slug === t.category);
    if (!cat) {
      console.warn(`   ⚠ Kategori saknas: ${t.category}`);
      continue;
    }
    const brand = allBrands?.find((b) => b.slug === t.brand);
    const merchant = allMerchants?.[i % (allMerchants?.length ?? 1)];
    if (!merchant) continue;
    i++;

    const slug = `${t.title
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/å/g, "a")
      .replace(/ä/g, "a")
      .replace(/ö/g, "o")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "")}-${Math.random().toString(36).slice(2, 6)}`;

    const { data: product, error: prodErr } = await supabase
      .from("products")
      .insert({
        merchant_id: merchant.id,
        slug,
        title: t.title,
        description: t.description,
        brand_id: brand?.id ?? null,
        category_id: cat.id,
        base_price: t.price,
        status: "active",
      })
      .select("id")
      .single();
    if (prodErr || !product) {
      console.error("Produkt error", prodErr);
      continue;
    }

    const sizes = sizesForCategory(t.category);
    const colorCount = sizes[0] === "One size" ? 2 : 3;
    const colorPick = colors.slice(0, colorCount);
    const variants: any[] = [];
    for (const color of colorPick) {
      for (const size of sizes) {
        variants.push({
          product_id: product.id,
          sku: `SKU-${product.id.slice(0, 6)}-${color.name.slice(0, 1)}-${size.replace(/\s/g, "")}`,
          size,
          color: color.name,
          color_hex: color.hex,
          price: t.price,
          stock_qty: Math.floor(Math.random() * 8) + 2,
        });
      }
    }
    await supabase.from("product_variants").insert(variants);

    await supabase.from("product_images").insert([
      {
        product_id: product.id,
        url: `https://images.unsplash.com/${t.image}?auto=format&fit=crop&w=900&q=80`,
        sort_order: 0,
        alt_text: t.title,
      },
      {
        product_id: product.id,
        url: `https://images.unsplash.com/${t.image}?auto=format&fit=crop&w=900&q=85&sat=-20`,
        sort_order: 1,
        alt_text: t.title,
      },
    ]);
  }

  console.log("✓ Done");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
