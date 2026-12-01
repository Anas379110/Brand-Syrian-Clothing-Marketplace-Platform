import {NextResponse} from 'next/server';
import {cookies} from 'next/headers';
import {API_BASE, SESSION_COOKIE} from '../../../../../../lib/session';

export async function POST(request: Request, {params}: {params: Promise<{id: string}>}) {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return NextResponse.json({message: 'unauthorized'}, {status: 401});
  const {id} = await params;
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({message: 'invalid body'}, {status: 400});
  const res = await fetch(`${API_BASE}/admin/orders/${id}/resolve-dispute`, {
    method: 'POST',
    headers: {'content-type': 'application/json', authorization: `Bearer ${token}`},
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, {status: res.status});
}
