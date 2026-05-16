export type UserRole = "customer" | "merchant" | "admin";
export type ProductStatus = "draft" | "active" | "archived" | "pending_review";
export type OrderStatus = "pending" | "paid" | "fulfilled" | "cancelled";
export type AccountType = "customer" | "wholesale";
export type WholesaleStatus = "none" | "pending" | "approved" | "rejected";
export type PriceMode = "retail" | "wholesale";

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string | null;
  phone: string | null;
  account_type: AccountType;
  wholesale_status: WholesaleStatus;
  company_name: string | null;
  org_number: string | null;
  vat_number: string | null;
  billing_address: Record<string, unknown> | null;
  billing_email: string | null;
  created_at: string;
  updated_at: string;
}

export interface Merchant {
  id: string;
  owner_id: string;
  slug: string;
  store_name: string;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  stripe_account_id: string | null;
  onboarding_complete: boolean;
  approved: boolean;
  /** Har någon gång godkänts av admin (skiljer avpublicering från första ansökan). */
  ever_approved: boolean;
  /** Fullständig ansökan till Nordmark: företaget, sortiment, plan. */
  seller_application: string;
  application_rejected_at: string | null;
  application_review_note: string | null;
  wholesale_enabled: boolean;
  wholesale_min_order: number;
  wholesale_notes: string | null;
  hero_title: string | null;
  hero_subtitle: string | null;
  about: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  contact_address: string | null;
  social_instagram: string | null;
  social_facebook: string | null;
  social_tiktok: string | null;
  social_website: string | null;
  accent_color: string | null;
  seo_title: string | null;
  seo_description: string | null;
  og_image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  parent_id: string | null;
  slug: string;
  name: string;
  image_url: string | null;
  sort_order: number;
  created_at: string;
}

export interface Brand {
  id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  description: string | null;
  created_at: string;
}

export interface Product {
  id: string;
  merchant_id: string;
  slug: string;
  title: string;
  description: string | null;
  brand_id: string | null;
  category_id: string | null;
  base_price: number;
  currency: string;
  status: ProductStatus;
  review_note: string | null;
  search_text: string | null;
  seo_title: string | null;
  seo_description: string | null;
  og_image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface MerchantCustomerNote {
  id: string;
  merchant_id: string;
  customer_user_id: string | null;
  customer_email: string | null;
  notes: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string;
  size: string | null;
  color: string | null;
  color_hex: string | null;
  price: number;
  stock_qty: number;
  wholesale_price: number | null;
  wholesale_min_qty: number;
  created_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  variant_id: string | null;
  url: string;
  sort_order: number;
  alt_text: string | null;
}

export interface Cart {
  id: string;
  user_id: string | null;
  session_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CartItem {
  id: string;
  cart_id: string;
  variant_id: string;
  qty: number;
  price_mode: PriceMode;
  created_at: string;
}

export type MerchantReturnStatus = "open" | "approved" | "received" | "closed" | "rejected";

export interface MerchantReturnRequest {
  id: string;
  merchant_id: string;
  order_id: string;
  status: MerchantReturnStatus;
  reason: string | null;
  merchant_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface MerchantDiscountCode {
  id: string;
  merchant_id: string;
  code: string;
  percent_off: number;
  min_subtotal_kr: number;
  active: boolean;
  expires_at: string | null;
  max_redemptions: number | null;
  redemption_count: number;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  user_id: string | null;
  merchant_id: string;
  stripe_session_id: string | null;
  stripe_payment_intent_id: string | null;
  status: OrderStatus;
  order_type: PriceMode;
  subtotal: number;
  fee: number;
  shipping: number;
  total: number;
  currency: string;
  shipping_address: Record<string, unknown> | null;
  customer_email: string | null;
  fulfilled_at: string | null;
  packed_at: string | null;
  shipped_at: string | null;
  discount_code_id: string | null;
  discount_amount_kr: number;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  variant_id: string;
  qty: number;
  unit_price: number;
  price_mode: PriceMode;
  snapshot: Record<string, unknown>;
}

export interface WebhookEvent {
  id: string;
  stripe_event_id: string;
  type: string;
  payload: Record<string, unknown>;
  processed_at: string;
}
