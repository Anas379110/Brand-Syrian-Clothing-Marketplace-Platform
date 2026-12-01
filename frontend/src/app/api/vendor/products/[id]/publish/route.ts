import {NextResponse} from 'next/server';
import {cookies} from 'next/headers';
import {API_BASE, SESSION_COOKIE} from '../../../../../../lib/session';

export async function POST(_request: Request, {params}: {params: Promise<{id: string}>}) {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return NextResponse.json({message: 'unauthorized'}, {status: 401});
  const {id} = await params;
  const res = await fetch(`${API_BASE}/vendor/products/${id}/publish`, {
    method: 'POST',
    headers: {authorization: `Bearer ${token}`},
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, {status: res.status});
}
