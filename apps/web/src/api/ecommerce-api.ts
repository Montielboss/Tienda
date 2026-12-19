export const CART_STORAGE_KEY = "ecommerce_cart";

export interface CurrencyInfo {
  code: string;
  symbol?: string;
}

export interface ProductVariant {
  id: string;
  title?: string;
  price_in_cents: number;
  sale_price_in_cents?: number | null;
  currency_info?: CurrencyInfo;
}

export interface ProductListItem {
  id: string;
  title: string;
  image?: string | null;
  variants: ProductVariant[];
}

export interface CartLine {
  productId: string;
  variantId: string;
  title: string;
  variantTitle?: string;
  priceInCents: number;
  currencyInfo?: CurrencyInfo;
  image?: string | null;
  quantity: number;
}

export function cartLineKey(line: Pick<CartLine, "productId" | "variantId">): string {
  return `${line.productId}:${line.variantId}`;
}

export enum EcommerceTrackingEvent {
  ADD_TO_CART = "add_to_cart",
  REMOVE_FROM_CART = "remove_from_cart",
  VIEW_ITEM = "view_item",
  BEGIN_CHECKOUT = "begin_checkout",
}

export interface EcommerceTrackingItem {
  id: string;
  title?: string;
  price_in_cents?: number;
  quantity?: number;
}

export function trackEcommerceEvent(_event: EcommerceTrackingEvent, _items?: EcommerceTrackingItem[]) {
  // No-op stub for local development
}

export class EcommerceApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

export async function getProducts(_params?: Record<string, unknown>): Promise<{ products: ProductListItem[] }> {
  return { products: [] };
}

export async function getProduct(_idOrHandle: string): Promise<ProductListItem | null> {
  return null;
}

export async function getProductByHandle(_handle: string): Promise<ProductListItem | null> {
  return null;
}

export function toPriceUnits(cents: number): number {
  return cents / 100;
}

export function formatCurrency(cents: number, currency?: CurrencyInfo): string {
  const code = currency?.code ?? "MXN";
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: code }).format(cents / 100);
}

export async function getProductQuantities(_ids: string[]): Promise<Record<string, number>> {
  return {};
}

export async function initializeCheckout(_params?: unknown): Promise<{ url?: string }> {
  return {};
}

export async function getProductReviews(_productId: string): Promise<{ reviews: unknown[]; averageRating: number; totalCount: number }> {
  return { reviews: [], averageRating: 0, totalCount: 0 };
}

export async function createProductReview(_productId: string, _data: unknown): Promise<unknown> {
  return {};
}
