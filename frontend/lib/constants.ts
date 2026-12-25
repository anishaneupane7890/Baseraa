import type {
  AreaUnit,
  BlogCategory,
  ListingType,
  PropertyCategory,
} from "./types";

export const DEFAULT_CURRENCY = "NPR";

export const CURRENCY_OPTIONS = ["NPR", "USD", "INR"] as const;

export const PROPERTY_CATEGORIES: { value: PropertyCategory; label: string }[] = [
  { value: "home", label: "Home" },
  { value: "land", label: "Land" },
  { value: "apartment", label: "Apartment" },
];

export const LISTING_TYPES: { value: ListingType; label: string; navLabel: string }[] = [
  { value: "sale", label: "For Sale", navLabel: "Buy" },
  { value: "rent", label: "For Rent", navLabel: "Rent" },
];

export const AREA_UNITS: { value: AreaUnit; label: string }[] = [
  { value: "sqft", label: "Sq. Ft." },
  { value: "aana", label: "Aana" },
  { value: "ropani", label: "Ropani" },
  { value: "dhur", label: "Dhur" },
  { value: "acres", label: "Acres" },
];

export const BLOG_CATEGORIES: { value: BlogCategory; label: string }[] = [
  { value: "market_trends", label: "Market Trends" },
  { value: "property_deals", label: "Property Deals" },
  { value: "buyer_guides", label: "Buyer Guides" },
  { value: "financing", label: "Financing" },
];

export const CATEGORY_LABELS: Record<PropertyCategory, string> = {
  home: "Home",
  land: "Land",
  apartment: "Apartment",
};

export const LISTING_TYPE_LABELS: Record<ListingType, string> = {
  sale: "Buy",
  rent: "Rent",
};

export const BLOG_CATEGORY_LABELS: Record<BlogCategory, string> = {
  market_trends: "Market Trends",
  property_deals: "Property Deals",
  buyer_guides: "Buyer Guides",
  financing: "Financing",
};

export const PUBLIC_NAV_LINKS = [
  { href: "/properties?listingType=sale", label: "Buy" },
  { href: "/properties?listingType=rent", label: "Rent" },
  { href: "/dashboard/seller", label: "Sell" },
  { href: "/mortgage", label: "Mortgage Calculator" },
  { href: "/blog", label: "Market Blog" },
] as const;

export const HERO_PRICE_PRESETS = [
  { label: "Any Price", min: "", max: "" },
  { label: "Under 50L", min: "", max: "5000000" },
  { label: "50L – 1.5Cr", min: "5000000", max: "15000000" },
  { label: "1.5Cr – 3Cr", min: "15000000", max: "30000000" },
  { label: "3Cr+", min: "30000000", max: "" },
] as const;

export const RENT_PRICE_PRESETS = [
  { label: "Any Rent", min: "", max: "" },
  { label: "Under 30k", min: "", max: "30000" },
  { label: "30k – 75k", min: "30000", max: "75000" },
  { label: "75k – 1.5L", min: "75000", max: "150000" },
  { label: "1.5L+", min: "150000", max: "" },
] as const;

export const PLACEHOLDER_IMAGES: Record<PropertyCategory, string> = {
  home: "/images/featured-home.jpg",
  land: "/images/land-parcel.jpg",
  apartment: "/images/apartment-interior.jpg",
};
