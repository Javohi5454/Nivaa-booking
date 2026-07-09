import { Injectable, OnModuleDestroy } from "@nestjs/common";
import Redis from "ioredis";

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly client = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", {
    lazyConnect: true,
    maxRetriesPerRequest: 1
  });

  async onModuleDestroy() {
    await this.client.quit();
  }

  async lock(key: string, ttlMs: number) {
    await this.client.connect().catch(() => undefined);
    const value = `${Date.now()}:${Math.random()}`;
    const result = await this.client.set(key, value, "PX", ttlMs, "NX");
    if (result !== "OK") return null;
    return {
      value,
      release: async () => {
        const script =
          "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end";
        await this.client.eval(script, 1, key, value);
      }
    };
  }

  async setJson(key: string, payload: unknown, ttlSeconds: number) {
    await this.client.connect().catch(() => undefined);
    await this.client.set(key, JSON.stringify(payload), "EX", ttlSeconds);
  }
}

