
import { redis } from "@/src/lib/redis";

export async function invalidateDashboardCache(userId: string) {
  await redis.incr(`dashboard:version:${userId}`);
}
