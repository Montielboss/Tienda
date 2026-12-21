import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { normalizeStoreSettings } from "@/lib/store-settings";

export const CART_STORAGE_KEY = "ecommerce_cart";

export interface CurrencyInfo {
  code: string;
  symbol?: string;
  decimal_digits?: number;
}

export interface ProductOption {
  id: string;
  title: string;
  values: { value: string }[];
}

export interface ProductVariantOption {
  option_id: string;
  value: string;
}

export interface ProductVariant {
  id: string;
  title?: string;
  price_in_cents: number;
  price_formatted: string;
  sale_price_in_cents?: number | null;
  sale_price_formatted?: string | null;
  currency_info?: CurrencyInfo;
  options: ProductVariantOption[];
  manage_inventory: boolean;
  inventory_quantity?: number;
  image_url?: string;
  donation?: {
    allow_custom_amount?: boolean;
    min_amount?: number;
    max_amount?: number | null;
  };
}

export interface ProductListItem {
  id: string;
  title: string;
  url_handle: string;
  stockAvailable: number | null;
  image?: string | null;
  images?: { url: string; order: number; type: string }[];
  price_in_cents: number;
  price_formatted: string;
  currency_info: CurrencyInfo;
  variants: ProductVariant[];
  options: ProductOption[];
  custom_fields: unknown[];
  purchasable: boolean;
  type: { value: string };
  ribbon_text?: string;
  category?: string;
  order: number;
}

export interface Product extends ProductListItem {
  description: string;
  currency: string;
  images: { url: string; order: number; type: string }[];
  additional_info: { id: string; title: string; description: string; order: number }[];
  related_products: {
    related_type: string;
    related_id: string;
    position: number;
    section_title?: string;
  }[];
  seo: { title: string; description: string; image: string; noindex: boolean };
  reviews_analytics?: { total_reviews: number; average_rating: number } | null;
  updated_at?: string;
}

export interface CartLine {
  productId: string;
  variantId: string;
  title: string;
  variantTitle?: string;
  stockAvailable?: number | null;
  variantStockAvailable?: number | null;
  priceInCents: number;
  currencyInfo?: CurrencyInfo;
  image?: string | null;
  quantity: number;
  manageInventory?: boolean;
  donationAmountInCents?: number;
  comboItems?: {
    productId: string;
    variantId: string;
    title: string;
    quantity: number;
    priceInCents: number;
    stockAvailable?: number | null;
    variantStockAvailable?: number | null;
    manageInventory?: boolean;
  }[];
}

export function cartLineKey(line: Pick<CartLine, "productId" | "variantId">): string {
  return `${line.productId}:${line.variantId}`;
}

export enum EcommerceTrackingEvent {
  AddToCart = "add_to_cart",
  RemoveFromCart = "remove_from_cart",
  ViewItem = "view_item",
  ViewCart = "view_cart",
  BeginCheckout = "begin_checkout",
}

export interface EcommerceTrackingItem {
  id: string;
  title?: string;
  price_in_cents?: number;
  quantity?: number;
}

export function trackEcommerceEvent(_event: EcommerceTrackingEvent | Record<string, unknown>, _items?: EcommerceTrackingItem[]) {
  // No-op stub for local development
}

export class EcommerceApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

type ProductData = Record<string, unknown>;

function isProductData(value: unknown): value is ProductData {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function productData(value: unknown): ProductData {
  return isProductData(value) ? value : {};
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function number(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

export function trackedProductUnits(value: unknown): number | null {
  const inventory = productData(productData(value).inventory);
  const units = number(inventory.unitsAvailable);
  return units !== undefined && Number.isInteger(units) && units >= 0 ? units : null;
}

function boolean(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

function values(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function firstText(data: ProductData, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const result = text(data[key]);
    if (result) return result;
  }
  return undefined;
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function normalizeCurrencyInfo(value: unknown, fallbackCode = "MXN"): CurrencyInfo {
  const data = productData(value);
  const code = (firstText(data, "code") ?? fallbackCode).toUpperCase();
  const symbol = text(data.symbol);
  const decimalDigits = number(data.decimal_digits);
  return {
    code: /^[A-Z]{3}$/.test(code) ? code : "MXN",
    ...(symbol ? { symbol } : {}),
    ...(decimalDigits !== undefined ? { decimal_digits: decimalDigits } : {}),
  };
}

function normalizeOption(value: unknown, index: number): ProductOption | null {
  const data = productData(value);
  const title = text(data.title);
  if (!title) return null;
  const optionValues = values(data.values)
    .map(item => typeof item === "string" ? item : text(productData(item).value))
    .filter((item): item is string => Boolean(item))
    .map(item => ({ value: item }));
  return { id: text(data.id) ?? `option-${index + 1}`, title, values: optionValues };
}

function normalizeVariant(
  value: unknown,
  index: number,
  productId: string,
  productPrice: number,
  currencyInfo: CurrencyInfo,
  productImage?: string,
): ProductVariant {
  const data = productData(value);
  const variantPrice = number(data.price_in_cents) ?? productPrice;
  const variantCurrency = normalizeCurrencyInfo(data.currency_info, currencyInfo.code);
  const rawDonation = productData(data.donation);
  const donation = Object.keys(rawDonation).length
    ? {
        allow_custom_amount: boolean(rawDonation.allow_custom_amount) ?? false,
        ...(number(rawDonation.min_amount) !== undefined ? { min_amount: number(rawDonation.min_amount) } : {}),
        ...(number(rawDonation.max_amount) !== undefined || rawDonation.max_amount === null
          ? { max_amount: number(rawDonation.max_amount) ?? null }
          : {}),
      }
    : undefined;

  return {
    id: text(data.id) ?? `${productId}-variant-${index + 1}`,
    ...(text(data.title) ? { title: text(data.title) } : {}),
    price_in_cents: variantPrice,
    price_formatted: text(data.price_formatted) ?? formatCurrency(variantPrice, variantCurrency),
    ...(number(data.sale_price_in_cents) !== undefined || data.sale_price_in_cents === null
      ? { sale_price_in_cents: number(data.sale_price_in_cents) ?? null }
      : {}),
    ...(text(data.sale_price_formatted) || data.sale_price_formatted === null
      ? { sale_price_formatted: text(data.sale_price_formatted) ?? null }
      : {}),
    currency_info: variantCurrency,
    options: values(data.options).flatMap(item => {
      const option = productData(item);
      const optionId = text(option.option_id);
      const optionValue = text(option.value);
      return optionId && optionValue ? [{ option_id: optionId, value: optionValue }] : [];
    }),
    manage_inventory: boolean(data.manage_inventory) ?? false,
    ...(number(data.inventory_quantity) !== undefined ? { inventory_quantity: number(data.inventory_quantity) } : {}),
    ...(text(data.image_url) || productImage ? { image_url: text(data.image_url) ?? productImage } : {}),
    ...(donation ? { donation } : {}),
  };
}

export function normalizeProduct(id: string, value: unknown): Product {
  const data = productData(value);
  const title = firstText(data, "title", "name", "nombre");
  if (!title) throw new EcommerceApiError(`El producto ${id} necesita un nombre (title).`, 400);

  const cents = number(data.price_in_cents);
  const priceInPesos = number(data.price) ?? number(data.precio);
  const priceInCents = cents ?? (priceInPesos !== undefined ? Math.round(priceInPesos * 100) : undefined);
  if (priceInCents === undefined || priceInCents < 0) {
    throw new EcommerceApiError(`El producto "${title}" necesita un precio numérico (price, en pesos).`, 400);
  }

  const image = firstText(data, "image", "image_url", "imagen") ?? null;
  const category = firstText(data, "category", "categoria");
  const stockAvailable = trackedProductUnits(data);
  const currencyInfo = normalizeCurrencyInfo(data.currency_info, firstText(data, "currency") ?? "MXN");
  const currency = firstText(data, "currency") ?? currencyInfo.code;
  const description = firstText(data, "description", "descripcion") ?? "";
  const urlHandle = firstText(data, "url_handle", "handle", "slug") ?? slugify(title);
  const rawVariants = values(data.variants);
  const variants = rawVariants.length
    ? rawVariants.map((variant, index) => normalizeVariant(variant, index, id, priceInCents, currencyInfo, image ?? undefined))
    : [normalizeVariant({}, 0, id, priceInCents, currencyInfo, image ?? undefined)];
  const rawType = data.type;
  const typeValue = typeof rawType === "string" ? rawType : text(productData(rawType).value);
  const rawSeo = productData(data.seo);
  const seo = {
    title: text(rawSeo.title) ?? title,
    description: text(rawSeo.description) ?? description,
    image: text(rawSeo.image) ?? image ?? "",
    noindex: boolean(rawSeo.noindex) ?? false,
  };

  return {
    id,
    title,
    url_handle: urlHandle,
    stockAvailable,
    ...(image ? { image } : {}),
    ...(category ? { category } : {}),
    price_in_cents: priceInCents,
    price_formatted: text(data.price_formatted) ?? formatCurrency(priceInCents, currencyInfo),
    currency_info: currencyInfo,
    variants,
    options: values(data.options)
      .map(normalizeOption)
      .filter((option): option is ProductOption => option !== null),
    custom_fields: values(data.custom_fields),
    purchasable: boolean(data.purchasable) ?? true,
    type: { value: typeValue ?? "physical" },
    ...(firstText(data, "ribbon_text") ? { ribbon_text: firstText(data, "ribbon_text") } : {}),
    order: number(data.order) ?? 0,
    description,
    currency,
    images: values(data.images)
      .map((item, index) => {
        const imageData = productData(item);
        const url = typeof item === "string" ? text(item) : text(imageData.url);
        return url ? { url, order: number(imageData.order) ?? index, type: text(imageData.type) ?? 'image' } : null;
      })
      .filter((item): item is { url: string; order: number; type: string } => item !== null),
    additional_info: values(data.additional_info)
      .map((item, index) => {
        const info = productData(item);
        const infoTitle = text(info.title);
        return infoTitle
          ? {
              id: text(info.id) ?? `info-${index + 1}`,
              title: infoTitle,
              description: text(info.description) ?? "",
              order: number(info.order) ?? index,
            }
          : null;
      })
      .filter((item): item is { id: string; title: string; description: string; order: number } => item !== null),
    related_products: values(data.related_products).flatMap(item => {
      const related = productData(item);
      const relatedType = text(related.related_type);
      const relatedId = text(related.related_id);
      const sectionTitle = text(related.section_title);
      return relatedType && relatedId
        ? [{
            related_type: relatedType,
            related_id: relatedId,
            position: number(related.position) ?? 0,
            ...(sectionTitle ? { section_title: sectionTitle } : {}),
          }]
        : [];
    }),
    seo,
    ...(isProductData(data.reviews_analytics)
      ? {
          reviews_analytics: {
            total_reviews: number(data.reviews_analytics.total_reviews) ?? 0,
            average_rating: number(data.reviews_analytics.average_rating) ?? 0,
          },
        }
      : {}),
    ...(firstText(data, "updated_at") ? { updated_at: firstText(data, "updated_at") } : {}),
  };
}

export async function getProducts(params?: Record<string, unknown>): Promise<{ products: Product[]; count: number }> {
  const snap = await getDocs(collection(db, "products"));
  const all = snap.docs
    .map(doc => normalizeProduct(doc.id, doc.data()));
  const offset = Math.max(0, number(params?.offset) ?? 0);
  const limit = number(params?.limit) ?? all.length;
  return { products: all.slice(offset, offset + limit), count: all.length };
}

export async function getProduct(_idOrHandle: string): Promise<Product> {
  return getProductByHandle(_idOrHandle);
}

export async function getProductByHandle(handle: string): Promise<Product> {
  const [snap, config] = await Promise.all([
    getDocs(collection(db, "products")),
    getDoc(doc(db, "settings", "store-config")),
  ]);
  const showOutOfStock = normalizeStoreSettings(config.exists() ? config.data() : undefined).catalog.showOutOfStock;
  const match = snap.docs
    .map(doc => normalizeProduct(doc.id, doc.data()))
    .find(product => product.url_handle === handle && (showOutOfStock || product.stockAvailable !== 0));
  if (!match) throw new EcommerceApiError("Producto no encontrado.", 404);
  return match;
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
