import { type NextAuthOptions, getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { db } from "@/server/db";
import { checkRateLimit, rateLimiters } from "@/lib/rate-limit";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    // انتهاء الجلسة بعد 8 ساعات (يوم عمل كامل)
    maxAge: 8 * 60 * 60,
    // تجديد الجلسة إذا بقي أقل من ساعتين على انتهائها
    updateAge: 2 * 60 * 60,
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  cookies: {
    sessionToken: {
      name:
        process.env.NODE_ENV === "production"
          ? "__Secure-next-auth.session-token"
          : "next-auth.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "البريد الإلكتروني", type: "email" },
        password: { label: "كلمة المرور", type: "password" },
        ip: { label: "IP", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        // Rate limiting على محاولات تسجيل الدخول
        const ip = credentials.ip ?? "unknown";
        const rl = await checkRateLimit(rateLimiters.login, `login:${ip}`);
        if (rl && !rl.success) {
          throw new Error("تجاوزت الحد المسموح من المحاولات. حاول مجددًا بعد دقيقة.");
        }

        const user = await db.user.findUnique({
          where: { email: credentials.email },
        });

        if (!user) return null;

        const valid = await compare(credentials.password, user.password);
        if (!valid) return null;

        if (user.status !== "ACTIVE") {
          throw new Error(
            user.status === "PENDING"
              ? "حسابك قيد المراجعة من قبل المفتش"
              : "تم رفض أو تعطيل حسابك. تواصل مع مفتش المقاطعة."
          );
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          school: user.school,
          employeeId: user.employeeId,
          // نُدرج sessionVersion في الـ token لفحص الإبطال لاحقًا
          sessionVersion: user.sessionVersion,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      if (user) {
        // عند أول تسجيل دخول
        token.id = user.id;
        token.role = (user as any).role;
        token.status = (user as any).status;
        token.school = (user as any).school;
        token.employeeId = (user as any).employeeId;
        token.sessionVersion = (user as any).sessionVersion ?? 0;
      }

      // فحص إبطال الجلسة عند كل طلب (عبر مقارنة sessionVersion)
      // يضمن أن تعطيل المفتش لحساب يُبطل جلسته فورًا عند الطلب التالي
      if (token.id && typeof token.sessionVersion === "number") {
        const dbUser = await db.user.findUnique({
          where: { id: token.id as string },
          select: { status: true, sessionVersion: true, role: true },
        });

        if (!dbUser || dbUser.status !== "ACTIVE") {
          // إبطال الجلسة فورًا
          return { ...token, forceSignOut: true };
        }

        if (dbUser.sessionVersion !== token.sessionVersion) {
          // sessionVersion تغيّر → إبطال الجلسة
          return { ...token, forceSignOut: true };
        }
      }

      return token;
    },

    async session({ session, token }) {
      // إذا كانت الجلسة مُبطَلة، ارجع session فارغة (يُحيل المستخدم لصفحة الدخول)
      if ((token as any).forceSignOut) {
        return { ...session, user: undefined as any, expires: new Date(0).toISOString() };
      }

      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
        (session.user as any).status = token.status;
        (session.user as any).school = token.school;
        (session.user as any).employeeId = token.employeeId;
        (session.user as any).sessionVersion = token.sessionVersion;
      }
      return session;
    },
  },
};

export const getAuthSession = () => getServerSession(authOptions);
