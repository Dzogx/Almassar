/**
 * Rate Limiting - Upstash Redis
 * يحمي جميع نقاط الدخول الحساسة من Brute Force و DoS
 */
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// التحقق من وجود متغيرات البيئة في وقت التشغيل
function createRedis(): Redis | null {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    console.warn(
      "[RateLimit] Upstash Redis غير مُهيأ - Rate limiting معطّل. " +
      "أضف UPSTASH_REDIS_REST_URL و UPSTASH_REDIS_REST_TOKEN لتفعيله."
    );
    return null;
  }
  return new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });
}

const redis = createRedis();

function makeLimiter(requests: number, windowSeconds: number) {
  if (!redis) return null;
  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(requests, `${windowSeconds} s`),
    analytics: true,
  });
}

export const rateLimiters = {
  /** تسجيل الدخول: 10 محاولات كل دقيقة لكل IP */
  login: makeLimiter(10, 60),
  /** طلبات التسجيل: 3 طلبات كل 5 دقائق لكل IP */
  register: makeLimiter(3, 300),
  /** طلبات الدعوات (إنشاء): 20 كل ساعة للمفتش */
  invitations: makeLimiter(20, 3600),
  /** استدعاءات AI: 30 كل ساعة لكل مستخدم */
  ai: makeLimiter(30, 3600),
};

/**
 * فحص حد الطلبات - يُعيد null إذا كان الـ rate limiting معطلاً
 */
export async function checkRateLimit(
  limiter: Ratelimit | null,
  identifier: string
): Promise<{ success: boolean; remaining: number; reset: Date } | null> {
  if (!limiter) return null;

  const result = await limiter.limit(identifier);
  return {
    success: result.success,
    remaining: result.remaining,
    reset: new Date(result.reset),
  };
}
