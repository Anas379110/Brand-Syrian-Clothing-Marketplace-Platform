import {API_BASE} from './session';
import type {VendorOrder, VendorProfile} from './vendor';

export type {VendorOrder, VendorProfile};

async function authed<T>(path: string, token: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {headers: {authorization: `Bearer ${token}`}, cache: 'no-store'});
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const adminApi = {
  vendors: (token: string) => authed<VendorProfile[]>('/admin/vendors', token),
  orders: (token: string, status?: string) =>
    authed<VendorOrder[]>(`/admin/orders${status ? `?status=${status}` : ''}`, token),
};
