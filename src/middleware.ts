import { withAuth } from "next-auth/middleware";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Security Headers - تُطبَّق على جميع الاستجابات
 */
function addSecurityHeaders(response: NextResponse): NextResponse {
  // منع التضمين في iframe (حماية من Clickjacking)
  response.headers.set("X-Frame-Options", "DENY");
  // منع MIME sniffing
  response.headers.set("X-Content-Type-Options", "nosniff");
  // HSTS: إجبار HTTPS لمدة سنة مع includeSubDomains
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains; preload"
  );
  // Referrer policy
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  // Permissions policy: تقييد الوصول لمستشعرات الجهاز
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), interest-cohort=()"
  );
  // Content Security Policy
  const csp = [
    "default-src 'self'",
    // السماح بـ inline styles وscripts لـ Next.js (nonce مثالي لكن يحتاج SSR خاص)
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https://api.anthropic.com https://*.upstash.io https://*.sentry.io",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");

  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export default withAuth(
  function middleware(req: NextRequest) {
    const token = (req as any).nextauth?.token as any;
    const { pathname } = req.nextUrl;

    // إبطال الجلسة: إذا حمل الـ token علامة forceSignOut، أُعيد للـ login فورًا
    if (token?.forceSignOut) {
      const response = NextResponse.redirect(new URL("/login?reason=session_expired", req.url));
      // حذف الكوكي يدويًا
      response.cookies.delete("next-auth.session-token");
      response.cookies.delete("__Secure-next-auth.session-token");
      return addSecurityHeaders(response);
    }

    if (!token) return addSecurityHeaders(NextResponse.next());

    // فصل الصلاحيات بين الأستاذ والمفتش
    if (pathname.startsWith("/inspector") && token.role !== "INSPECTOR") {
      return addSecurityHeaders(NextResponse.redirect(new URL("/teacher/dashboard", req.url)));
    }

    if (pathname.startsWith("/teacher") && token.role !== "TEACHER") {
      return addSecurityHeaders(NextResponse.redirect(new URL("/inspector/dashboard", req.url)));
    }

    // الحسابات غير المفعّلة تُحال لصفحة الانتظار
    if (token.status !== "ACTIVE" && pathname !== "/pending-approval") {
      return addSecurityHeaders(NextResponse.redirect(new URL("/pending-approval", req.url)));
    }

    const response = NextResponse.next();
    return addSecurityHeaders(response);
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl;
        // السماح بصفحات عامة بدون token
        if (["/login", "/register", "/pending-approval"].some((p) => pathname.startsWith(p))) {
          return true;
        }
        return !!token;
      },
    },
    pages: { signIn: "/login" },
  }
);

export const config = {
  matcher: [
    "/teacher/:path*",
    "/inspector/:path*",
    "/pending-approval",
    "/((?!api|_next/static|_next/image|favicon.ico|login|register).*)",
  ],
};
