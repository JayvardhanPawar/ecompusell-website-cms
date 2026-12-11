import {NextResponse} from 'next/server';
export function proxy(){const r=NextResponse.next();r.headers.set('X-Content-Type-Options','nosniff');r.headers.set('Referrer-Policy','strict-origin-when-cross-origin');r.headers.set('Strict-Transport-Security','max-age=31536000');r.headers.set('Content-Security-Policy',"object-src 'none'; base-uri 'self'; frame-ancestors 'self'");return r}
