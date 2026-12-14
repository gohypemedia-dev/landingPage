"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { CurrencyCode, Product, ProductFinish } from "@/types";
import { shopActions, useShopStore } from "@/lib/shopStore";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { AudoProductStage } from "@/components/AudoProductStage";
import { HOMEPAGE_ROW_COLLECTIONS } from "@/data/collections";
import { PopularCategories } from "@/components/PopularCategories";
// import { LookbookHotspot } from "@/components/LookbookHotspot";
import { Toast } from "@/components/Toast";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { DealBanner } from "@/components/DealBanner";
import { BestsellerBanner } from "@/components/BestsellerBanner";
import { useSiteContent } from "@/lib/site-content/context";
import { FestiveOfferBanner } from "@/components/FestiveOfferBanner";
import { AddOnSaleBanner } from "@/components/AddOnSaleBanner";
import { PromoCarousel } from "@/components/PromoCarousel";

const AtmosphereShowcase = dynamic(() =>
  import("@/components/AtmosphereShowcase").then((mod) => mod.AtmosphereShowcase)
);
const ShopByLook = dynamic(() =>
  import("@/components/ShopByLook").then((mod) => mod.ShopByLook)
);
const HomeFaqs = dynamic(() =>
  import("@/components/HomeFaqs").then((mod) => mod.HomeFaqs)
);
const Testimonials = dynamic(() =>
  import("@/components/Testimonials").then((mod) => mod.Testimonials)
);
const CaseStudySection = dynamic(() =>
  import("@/components/CaseStudySection").then((mod) => mod.CaseStudySection)
);
const StoryCards = dynamic(() =>
  import("@/components/StoryCards").then((mod) => mod.StoryCards)
);
const Footer = dynamic(() =>
  import("@/components/Footer").then((mod) => mod.Footer)
);
const CartDrawer = dynamic(
  () => import("@/components/CartDrawer").then((mod) => mod.CartDrawer),
  { ssr: false }
);
const WishlistDrawer = dynamic(
  () => import("@/components/WishlistDrawer").then((mod) => mod.WishlistDrawer),
  { ssr: false }
);
const SearchModal = dynamic(
  () => import("@/components/SearchModal").then((mod) => mod.SearchModal),
  { ssr: false }
);

const CustomCursor = dynamic(
  () => import("@/components/CustomCursor").then((mod) => mod.CustomCursor),
  { ssr: false }
);

const ScrollProgress = dynamic(
  () => import("@/components/ScrollProgress").then((mod) => mod.ScrollProgress),
  { ssr: false }
);




export function HomeClient() {
  // Section text, photos and on/off switches come from Admin → Homepage sections
  const content = useSiteContent();

  // Currency state - default to INR for Kurnool
  const [currency, setCurrency] = useState<CurrencyCode>("INR");

  // Shortlist + inquiry list are shared with every page (saved in the browser)
  const { items: cartItems, wishlistIds } = useShopStore();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);

  // Search modal state
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Clicking a product opens its full detail page
  const router = useRouter();
  const openProduct = (p: Product) => router.push(`/product/${p.id}`);

  // Toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  // Enquiry list + shortlist operations
  const handleAddToCart = (product: Product, finish: ProductFinish, quantity = 1) => {
    shopActions.addItem(product, finish, quantity);
    showToast(`Added ${product.name} to inquiry list`);
  };

  const handleUpdateQuantity = (index: number, quantity: number) => shopActions.updateQuantity(index, quantity);

  const handleRemoveCartItem = (index: number) => {
    const item = cartItems[index];
    shopActions.removeItem(index);
    if (item) showToast(`Removed ${item.product.name} from list`);
  };

  const handleClearCart = () => shopActions.clearItems();

  const handleToggleWishlist = (product: Product) => {
    const added = shopActions.toggleWishlist(product);
    showToast(added ? `Shortlisted ${product.name}` : `Removed ${product.name} from shortlist`);
  };

  const handleMoveToCart = (product: Product) => {
    handleAddToCart(product, product.finishes[0], 1);
    setIsWishlistOpen(false);
    setIsCartOpen(true);
  };

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // Shared props for the three product stages (New Designs, Best Sellers, Online Exclusive)
  const stageProps = {
    currency,
    wishlistIds,
    onToggleWishlist: handleToggleWishlist,
    onQuickView: openProduct,
    onAddToCart: (p: Product, f: ProductFinish) => {
      handleAddToCart(p, f, 1);
      setIsCartOpen(true);
    },
  };

  const rows = content.productRows;
  const promoSlides = [
    ...(content.promoSlides.enabled
      ? content.promoSlides.slides.map((s, i) => <BestsellerBanner key={`promo-${i}`} slide={s} priority={i === 0} />)
      : []),
    ...(content.festiveOffer.enabled ? [<FestiveOfferBanner key="festive" />] : []),
    ...(content.addOnSale.enabled ? [<AddOnSaleBanner key="add-on" />] : []),
  ];

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Scroll Progress Bar */}
      <ScrollProgress />

      {/* Luxury Custom Pointer */}
      <CustomCursor />

      {/* 1. Navigation Header (Solid Navy #102D40 + Burgundy & Gold Accents) */}
      <Header
        currency={currency}
        onCurrencyChange={setCurrency}
        cartCount={totalCartCount}
        wishlistCount={wishlistIds.length}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
      />

      <main style={{ flex: 1 }}>
        {/* 1. Hero with Cinematic Preserved Video & 3D Scroll-Linked Scaling */}
        <Hero />

        {/* One banner slider: bestsellers, Diwali festive offers & Add-On sale */}
        {promoSlides.length > 0 && <PromoCarousel label="Featured collections and offers" slides={promoSlides} />}

        {/* Limited time deal, trust badges & coupon banner */}
        {content.dealBanner.enabled && <DealBanner />}

        {/* Popular Categories (circles) */}
        {content.popularCategories.enabled && <PopularCategories />}

        {/* 2. Signature 3-Column AUDO Product Stages: New Designs, then Best Sellers */}
        <div id="collection" />
        {rows.newDesigns.enabled && <AudoProductStage collection={HOMEPAGE_ROW_COLLECTIONS.newDesigns} title={rows.newDesigns.title} {...stageProps} />}
        {rows.bestSellers.enabled && <AudoProductStage collection={HOMEPAGE_ROW_COLLECTIONS.bestSellers} title={rows.bestSellers.title} {...stageProps} />}

        {/* 4. Full-Bleed Atmosphere Showcases (01 Living, 02 Bedroom, 03 Dining with Floating 3D Cards) */}
        {content.atmosphere.enabled && (
          <AtmosphereShowcase
            currency={currency}
            onQuickView={openProduct}
            onAddToCart={(p, f) => {
              handleAddToCart(p, f, 1);
              setIsCartOpen(true);
            }}
          >
            {/* 5. Inspiration drag carousel sits between the two banner pairs (hidden for now) */}
            {/* <LookbookHotspot
              currency={currency}
              onQuickView={setQuickViewProduct}
            /> */}
          </AtmosphereShowcase>
        )}

        {/* Online Exclusive product stage */}
        {rows.onlineExclusive.enabled && (
          <AudoProductStage collection={HOMEPAGE_ROW_COLLECTIONS.onlineExclusive} title={rows.onlineExclusive.title} {...stageProps} />
        )}

        {/* Shop By Look reels */}
        {content.shopByLook.enabled && <ShopByLook />}

        {/* FAQs, then customer testimonials */}
        {content.faqs.enabled && <HomeFaqs />}
        {content.testimonials.enabled && <Testimonials />}

        {/* Case Study horizontal marquee */}
        {content.projects.enabled && <CaseStudySection />}

        {content.storyCards.enabled && <StoryCards />}
      </main>

      {/* Luxury Footer with Contact, Showroom Timings & Local Kurnool SEO */}
      <Footer />

      {/* Floating WhatsApp Action Widget */}
      <FloatingWhatsApp />

      {/* Drawers and Modals */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        currency={currency}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
      />

      <WishlistDrawer
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        wishlistIds={wishlistIds}
        currency={currency}
        onSelectProduct={openProduct}
        onRemoveWishlist={handleToggleWishlist}
        onMoveToCart={handleMoveToCart}
      />

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        currency={currency}
        onSelectProduct={openProduct}
      />

      {/* Floating Micro-interaction Toast */}
      <Toast message={toastMessage} />
    </div>
  );
}
