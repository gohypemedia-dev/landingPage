"use client";

import { useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { SHOWROOM_INFO } from "@/data/products";
import { logWhatsAppSubmission } from "@/lib/whatsapp-log";

const shopLinks = [
  { label: "Sofas", href: "/sofas-kurnool" },
  { label: "Recliners", href: "/recliners-kurnool" },
  { label: "Beds & Cots", href: "/beds-cots-kurnool" },
  { label: "Dining Sets", href: "/dining-tables-kurnool" },
  { label: "Mattresses", href: "/mattresses-kurnool" },
  { label: "Decor", href: "/category/decor" },
  { label: "Curtains & Blinds", href: "/curtains-blinds-kurnool" },
];

const collectionLinks = [
  { label: "New Arrivals", href: "/new-arrivals" },
  { label: "International Collection", href: "/international" },
  { label: "Best Sellers", href: "/collections/best-sellers" },
  { label: "Online Exclusive", href: "/collections/online-exclusive" },
  { label: "Our Showroom", href: "/furniture-showroom-kurnool" },
];

const helpLinks = [
  { label: "Contact Us", href: "/contact" },
  { label: "Delivery & Installation", href: "/delivery-installation" },
  { label: "Returns & Cancellation", href: "/returns-cancellation" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms-and-conditions" },
];

const whatsappUrl = `https://wa.me/${SHOWROOM_INFO.whatsappNumber}?text=${encodeURIComponent(
  "Hello Mallikarjuna Furniture World Kurnool, I would like to know more about your furniture."
)}`;

// Newsletter sign-up. There is no email service connected yet, so a sign-up is sent to the store on WhatsApp.
// To use Mailchimp / Brevo etc. later, replace the window.open call with a request to that service.
const NewsletterForm: React.FC = () => {
  const [email, setEmail] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Please enter a valid email address.");
    if (!agree) return setError("Please tick the box to agree to receive emails.");
    setError("");
    const msg = `Hello ${SHOWROOM_INFO.brandName}, please add me to your newsletter and offers list.
Email: ${email}`;
    logWhatsAppSubmission({ source: "Newsletter", message: msg });
    window.open(`https://wa.me/${SHOWROOM_INFO.whatsappNumber}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
    setDone(true);
  };

  return (
    <div className="fx-news">
      <div className="fx-news-copy">
        <h4 className="fx-sub">Join Our Newsletter</h4>
        <p>New arrivals, festive offers and showroom events. No spam.</p>
      </div>
      {done ? (
        <p className="fx-news-done">Thank you! Send the WhatsApp message that just opened and we&rsquo;ll add you to the list.</p>
      ) : (
        <form className="fx-news-form" onSubmit={submit} noValidate>
          <div className="fx-news-row">
            <input
              type="email"
              placeholder="e.g. name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label="Email address"
              autoComplete="email"
            />
            <button type="submit">Subscribe</button>
          </div>
          <label className="fx-news-consent">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>
              I agree to receive offer emails from {SHOWROOM_INFO.brandName}. Read our <Link href="/privacy-policy">Privacy Policy</Link>.
            </span>
          </label>
          {error && (
            <p className="fx-news-error" role="alert">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  );
};

export const Footer: React.FC = () => (
  <footer className="fx" aria-label="Site footer">
    <div className="fx-brand">
      <Link href="/" aria-label="Mallikarjuna Furniture World - Home">
        <BrandLogo size="xl" inverted />
      </Link>
    </div>

    {/* Large tagline with a slow light sweep across the letters */}
    <p className="fx-shine" aria-label={SHOWROOM_INFO.tagline}>
      <span aria-hidden="true">{SHOWROOM_INFO.tagline}</span>
    </p>

    <div className="fx-cols">
      <nav className="fx-col" aria-label="Shop">
        <h4>Shop</h4>
        <ul>
          {shopLinks.map((l) => (
            <li key={l.href}>
              <Link href={l.href}>{l.label}</Link>
            </li>
          ))}
        </ul>
      </nav>

      <nav className="fx-col" aria-label="Collections">
        <h4>Collections</h4>
        <ul>
          {collectionLinks.map((l) => (
            <li key={l.href}>
              <Link href={l.href}>{l.label}</Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="fx-col">
        <h4>Follow Us</h4>
        <div className="fx-social">
          <a href={SHOWROOM_INFO.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="fx-social--ig">
            <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
              <defs>
                <radialGradient id="ig-grad-footer" cx="19.38" cy="42.035" r="44.899" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="#fd5" />
                  <stop offset=".328" stopColor="#ff543f" />
                  <stop offset=".348" stopColor="#fc5245" />
                  <stop offset=".504" stopColor="#e64771" />
                  <stop offset=".643" stopColor="#d53e91" />
                  <stop offset=".761" stopColor="#cc39a4" />
                  <stop offset=".841" stopColor="#c837ab" />
                </radialGradient>
                <radialGradient id="ig-grad-footer-2" cx="11.786" cy="5.54" r="29.813" gradientTransform="matrix(1 0 0 .6663 0 1.849)" gradientUnits="userSpaceOnUse">
                  <stop offset="0" stopColor="#4168c9" />
                  <stop offset=".999" stopColor="#4168c9" stopOpacity="0" />
                </radialGradient>
              </defs>
              <path fill="url(#ig-grad-footer)" d="M34.017,41.99l-20,0.019c-4.4,0.004-8.003-3.592-8.008-7.992l-0.019-20c-0.004-4.4,3.592-8.003,7.992-8.008l20-0.019c4.4-0.004,8.003,3.592,8.008,7.992l0.019,20C42.014,38.383,38.417,41.986,34.017,41.99z" />
              <path fill="url(#ig-grad-footer-2)" d="M34.017,41.99l-20,0.019c-4.4,0.004-8.003-3.592-8.008-7.992l-0.019-20c-0.004-4.4,3.592-8.003,7.992-8.008l20-0.019c4.4-0.004,8.003,3.592,8.008,7.992l0.019,20C42.014,38.383,38.417,41.986,34.017,41.99z" />
              <path fill="#fff" d="M24,31c-3.859,0-7-3.14-7-7s3.141-7,7-7s7,3.14,7,7S27.859,31,24,31z M24,19c-2.757,0-5,2.243-5,5s2.243,5,5,5s5-2.243,5-5S26.757,19,24,19z" />
              <circle cx="31.5" cy="16.5" r="1.5" fill="#fff" />
              <path fill="#fff" d="M30,37H18c-3.859,0-7-3.14-7-7V18c0-3.86,3.141-7,7-7h12c3.859,0,7,3.14,7,7v12C37,33.86,33.859,37,30,37z M18,13c-2.757,0-5,2.243-5,5v12c0,2.757,2.243,5,5,5h12c2.757,0,5-2.243,5-5V18c0-2.757-2.243-5-5-5H18z" />
            </svg>
          </a>
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="fx-social--wa">
            <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
              <circle cx="24" cy="24" r="20" fill="#25D366" />
              <path fill="#fff" d="M24 11c-7.18 0-13 5.71-13 12.76 0 2.55.76 4.92 2.08 6.91L11.5 36.5l6.04-1.56A13.1 13.1 0 0 0 24 36.52c7.18 0 13-5.71 13-12.76S31.18 11 24 11zm0 23.22c-2.06 0-3.98-.6-5.59-1.63l-.4-.25-3.58.92.95-3.44-.26-.41a10.42 10.42 0 0 1-1.65-5.65c0-5.74 4.72-10.4 10.53-10.4s10.53 4.66 10.53 10.4-4.72 10.46-10.53 10.46zm5.77-7.82c-.32-.16-1.87-.91-2.16-1.01-.29-.11-.5-.16-.71.16-.21.31-.82 1.01-1 1.22-.18.21-.37.24-.69.08-.32-.16-1.34-.49-2.55-1.55-.94-.83-1.58-1.85-1.76-2.16-.18-.31-.02-.48.14-.64.14-.14.32-.36.47-.55.16-.18.21-.31.32-.52.1-.21.05-.39-.03-.55-.08-.16-.71-1.69-.97-2.31-.26-.61-.52-.53-.71-.54h-.61c-.21 0-.55.08-.84.39-.29.31-1.1 1.06-1.1 2.59s1.13 3.01 1.29 3.22c.16.21 2.22 3.35 5.38 4.7.75.32 1.34.51 1.8.66.76.24 1.44.2 1.99.12.61-.09 1.87-.75 2.13-1.48.26-.73.26-1.35.18-1.48-.08-.13-.29-.21-.6-.37z" />
            </svg>
          </a>
          <a href={SHOWROOM_INFO.facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="fx-social--fb">
            <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
              <circle cx="24" cy="24" r="20" fill="#1877F2" />
              <path fill="#fff" d="M29.93 26.25l.88-5.73h-5.5v-3.72c0-1.57.77-3.1 3.23-3.1h2.5V8.82s-2.27-.39-4.44-.39c-4.53 0-7.49 2.75-7.49 7.72v4.37h-5.03v5.73h5.03v13.86a20.1 20.1 0 0 0 6.2 0V26.25h4.62z" />
            </svg>
          </a>
        </div>

        <h4 className="fx-sub">Showroom Address</h4>
        <address>{SHOWROOM_INFO.address}</address>
        <a href={SHOWROOM_INFO.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="fx-inline">
          Get Directions →
        </a>
      </div>

      <div className="fx-col">
        <h4>Get in Touch</h4>
        <p>{SHOWROOM_INFO.timing}</p>
        <a href={`tel:${SHOWROOM_INFO.phone}`} className="fx-phone">
          {SHOWROOM_INFO.displayPhone}
        </a>
        <NewsletterForm />
      </div>
    </div>

    <div className="fx-bottom">
      <span>
        © 2026 <b>{SHOWROOM_INFO.brandName}</b>. All Rights Reserved.
      </span>
      <nav className="fx-legal" aria-label="Help and policies">
        {helpLinks.map((l) => (
          <Link key={l.href} href={l.href}>
            {l.label}
          </Link>
        ))}
      </nav>
    </div>
  </footer>
);
