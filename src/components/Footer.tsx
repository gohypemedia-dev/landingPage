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
            <svg viewBox="0 0 32 32" width="40" height="40" aria-hidden="true">
              <defs>
                <radialGradient id="ig-latest-1" cx="0.28" cy="1.05" r="1.22">
                  <stop offset="0" stopColor="#FFD600" />
                  <stop offset="0.18" stopColor="#FF7A00" />
                  <stop offset="0.48" stopColor="#FF0069" />
                  <stop offset="0.74" stopColor="#D300C5" />
                  <stop offset="1" stopColor="#7638FA" />
                </radialGradient>
                <radialGradient id="ig-latest-2" cx="0.1" cy="0.02" r="0.85">
                  <stop offset="0" stopColor="#7638FA" stopOpacity="0.95" />
                  <stop offset="0.6" stopColor="#D300C5" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect width="32" height="32" rx="8" fill="url(#ig-latest-1)" />
              <rect width="32" height="32" rx="8" fill="url(#ig-latest-2)" />
              <g transform="translate(6 6) scale(0.8333)">
                <path fill="#FFFFFF" d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077" />
              </g>
            </svg>
          </a>
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="fx-social--wa">
            <svg viewBox="0 0 32 32" width="40" height="40" aria-hidden="true">
              <circle cx="16" cy="16" r="16" fill="#25D366" />
              <g transform="translate(6 6) scale(0.8333)">
                <path fill="#FFFFFF" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
              </g>
            </svg>
          </a>
          <a href={SHOWROOM_INFO.facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="fx-social--fb">
            <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true">
              <circle cx="12" cy="12" r="11.5" fill="#FFFFFF" />
              <path fill="#0866FF" d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z" />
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
