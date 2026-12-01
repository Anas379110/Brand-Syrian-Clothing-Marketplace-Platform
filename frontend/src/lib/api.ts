const API_BASE = process.env.BRAND_API_URL ?? 'http://127.0.0.1:3101/api/v1';

export interface ProductImage {id: string; url: string; alt: string | null; position: number}
export interface Product {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  priceCents: number;
  currency: string;
  stock: number;
  status: string;
  images?: ProductImage[];
  category?: {slug: string};
  vendor?: {storeName: string; slug: string};
}
export interface ProductPage {items: Product[]; page: number; pageSize: number; total: number}
export interface Category {id: string; slug: string; nameAr: string; nameEn: string}
export interface Review {
  id: string;
  rating: number;
  body: string;
  createdAt: string;
  author: {displayName: string};
}

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {cache: 'no-store'});
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const api = {
  products: (query = '') => get<ProductPage>(`/products${query}`),
  productBySlug: (slug: string) => get<Product>(`/products/${slug}`),
  categories: () => get<Category[]>(`/categories`),
  reviews: (slug: string) => get<{reviews: Review[]; summary: {average: number | null; count: number}}>(`/products/${slug}/reviews`),
};

export function formatPrice(priceCents: number, locale: string): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-SY' : 'en-US', {maximumFractionDigits: 0}).format(priceCents);
}
