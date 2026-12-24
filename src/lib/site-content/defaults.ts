import { PRODUCTS, REVIEWS, SHOWROOM_INFO } from "@/data/products";
import { SAMPLE_REVIEWS } from "@/data/sampleReviews";
import { SHOP_CATEGORIES } from "@/data/categories";
import type { SiteContent } from "@/lib/site-content/schema";

/**
 * The homepage exactly as designed. Sections that have not been edited in the
 * admin (no row in site_content) render these values, so the site looks the
 * same with an empty or unreachable database.
 */

const SAMPLE_PRODUCT_IDS = [
  "aurelia-wave-sofa",
  "cloudcomfort-motorized-recliner",
  "serenity-tufted-king-bed",
  "italian-marble-dining-table",
  "bespoke-motorized-curtains",
];

const defaultTestimonials = [
  ...REVIEWS.map((r) => ({ author: r.author, product: r.productName, rating: r.rating, comment: r.comment })),
  ...SAMPLE_PRODUCT_IDS.flatMap((id) => {
    const review = SAMPLE_REVIEWS[id]?.[0];
    const product = PRODUCTS.find((p) => p.id === id);
    return review && product
      ? [{ author: review.author, product: product.name, rating: review.rating, comment: review.comment }]
      : [];
  }),
];

const BED_PHOTO = "/images/796767853_18093958568640692_8492671734547745348_n.webp";

export const DEFAULT_SITE_CONTENT: SiteContent = {
  hero: {
    eyebrow: "NEW ARRIVALS",
    title: "New Designs.",
    ctaText: "Shop Now",
    ctaHref: "/collections/new-designs",
    desktopVideo: "/hero.mp4",
    desktopPoster: "/images/hero-poster.jpg",
    mobileVideo: "/story.mp4",
    mobilePoster: "/images/hero-poster-mobile.jpg",
  },

  promoSlides: {
    enabled: true,
    slides: [
      {
        titleLine1: "Pieces Everyone’s",
        titleLine2: "Bringing Home",
        label: "Shop Bestsellers",
        href: "/collections/best-sellers",
        left: { src: "/images/catalogue-recliner-featured.jpg", alt: "Recliner sofa in a warm living room" },
        right: { src: "/images/bedroom-space.jpg", alt: "Wooden bed with premium linen" },
      },
    ],
  },

  festiveOffer: {
    enabled: true,
    eyebrow: "Celebrating",
    heading: "Diwali",
    saleLabel: "Festive Sale",
    tagline: "Deals that shine",
    taglineBold: "brighter than the diyas!",
    offers: [
      {
        sealTop: "Pay",
        sealBottom: "₹5,000",
        title: "Get Power Lift Recliner",
        worth: "₹35,000",
        note: "*On purchase of ₹1,50,000",
        image: { src: "/images/catalogue-recliner-featured.jpg", alt: "Power lift recliner" },
      },
      {
        sealTop: "Get",
        sealBottom: "Free",
        title: "Marble Coffee Table",
        worth: "₹6,500",
        note: "*On purchase of ₹1,00,000",
        image: { src: "/images/plinth-table.jpg", alt: "Marble coffee table" },
      },
    ],
    image: { src: "/images/mf-fluted-luxury-lounge.jpg", alt: "Luxury lounge seating" },
    perks: ["Free Delivery", "Free Installation", "Easy EMI"],
    terms: "*T&C Apply",
  },

  addOnSale: {
    enabled: true,
    headingTop: "Add-On",
    headingAccent: "Sale",
    subtitle: "Buy the hero piece, save on what completes the room.",
    columns: [
      {
        tags: ["Sofa", "Recliner"],
        href: "/sofas-kurnool",
        image: { src: "/images/mf-signature-curved-living.jpg", alt: "Sofa and recliner set" },
        discount: "10%",
        addOnLabel: "On Coffee Table",
        addOnImage: { src: "/images/plinth-table.jpg", alt: "Coffee table" },
      },
      {
        tags: ["Dining"],
        href: "/dining-tables-kurnool",
        image: { src: "/images/dining-space.jpg", alt: "Dining table set" },
        discount: "10%",
        addOnLabel: "On Side Board & Crockery Unit",
        addOnImage: { src: "/images/mf-showroom-gallery-wood.jpg", alt: "Wooden crockery unit" },
      },
      {
        tags: ["Bed"],
        href: "/beds-cots-kurnool",
        image: { src: BED_PHOTO, alt: "Wooden bed" },
        discount: "10%",
        addOnLabel: "On Mattress, Bedside Table or Wardrobe",
        addOnImage: { src: "/images/bedroom-space.jpg", alt: "Mattress and bedside table" },
      },
      {
        tags: ["Curtains"],
        href: "/curtains-blinds-kurnool",
        image: { src: "/images/banner-living.jpg", alt: "Living room curtains" },
        discount: "10%",
        addOnLabel: "On Decor & Lamps",
        addOnImage: { src: "/images/hashira-lamp.jpg", alt: "Designer lamp" },
      },
    ],
  },

  dealBanner: {
    enabled: true,
    eyebrow: "Limited Time Deal",
    saleBadge: "Royal Festive Sale",
    saleOff: "Upto 70% OFF",
    cashbackBold: "2% Cashback",
    cashbackText: "on UPI Payments",
    emiTitle: "No Cost EMI 3 & 6 Months",
    emiOn: "available on",
    banks: ["HDFC", "ICICI", "SBI", "AXIS"],
    banksMore: "+More",
    timerMode: "daily",
    timerEndsAt: "",
    terms: "*T&C, Min Purchase of Rs.5000/- and above",
  },

  popularCategories: {
    enabled: true,
    heading: "Popular Categories",
    items: SHOP_CATEGORIES.filter((c) => c.inCircles !== false).map((c) => ({
      label: c.label,
      href: c.href,
      image: c.image,
    })),
  },

  productRows: {
    newDesigns: { enabled: true, title: "New Designs" },
    bestSellers: { enabled: true, title: "Best Sellers" },
    onlineExclusive: { enabled: true, title: "Online Exclusive" },
  },

  atmosphere: {
    enabled: true,
    banners: [
      {
        title: "Living.",
        description: "Handcrafted modular seating, German motorized recliners, and curved statement loungers.",
        href: "/sofas-kurnool",
        linkText: "Shop Living",
        image: { src: "/images/banner-living.jpg", alt: "Living Atmosphere Mallikarjuna Furniture World" },
        objectPosition: "center top",
        background: "#85705C",
        category: "sofas",
        productIds: [
          "contemporary-comfort-sofa",
          "cloudcomfort-motorized-recliner",
          "aurelia-wave-sofa",
          "royal-navy-tufted-suite",
          "penthouse-modular-sectional",
          "elysian-grand-living-suite",
        ],
      },
      {
        title: "Bedroom.",
        description: "Solid Burma teakwood king cots with German gas-lift hydraulic storage and custom headboards.",
        href: "/beds-cots-kurnool",
        linkText: "Shop Bedroom",
        image: { src: "/images/bedroom-banner-light.jpg", alt: "Bedroom Atmosphere Mallikarjuna Furniture World" },
        objectPosition: "center center",
        background: "#9E8B76",
        category: "beds",
        productIds: ["serenity-tufted-king-bed", "heritage-teakwood-king-cot"],
      },
      {
        title: "Office.",
        description: "Statement lounge seating and stone-top tables for studies, home offices and executive suites.",
        href: "/category/study-office",
        linkText: "Shop Office",
        image: { src: "/images/dining-space.jpg", alt: "Office Atmosphere Mallikarjuna Furniture World" },
        objectPosition: "center 55%",
        background: "#524535",
        category: "study-office",
        productIds: [],
      },
      {
        title: "Dining.",
        description: "Monolithic Italian marble and solid teak dining tables with sculptural ergonomic chairs.",
        href: "/dining-tables-kurnool",
        linkText: "Shop Dining",
        image: { src: "/images/lookbook.jpg", alt: "Dining Atmosphere Mallikarjuna Furniture World" },
        objectPosition: "center 60%",
        background: "#86745F",
        category: "dining",
        productIds: ["italian-marble-dining-table"],
      },
    ],
  },

  shopByLook: {
    enabled: true,
    heading: "Shop By Look",
    looks: [
      { title: "Power Recliners", href: "/recliners-kurnool", poster: "/images/catalogue-recliner-featured.jpg", video: "", instagram: "" },
      { title: "Wooden Queen Bed", href: "/beds-cots-kurnool", poster: BED_PHOTO, video: "", instagram: "" },
      { title: "Family Dining Sets", href: "/dining-tables-kurnool", poster: "/images/dining-space.jpg", video: "", instagram: "" },
      { title: "Signature Living", href: "/sofas-kurnool", poster: "/images/hero-poster-mobile.jpg", video: "/story.mp4", instagram: "" },
      { title: "Fluted Lounge Sofa", href: "/sofas-kurnool", poster: "/images/mf-fluted-luxury-lounge.jpg", video: "", instagram: "" },
      { title: "Bedroom Makeover", href: "/beds-cots-kurnool", poster: "/images/bedroom-space.jpg", video: "", instagram: "" },
      { title: "Curtains & Blinds", href: "/curtains-blinds-kurnool", poster: "/images/banner-living.jpg", video: "", instagram: "" },
    ],
  },

  faqs: {
    enabled: true,
    heading: "Frequently Asked Questions",
    items: [
      {
        question: "How do I buy a product from the website?",
        answer:
          "Add the pieces you like to your Inquiry List, or tap Inquiry on any product. Our team will confirm the price, finish, size and delivery date with you on WhatsApp before anything is finalised.",
      },
      {
        question: "Can I see the furniture before buying?",
        answer: `Yes. Most designs are on display at our Kurnool showroom, open ${SHOWROOM_INFO.timing}. You can sit on the sofas, try the recliners and check fabrics and wood finishes in person.`,
      },
      {
        question: "Can I customise the size, fabric or colour?",
        answer:
          "Yes. Most sofas, beds and dining sets can be made in different sizes, fabrics, leatherettes and wood finishes. Share your room size and preferences on WhatsApp and we will suggest the best options.",
      },
      {
        question: "Do you deliver and install the furniture?",
        answer:
          "Yes. We deliver and install across Kurnool and nearby towns in Rayalaseema. For other locations, message us with your pincode and we will confirm delivery charges and timelines.",
      },
      {
        question: "Is No Cost EMI available?",
        answer:
          "Yes. No Cost EMI for 3 and 6 months is available on select bank cards for purchases of ₹5,000 and above. Terms and conditions apply; our team will share the eligible banks when you enquire.",
      },
      {
        question: "What warranty do I get?",
        answer:
          "Warranty depends on the product and is listed on each product page under More Information. Our solid teakwood frames come with a 15-year frame warranty.",
      },
    ],
  },

  testimonials: {
    enabled: true,
    heading: "What Our Customers Say",
    items: defaultTestimonials,
  },

  projects: {
    enabled: true,
    heading: "Our Projects",
    items: [
      {
        image: {
          src: "/images/case-study-sofas.jpg",
          alt: "Modern luxury curved bouclé sofa in a sunlit contemporary living room",
        },
        objectPosition: "center 65%",
      },
      {
        image: {
          src: "/images/case-study-recliners.jpg",
          alt: "Premium motorized leather and bouclé recliners in an upscale media lounge",
        },
        objectPosition: "center 60%",
      },
      {
        image: {
          src: "/images/case-study-chairs.jpg",
          alt: "Sculptural solid teakwood and ivory bouclé designer lounge chairs",
        },
        objectPosition: "center 55%",
      },
      {
        image: {
          src: "/images/case-study-coffee-tables.jpg",
          alt: "Contemporary monolithic travertine and fluted walnut coffee table",
        },
        objectPosition: "center 60%",
      },
    ],
  },

  storyCards: {
    enabled: true,
    cards: [
      {
        heading: "About",
        title: "Kurnool's furniture showroom since 1998",
        text: "Mallikarjuna Furniture World brings sofas, recliners, beds, dining sets, mattresses and curtains under one roof, so you can see, sit and compare before you buy.",
        image: { src: "/images/ceo-mallikarjuna.jpg", alt: "Nagella Mallikarjuna - CEO of Mallikarjuna Furniture World Kurnool" },
        cta: "Read More",
        href: "/furniture-showroom-kurnool",
        external: false,
        showMap: false,
      },
      {
        heading: "International Collection",
        title: "Designed abroad, ready to see in Kurnool.",
        text: "Scandinavian designs, Italian marble, German recliner mechanisms and Belgian linen, on display at our showroom.",
        image: { src: "/images/mf-showroom-warehouse.jpg", alt: "International furniture on display in the showroom" },
        cta: "Explore Collection",
        href: "/international",
        external: false,
        showMap: false,
      },
      {
        heading: "Visit Us",
        title: "Our Kurnool Showroom",
        text: `${SHOWROOM_INFO.address}. ${SHOWROOM_INFO.timing}.`,
        image: { src: "/images/showroom-kurnool-main.jpg", alt: "Mallikarjuna Furniture World showroom in Kurnool" },
        cta: "Get Directions",
        href: SHOWROOM_INFO.googleMapsUrl,
        external: true,
        showMap: true,
      },
    ],
  },

  inquiryPopup: {
    autoOpen: true,
    delaySeconds: 0.8,
    showLauncher: true,
    launcherText: "INQUIRY",
    slides: [
      { image: "/images/eave-sofa.jpg", position: "78% 72%" },
      { image: "/images/678579352_122102739512690441_8609336410938895823_n.jpg", position: "70% 62%" },
      { image: "/images/plinth-table.jpg", position: "30% 75%" },
    ],
    title: "Request Pricing & Catalogue",
    subtitle: "Share your details and we'll reply on WhatsApp",
    categoryLabel: "Select Furniture Category",
    categories: [
      "Sofas & Couches",
      "Motorized Recliners",
      "Teakwood Beds & Cots",
      "Italian Marble Dining",
      "Curtains & Mattresses",
      "Complete Home Interior",
    ],
    buttonText: "Send Inquiry",
  },

  showroomPage: {
    heroTitle: "OUR STORY",
    founder: {
      image: {
        src: "/images/about-founder.jpg",
        alt: "Nagella Rajagopal - Managing Director, Mallikarjuna Furniture World",
      },
      name: "Nagella Rajagopal",
      role: "Managing Director",
    },
    ceo: {
      image: {
        src: "/images/about-our-story.jpg",
        alt: "Nagella Mallikarjuna - CEO, Mallikarjuna Furniture World",
      },
      name: "Nagella Mallikarjuna",
      role: "CEO",
    },
    monogram: "MFW",
    leadBold: "Mallikarjuna Furniture World",
    leadText:
      "started with a simple idea. The things we choose to live with every day should feel distinctive, deeply comfortable, and worth keeping.",
    storyParagraph1:
      "We began with authentic solid Burma & Ghanian teakwood and bespoke living suites, rejecting hollow boards and fast-trend disposable releases because the home deserves furniture built to last generations.",
    storyParagraph2:
      "From our beginnings as a master woodworking atelier to Rayalaseema's premier 15,000+ sq. ft. multi-floor flagship gallery, every suite is crafted with mature seasoned timber, precision mortise-and-tenon joints, and certified ergonomics.",
    quoteHeading:
      "“THE FURNITURE WE CHOOSE TO LIVE WITH SHOULD FEEL CONSIDERED, USEFUL AND WORTH KEEPING.”",
    quoteText:
      "Built the way we intend to furnish our own homes—welcomed into over 10,000 families across Andhra Pradesh since 1998.",
    metrics: [
      { eyebrow: "ALWAYS", title: "THOUGHTFULLY CRAFTED" },
      { eyebrow: "FOUNDED WITH", title: "SOLID TEAK TIMBER" },
      { eyebrow: "EXPANDED TO", title: "15,000+ SQ. FT. GALLERY" },
    ],
    signoffTitle: "Founding Leadership",
    signoffSubtitle: "Mallikarjuna Furniture World · Kurnool",
    signoffButtonText: "Connect on WhatsApp",
    pillarsHeading: "EVERY PIECE, BUILT TO",
    pillarsHeadingAccent: "THE SAME STANDARD.",
    pillar1: {
      title: "PRECISION",
      desc: "Millimeter-accurate mortise joinery, hand-planed teak grains, and tailored luxury upholstery.",
      image: { src: "/images/mf-fluted-luxury-lounge.jpg", alt: "Precision craftsmanship" },
    },
    pillar2: {
      title: "LONGEVITY",
      desc: "Kiln-seasoned Burma and Ghanian teakwood engineered to withstand generations of real family life.",
      image: { src: "/images/bedroom-space.jpg", alt: "Solid teak longevity" },
    },
    pillar3: {
      title: "CONSISTENCY",
      desc: "Certified ergonomic recliners, high-density foam rebound, and enduring seating comfort in every suite.",
      image: { src: "/images/catalogue-recliner-featured.jpg", alt: "Ergonomic comfort consistency" },
    },
    pillar4: {
      title: "EXCLUSIVITY",
      desc: "Bespoke dimensions, imported Italian marbles, and over 500+ curated fabrics tailored to your floor plan.",
      image: { src: "/images/dining-space.jpg", alt: "Exclusive marble and bespoke fabrics" },
    },
  },

  newArrivalsPage: {
    title: "New Arrivals",
    heroImage: "/images/showroom-kurnool-main.jpg",
    international: {
      enabled: true,
      title: "International",
      viewMoreHref: "/international",
      productIds: [],
    },
    living: {
      enabled: true,
      title: "Living",
      viewMoreHref: "/living",
      productIds: [],
    },
    bedroom: {
      enabled: true,
      title: "Bedroom",
      viewMoreHref: "/bedroom",
      productIds: [],
    },
  },

  offersPage: {
    enabled: true,
    showCategoryDeals: true,
    showPromotions: true,
    showCtaBanner: true,
    eyebrow: "FESTIVE PACKAGES & SPECIAL INCENTIVES",
    heading: "Current",
    headingAccent: "Promotions",
    subtitle: "Limited seasonal showroom offers for home upgrades, weddings, and zero-cost EMI assistance in Kurnool.",
    categoryDeals: [
      {
        badge: "30% OFF",
        title: "Premium Sofas",
        subtitle: "Luxury & Comfort Combined",
        href: "/sofas-kurnool",
        image: "/images/mf-signature-curved-living.jpg",
      },
      {
        badge: "25% OFF",
        title: "Recliners",
        subtitle: "Relax in Absolute Comfort",
        href: "/recliners-kurnool",
        image: "/images/catalogue-recliner-featured.jpg",
      },
      {
        badge: "35% OFF",
        title: "Home Theatre",
        subtitle: "Experience the Next Level",
        href: "/home-theatres-kurnool",
        image: "/images/home-theatre-cognac-rows.jpg",
      },
      {
        badge: "20% OFF",
        title: "Dining Tables",
        subtitle: "Elegance for Every Meal",
        href: "/dining-tables-kurnool",
        image: "/images/dining-sets-hq.jpg",
      },
    ],
    promotions: [
      {
        badge: "FESTIVE & WEDDING SPECIAL",
        title: "The Kurnool Complete Home Suite",
        description:
          "Furnish your entire 3BHK villa or apartment with solid teakwood: King Cot + Hydraulic Storage, 3+1+1 Contemporary Sofa Suite, and 6-Seater Marble Dining Table.",
        offerPriceINR: 189000,
        originalPriceINR: 235000,
        savingsText: "Save ₹46,000 with showroom bundle",
        highlights: ["Complimentary delivery in Kurnool", "Free orthopedic mattress included", "0% EMI options available"],
      },
      {
        badge: "COMFORT UPGRADE",
        title: "Exchange & Upgrade to Motorized Recliner",
        description:
          "Bring your old sofa or chair and get up to ₹12,000 exchange bonus towards any German OKIN motorized recliner lounge.",
        offerPriceINR: 34000,
        originalPriceINR: 46000,
        savingsText: "Up to ₹12,000 Exchange Bonus",
        highlights: ["5-year German motor warranty", "Ready stock in 3 finishes", "Same-day delivery in Kurnool town"],
      },
    ],
    ctaEyebrow: "PERSONALIZED SALES & CUSTOM CONSULTATION",
    ctaHeading: "Let's Find the Right",
    ctaHeadingAccent: "Furniture for You.",
    ctaDescription:
      "Tell us what you need, and our Kurnool team can help with custom dimensions, fabric swatches, quotations, and showroom appointments.",
    ctaImage: "/images/mf-fluted-luxury-lounge.jpg",
    extraSections: [],
  },

  internationalPage: {
    title: "International Furniture Collection in Kurnool",
    heroImage: "/images/mf-showroom-warehouse.jpg",
    sections: [
      { key: "italian", title: "Italian Collection", flagImage: "" },
      { key: "malaysian", title: "Malaysian Collection", flagImage: "" },
      { key: "american", title: "American Collection", flagImage: "" },
    ],
  },
};
