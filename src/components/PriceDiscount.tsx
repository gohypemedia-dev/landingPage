import { formatCompareAtPrice, getProductDiscount } from "@/data/products";
import type { CurrencyCode, Product } from "@/types";

type Props = {
  product: Pick<Product, "priceUSD" | "priceINR" | "compareAtPriceINR" | "priceOnEnquiry">;
  currency: CurrencyCode;
  /** "inline": next to a price on cards. "detail": larger, with the saving, on the product page. */
  variant?: "inline" | "detail";
  className?: string;
};

/** Crossed-out compare-at price (MRP) and "% OFF", set in Admin → Products. Renders nothing without a discount. */
export function PriceDiscount({ product, currency, variant = "inline", className }: Props) {
  const discount = getProductDiscount(product);
  if (!discount) return null;
  return (
    <span className={`price-discount price-discount--${variant}${className ? ` ${className}` : ""}`} suppressHydrationWarning>
      <s className="price-discount__mrp" aria-label={`Original price ${formatCompareAtPrice(discount.compareAtINR, currency)}`}>
        {formatCompareAtPrice(discount.compareAtINR, currency)}
      </s>
      <span className="price-discount__off">{discount.percentOff}% OFF</span>
      {variant === "detail" && (
        <span className="price-discount__save">You save {formatCompareAtPrice(discount.savingsINR, currency)}</span>
      )}
    </span>
  );
}

/** Small "% OFF" ribbon for the corner of a product photo. */
export function DiscountBadge({ product, className }: Pick<Props, "product" | "className">) {
  const discount = getProductDiscount(product);
  if (!discount) return null;
  return <span className={`discount-badge${className ? ` ${className}` : ""}`}>{discount.percentOff}% OFF</span>;
}
