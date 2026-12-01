import { App, cert, initializeApp } from "firebase-admin";
import { getMessaging } from "firebase-admin/messaging";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cacheService, CacheService } from "./cache.service";
import mongoose from "mongoose";
import { FIREBASE_SERVICE_ACCOUNT_PATH } from "../../config";

type UserIdType = mongoose.Types.ObjectId | string;

export class NotificationService {
  private cacheService: CacheService;
  private client: App;
  constructor() {
    this.cacheService = cacheService;
    const serviceAccount = JSON.parse(readFileSync(resolve(FIREBASE_SERVICE_ACCOUNT_PATH), "utf-8"));
    this.client = initializeApp({
      credential: cert(serviceAccount),
    });
  }

  key({ userId }: { userId: UserIdType }) {
    return `user:FCM:${userId.toString()}`;
  }

  async addFCM({ userId, FCM }: { userId: UserIdType; FCM: string }) {
    return await this.cacheService.sAdd({ key: this.key({ userId }), value: FCM });
  }

  async removeFCM({ userId, FCM }: { userId: UserIdType; FCM: string }) {
    return await this.cacheService.sRem({ key: this.key({ userId }), value: FCM });
  }

  async getFCMs({ userId }: { userId: UserIdType }) {
    return await this.cacheService.sMembers({ key: this.key({ userId }) });
  }

  async hasFCM({ userId }: { userId: UserIdType }) {
    return await this.cacheService.sCard({ key: this.key({ userId }) });
  }

  async removeFCMUser({ userId }: { userId: UserIdType }) {
    return await this.cacheService.del({ key: this.key({ userId }) });
  }

  async sendNotification({ token, notification }: { token: string; notification: { title: string; body: string; imageUrl?: string } }) {
    return await getMessaging(this.client).send({
      token,
      notification,
    });
  }
  
  async sendNotifications({
    userId,
    tokens,
    notification,
  }: {
    userId: UserIdType;
    tokens: string[];
    notification: { title: string; body: string; imageUrl?: string };
  }) {
    const results = await Promise.allSettled(
      tokens.map((token) =>
        this.sendNotification({
          token,
          notification,
        }),
      ),
    );

    const deadCodes = ["messaging/registration-token-not-registered", "messaging/invalid-registration-token"];

    for (let i = 0; i < results.length; i++) {
      const result = results[i];
      if (result?.status === "rejected" && deadCodes.includes(result.reason?.code)) {
        await this.removeFCM({ userId, FCM: tokens[i] as string });
      }
    }

    return results;
  }
}

export const notificationService = new NotificationService();
