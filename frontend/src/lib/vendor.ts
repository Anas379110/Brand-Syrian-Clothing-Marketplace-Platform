import {API_BASE} from './session';

export interface VendorProfile {
  id: string;
  storeName: string;
  slug: string;
  bio: string | null;
  status: 'APPROVED' | 'PENDING' | 'SUSPENDED';
}
export interface VendorProduct {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  priceCents: number;
  currency: string;
  stock: number;
  status: 'ACTIVE' | 'DRAFT' | 'ARCHIVED';
  categoryId: string;
}
export interface VendorOrder {
  id: string;
  status: string;
  totalCents: number;
  currency: string;
  createdAt: string;
  addressJson: {fullName?: string; city?: string};
  items: {id: string; quantity: number; unitPriceCents: number; productId: string}[];
  payment: {status: string; method: string} | null;
}

async function authed<T>(path: string, token: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {headers: {authorization: `Bearer ${token}`}, cache: 'no-store'});
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const vendorApi = {
  profile: (token: string) => authed<VendorProfile>('/vendors/me', token),
  products: (token: string) => authed<VendorProduct[]>('/vendor/products', token),
  orders: (token: string) => authed<VendorOrder[]>('/vendor/orders', token),
};
