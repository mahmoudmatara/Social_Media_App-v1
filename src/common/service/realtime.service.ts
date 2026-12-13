import { cacheService, CacheService } from "./cache.service";
import mongoose from "mongoose";

type UserIdType = mongoose.Types.ObjectId | string;

export class RealtimeService {
  private cacheService: CacheService;
  constructor() {
    this.cacheService = cacheService;
  }

  key({ userId }: { userId: UserIdType }) {
    return `user:Socket:${userId.toString()}`;
  }

  async addSocket({ userId, socket }: { userId: UserIdType; socket: string }) {
    return await this.cacheService.sAdd({ key: this.key({ userId }), value: socket });
  }

  async removeSocket({ userId, socket }: { userId: UserIdType; socket: string }) {
    return await this.cacheService.sRem({ key: this.key({ userId }), value: socket });
  }

  async getSockets({ userId }: { userId: UserIdType }) {
    return await this.cacheService.sMembers({ key: this.key({ userId }) });
  }

  async hasSocket({ userId }: { userId: UserIdType }) {
    return await this.cacheService.sCard({ key: this.key({ userId }) });
  }

  async removeSocketUser({ userId }: { userId: UserIdType }) {
    return await this.cacheService.del({ key: this.key({ userId }) });
  }
}

export const realtimeService = new RealtimeService();
