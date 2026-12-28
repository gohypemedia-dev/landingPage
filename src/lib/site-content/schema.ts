import { z } from "zod";

/**
 * Editable homepage content. Each section is one Zod schema, which gives us:
 *  - the TypeScript type the storefront components use (z.infer),
 *  - server-side validation when the admin saves,
 *  - the admin form itself: SchemaForm walks the schema and reads `meta`
 *    (label, widget, help, itemLabel) to decide which input to render.
 *
 * To make a new field editable: add it here, add its default in defaults.ts,
 * and read it in the component. The admin form updates automatically.
 */

export type FieldMeta = {
  label?: string;
  help?: string;
  /** Input to render for a string: plain text by default. */
  /** "picker": an ordered list of choices from `options` (search to add, arrows to reorder). */
  widget?: "textarea" | "image" | "video" | "color" | "checklist" | "datetime" | "stars" | "picker";
  /** For arrays of objects: the field whose value titles each item. */
  itemLabel?: string;
  /** Choices for a select (enum) or a checklist (array of strings), with display labels. */
  options?: { value: string; label: string; image?: string; hint?: string; href?: string }[];
};

const text = (label: string, help?: string) => z.string().trim().max(500).meta({ label, help });
const longText = (label: string, help?: string) =>
  z.string().trim().max(3000).meta({ label, help, widget: "textarea" });
const link = (label = "Link", help = "A page on this site (/sofas-kurnool) or a full https:// URL") =>
  z.string().trim().max(500).meta({ label, help });
const imageUrl = (label = "Image", required = true) =>
  (required ? z.string().trim().min(1, `${label} is required`) : z.string().trim())
    .max(1000)
    .meta({ label, widget: "image" });
const videoUrl = (label = "Video", help?: string, required = false) =>
  (required ? z.string().trim().min(1, `${label} is required`) : z.string().trim())
    .max(1000)
    .meta({ label, widget: "video", help });
const enabled = () => z.boolean().meta({ label: "Show this section on the homepage" });
const list = <T extends z.ZodType>(item: T, label: string, max = 30, itemLabel?: string) =>
  z.array(item).max(max).meta({ label, itemLabel });

const imageWithAlt = (label: string) =>
  z.object({ src: imageUrl("Image"), alt: text("Alt text", "Describes the photo for screen readers and Google") }).meta({ label });

// ── Sections ────────────────────────────────────────────────────────────────

export const heroSchema = z.object({
  eyebrow: text("Small heading above the title"),
  title: text("Title"),
  ctaText: text("Button text"),
  ctaHref: link("Button link"),
  desktopVideo: videoUrl("Desktop video (landscape)", "MP4, ideally 1280×720 and under 10 MB", true),
  desktopPoster: imageUrl("Desktop poster image (shown while the video loads)", false),
  mobileVideo: videoUrl("Mobile video (portrait)", "MP4, ideally 720×1280", true),
  mobilePoster: imageUrl("Mobile poster image", false),
});

export const promoSlidesSchema = z.object({
  enabled: enabled(),
  slides: list(
    z.object({
      titleLine1: text("Title, line 1"),
      titleLine2: text("Title, line 2"),
      label: text("Label (read by screen readers)"),
      href: link(),
      left: imageWithAlt("Left photo"),
      right: imageWithAlt("Right photo"),
    }),
    "Banner slides",
    10,
    "titleLine1",
  ),
});

export const festiveOfferSchema = z.object({
  enabled: enabled(),
  eyebrow: text("Small text above the heading"),
  heading: text("Heading"),
  saleLabel: text("Sale label"),
  tagline: text("Tagline"),
  taglineBold: text("Tagline (bold part)"),
  offers: list(
    z.object({
      sealTop: text("Seal, top word"),
      sealBottom: text("Seal, bottom word"),
      title: text("Offer"),
      worth: text("Worth"),
      note: text("Small print"),
      image: imageWithAlt("Photo"),
    }),
    "Offers",
    4,
    "title",
  ),
  image: imageWithAlt("Side photo"),
  perks: list(text("Perk"), "Perks", 6),
  terms: text("Terms note"),
});

export const addOnSaleSchema = z.object({
  enabled: enabled(),
  headingTop: text("Heading"),
  headingAccent: text("Heading (accent word)"),
  subtitle: text("Subtitle"),
  columns: list(
    z.object({
      tags: list(text("Tag"), "Categories (Shop …)", 4),
      href: link(),
      image: imageWithAlt("Main photo"),
      discount: text("Discount", "e.g. 10%"),
      addOnLabel: text("Add-on text", "e.g. On Coffee Table"),
      addOnImage: imageWithAlt("Add-on photo"),
    }),
    "Columns",
    6,
    "addOnLabel",
  ),
});

export const DEAL_TIMER_MODES = [
  { value: "daily", label: "Restarts every night at midnight" },
  { value: "until", label: "Counts down to a date and time" },
  { value: "off", label: "Hide the countdown" },
] as const;

export const dealBannerSchema = z
  .object({
  enabled: enabled(),
  // New fields have defaults so a version saved before they existed still loads.
  timerMode: z
    .enum(["daily", "until", "off"])
    .default("daily")
    .meta({ label: "Countdown", options: DEAL_TIMER_MODES.map((m) => ({ value: m.value, label: m.label })) }),
  timerEndsAt: z
    .string()
    .trim()
    .regex(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})?$/, "Pick a date and time")
    .default("")
    .meta({
      label: "Countdown ends at (India time)",
      help: "Only for “Counts down to a date and time”. The countdown disappears when it reaches zero.",
      widget: "datetime",
    }),
  eyebrow: text("Timer label"),
  saleBadge: text("Sale badge"),
  saleOff: text("Sale headline"),
  cashbackBold: text("Cashback (bold part)"),
  cashbackText: text("Cashback (rest)"),
  emiTitle: text("EMI headline"),
  emiOn: text("EMI suffix"),
  banks: list(text("Bank"), "Banks", 10),
  banksMore: text("Text after the banks", "e.g. +More. Leave empty to hide it.").default("+More"),
  terms: text("Terms note"),
  })
  .refine((d) => d.timerMode !== "until" || d.timerEndsAt !== "", {
    message: "Pick when the countdown ends",
    path: ["timerEndsAt"],
  });

export const popularCategoriesSchema = z.object({
  enabled: enabled(),
  heading: text("Heading"),
  items: list(
    z.object({ label: text("Name"), href: link(), image: imageUrl("Circle photo") }),
    "Categories",
    20,
    "label",
  ),
});

const productRow = (label: string) =>
  z.object({ enabled: z.boolean().meta({ label: "Show this row" }), title: text("Row title") }).meta({ label });

export const productRowsSchema = z.object({
  newDesigns: productRow("New Designs row"),
  bestSellers: productRow("Best Sellers row"),
  onlineExclusive: productRow("Online Exclusive row"),
});

export const atmosphereSchema = z.object({
  enabled: enabled(),
  banners: list(
    z.object({
      title: text("Title"),
      description: longText("Description"),
      href: link("Button link"),
      linkText: text("Button text"),
      image: imageWithAlt("Background photo"),
      objectPosition: text("Photo focus", "Which part of the photo stays in frame, e.g. center 55%"),
      background: z.string().trim().max(20).meta({ label: "Background colour", widget: "color", help: "Shown while the photo loads" }),
      category: z
        .string()
        .trim()
        .max(80)
        .default("")
        .meta({
          label: "Product category",
          help: "The moving column shows products from this shop category (its web address, e.g. sofas, beds, dining, study-office). Leave empty to use the category of the button link.",
        }),
      productIds: list(text("Product id"), "Shown first, if they are in the category above (optional)", 12),
    }),
    "Banners",
    8,
    "title",
  ),
});

export const shopByLookSchema = z.object({
  enabled: enabled(),
  heading: text("Heading"),
  looks: list(
    z.object({
      title: text("Title"),
      href: link("Shop Now link"),
      poster: imageUrl("Cover image (9:16 portrait)"),
      video: videoUrl("Reel video (optional)", "Plays when this card is in front"),
      instagram: link("Instagram reel URL (optional)", "e.g. https://www.instagram.com/reel/ABC123/ — used instead of the video"),
    }),
    "Looks",
    15,
    "title",
  ),
});

export const faqsSchema = z.object({
  enabled: enabled(),
  heading: text("Heading"),
  items: list(z.object({ question: text("Question"), answer: longText("Answer") }), "Questions", 30, "question"),
});

export const testimonialsSchema = z.object({
  enabled: enabled(),
  heading: text("Heading"),
  items: list(
    z.object({
      author: text("Customer name"),
      product: text("Product"),
      rating: z.number().int().min(1).max(5).meta({ label: "Rating", widget: "stars" }),
      comment: longText("Review"),
    }),
    "Reviews",
    40,
    "author",
  ),
});

export const projectsSchema = z.object({
  enabled: enabled(),
  heading: text("Heading"),
  items: z
    .array(
      z.object({
        image: imageWithAlt("Project photo"),
        objectPosition: z
          .string()
          .trim()
          .max(40)
          .meta({ label: "Photo focus", help: "Which part of the photo stays in frame, e.g. center 60%. Empty = centre." }),
      }),
    )
    .min(1, "Add at least one project photo")
    .max(20)
    .meta({
      label: "Project photos",
      help: "They slide across the full width of the page, one after another. Use ↑ ↓ to change the order.",
      itemLabel: "image.alt",
    }),
});

export const storyCardsSchema = z.object({
  enabled: enabled(),
  cards: list(
    z.object({
      heading: text("Tab label"),
      title: text("Title"),
      text: longText("Text"),
      image: imageWithAlt("Photo"),
      cta: text("Button text"),
      href: link("Button link"),
      external: z.boolean().meta({ label: "Open link in a new tab" }),
      showMap: z.boolean().meta({ label: "Show the showroom map instead of the photo" }),
    }),
    "Cards",
    6,
    "heading",
  ),
});

// ── Site-wide ───────────────────────────────────────────────────────────────

/** The "Request Pricing & Catalogue" popup shown on every page. */
export const inquiryPopupSchema = z.object({
  autoOpen: z.boolean().meta({ label: "Open automatically when someone visits a page" }),
  delaySeconds: z
    .number()
    .min(0)
    .max(120)
    .meta({ label: "Seconds to wait before it opens", help: "0 opens it straight away" }),
  showLauncher: z.boolean().meta({ label: "After it is closed, show a floating button to reopen it" }),
  launcherText: text("Floating button text"),
  slides: z
    .array(
      z.object({
        image: imageUrl("Photo"),
        position: z
          .string()
          .trim()
          .regex(/^(\d{1,3}% \d{1,3}%)?$/, "Use two percentages like 78% 72%, or leave empty")
          .meta({
            label: "Photo focus",
            help: "Which part of the photo stays in view: across% down%, e.g. 78% 72%. Empty = centre.",
          }),
      }),
    )
    .min(1, "Add at least one photo")
    .max(8)
    .meta({ label: "Banner photos", help: "They rotate every few seconds at the top of the popup" }),
  title: text("Title"),
  subtitle: text("Subtitle"),
  categoryLabel: text("Category question"),
  categories: z
    .array(z.string().trim().min(1, "Remove empty categories").max(120))
    .min(1, "Add at least one category")
    .max(20)
    .meta({ label: "Category choices", help: "The options in the dropdown; the first one is selected by default" }),
  buttonText: text("Button text"),
});

/** Content and photos for the /furniture-showroom-kurnool ("About") page. */
export const showroomPageSchema = z.object({
  heroTitle: text("Page title"),
  founder: z
    .object({
      image: imageWithAlt("Founder / Managing Director Photo"),
      name: text("Name"),
      role: text("Role / designation"),
    })
    .meta({ label: "Founder / Managing Director" }),
  ceo: z
    .object({
      image: imageWithAlt("CEO Photo"),
      name: text("Name"),
      role: text("Role / designation"),
    })
    .meta({ label: "CEO" }),
  monogram: text("Monogram badge", "Short letters shown beside the lead statement, e.g. MFW"),
  leadBold: text("Lead statement (bold brand name)"),
  leadText: longText("Lead statement (rest of sentence)"),
  storyParagraph1: longText("Story — left column, paragraph 1"),
  storyParagraph2: longText("Story — left column, paragraph 2"),
  quoteHeading: longText("Story — right column quote"),
  quoteText: longText("Story — right column description"),
  metrics: list(
    z.object({
      eyebrow: text("Small label"),
      title: text("Title"),
    }),
    "Highlights (3 columns)",
    6,
    "title",
  ),
  signoffTitle: text("Sign-off title"),
  signoffSubtitle: text("Sign-off subtitle"),
  signoffButtonText: text("WhatsApp button text"),
  pillarsHeading: text("Pillars heading"),
  pillarsHeadingAccent: text("Pillars heading (underlined part)"),
  pillar1: z
    .object({
      title: text("Title"),
      desc: longText("Description"),
      image: imageWithAlt("Pillar 1 Photo"),
    })
    .meta({ label: "Core Pillar 1" }),
  pillar2: z
    .object({
      title: text("Title"),
      desc: longText("Description"),
      image: imageWithAlt("Pillar 2 Photo"),
    })
    .meta({ label: "Core Pillar 2" }),
  pillar3: z
    .object({
      title: text("Title"),
      desc: longText("Description"),
      image: imageWithAlt("Pillar 3 Photo"),
    })
    .meta({ label: "Core Pillar 3" }),
  pillar4: z
    .object({
      title: text("Title"),
      desc: longText("Description"),
      image: imageWithAlt("Pillar 4 Photo"),
    })
    .meta({ label: "Core Pillar 4" }),
});

export const offersPageSchema = z.object({
  enabled: enabled().default(true),
  showCategoryDeals: z.boolean().default(true).meta({ label: "Show Category Deal Cards section" }),
  showPromotions: z.boolean().default(true).meta({ label: "Show Promotion Cards section" }),
  showCtaBanner: z.boolean().default(true).meta({ label: "Show Bottom Consultation Banner" }),
  eyebrow: text("Small heading above title"),
  heading: text("Heading"),
  headingAccent: text("Highlighted word in heading"),
  subtitle: longText("Intro paragraph"),
  categoryDeals: list(
    z.object({
      badge: text("Discount badge (e.g. 30% OFF)"),
      title: text("Category title"),
      subtitle: text("Short subtitle"),
      href: link("Product or Category Link", "Enter a product page (/product/product-id) or category page (/sofas-kurnool, /recliners-kurnool)"),
      image: imageUrl("Card photo"),
    }),
    "Category Deal Cards",
    12,
    "title",
  ),
  promotions: list(
    z.object({
      badge: text("Offer badge (e.g. FESTIVE & WEDDING SPECIAL)"),
      title: text("Offer title"),
      description: longText("Offer description"),
      offerPriceINR: z.coerce.number().int().min(0).meta({ label: "Offer Price (₹)" }),
      originalPriceINR: z.coerce.number().int().min(0).meta({ label: "Original Price (₹)" }),
      savingsText: text("Savings text (e.g. Save ₹46,000 with showroom bundle)"),
      highlights: list(text("Bullet point"), "Highlights", 10),
    }),
    "Promotion Cards",
    12,
    "title",
  ),
  ctaEyebrow: text("Bottom banner small heading"),
  ctaHeading: text("Bottom banner heading"),
  ctaHeadingAccent: text("Bottom banner highlighted text"),
  ctaDescription: longText("Bottom banner description"),
  ctaImage: imageUrl("Bottom banner photo"),
  extraSections: list(
    z.object({
      badge: text("Badge / Label (optional)"),
      title: text("Section title"),
      description: longText("Section description"),
      image: imageUrl("Section photo", false),
      buttonText: text("Button text (e.g. Shop Now)"),
      buttonHref: link("Button link (or WhatsApp if blank)"),
    }),
    "Custom Offer Sections (shown on /offers)",
    10,
    "title",
  ).default([]),
});

// ── Registry ────────────────────────────────────────────────────────────────

const newArrivalsSectionSchema = z.object({
  enabled: z.boolean().default(true).meta({ label: "Show this section" }),
  title: text("Section title"),
  viewMoreHref: link("View All link"),
  productIds: z
    .array(z.string().trim().min(1).max(120))
    .max(10)
    .default([])
    .meta({ label: "Selected products (max 10)" }),
});

export const newArrivalsPageSchema = z.object({
  title: text("Page title"),
  heroImage: imageUrl("Banner image"),
  international: newArrivalsSectionSchema,
  living: newArrivalsSectionSchema,
  bedroom: newArrivalsSectionSchema,
});

export const siteContentSchemas = {
  hero: heroSchema,
  promoSlides: promoSlidesSchema,
  festiveOffer: festiveOfferSchema,
  addOnSale: addOnSaleSchema,
  dealBanner: dealBannerSchema,
  popularCategories: popularCategoriesSchema,
  productRows: productRowsSchema,
  atmosphere: atmosphereSchema,
  shopByLook: shopByLookSchema,
  faqs: faqsSchema,
  testimonials: testimonialsSchema,
  projects: projectsSchema,
  storyCards: storyCardsSchema,
  inquiryPopup: inquiryPopupSchema,
  showroomPage: showroomPageSchema,
  newArrivalsPage: newArrivalsPageSchema,
  internationalPage: z.object({
    title: text("Page title"),
    heroImage: imageUrl("Banner image"),
    sections: z
      .array(
        z.object({
          key: z.enum(["italian", "malaysian", "american"]),
          title: text("Section title"),
          flagImage: imageUrl("Flag image (optional)", false),
        }),
      )
      .max(3)
      .default([
        { key: "italian", title: "Italian Collection", flagImage: "" },
        { key: "malaysian", title: "Malaysian Collection", flagImage: "" },
        { key: "american", title: "American Collection", flagImage: "" },
      ]),
  }),
  offersPage: offersPageSchema,
} as const;

export type SiteContentKey = keyof typeof siteContentSchemas;
export type SiteContent = { [K in SiteContentKey]: z.infer<(typeof siteContentSchemas)[K]> };

/**
 * Every editable section. Homepage sections are listed in the order they appear
 * on the homepage. `siteWide` ones (shown on every page) get their own admin menu item.
 * Saved content for keys not listed here (internationalPage, offersPage: pages that
 * were removed or moved to Admin → Collections) is kept but no longer edited.
 */
export const SITE_CONTENT_SECTIONS: {
  key: SiteContentKey;
  title: string;
  description: string;
  siteWide?: boolean;
}[] = [
  { key: "hero", title: "Hero", description: "Top video, title and button" },
  { key: "promoSlides", title: "Promo slides", description: "Two-photo banners in the homepage top carousel" },
  { key: "festiveOffer", title: "Festive offer", description: "Seasonal sale slide in the homepage carousel" },
  { key: "addOnSale", title: "Add-On sale", description: "Four-column add-on discount slide on homepage" },
  { key: "dealBanner", title: "Deal strip", description: "Homepage countdown, cashback and EMI banks" },
  { key: "popularCategories", title: "Popular categories", description: "Round category photos" },
  { key: "productRows", title: "Product rows", description: "Titles and visibility of the product rows" },
  { key: "atmosphere", title: "Room banners", description: "Full-width Living, Bedroom, Office, Dining banners" },
  { key: "shopByLook", title: "Shop by look", description: "Portrait reels carousel" },
  { key: "faqs", title: "FAQs", description: "Frequently asked questions" },
  { key: "testimonials", title: "Testimonials", description: "Customer reviews" },
  { key: "projects", title: "Our projects", description: "Full-width sliding photos of finished projects" },
  { key: "storyCards", title: "Story cards", description: "About, International Collection, Visit Us" },
  {
    key: "inquiryPopup",
    title: "Inquiry popup",
    description: "The “Request Pricing & Catalogue” popup on every page",
    siteWide: true,
  },
  {
    key: "showroomPage",
    title: "About",
    description: "Our Story, Founder & CEO photos, story card and Core Pillars on /furniture-showroom-kurnool",
    siteWide: true,
  },
  {
    key: "newArrivalsPage",
    title: "New Arrivals",
    description: "Curated International, Living and Bedroom sections (up to 10 products each) on /new-arrivals",
    siteWide: true,
  },
];

export const HOMEPAGE_SECTIONS = SITE_CONTENT_SECTIONS.filter((s) => !s.siteWide);

/** Where a section's editor belongs in the admin menu. */
export function sectionHome(key: string): { href: string; label: string } {
  const s = SITE_CONTENT_SECTIONS.find((x) => x.key === key);
  if (s?.siteWide) return { href: `/admin/content/${key}`, label: s.title };
  return { href: "/admin", label: "Homepage sections" };
}

export const SITE_CONTENT_KEYS = SITE_CONTENT_SECTIONS.map((s) => s.key);

export const isSiteContentKey = (k: unknown): k is SiteContentKey =>
  typeof k === "string" && k in siteContentSchemas;
