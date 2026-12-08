import { notificationRepository, NotificationRepository } from "../../common/repository";
import { NotificationTypeEnum } from "../../common/enum";
import mongoose from "mongoose";
import { HydratedUser } from "../../model";
import { ListDto } from "./dto/notification.dto";
import { toObjectId } from "../../common/utils";
import { NotFoundException } from "../../common/exception";
import { notificationService, NotificationService } from "../../common/service";

export class UserNotificationService {
  private readonly notificationRepository: NotificationRepository;
  private readonly notificationService: NotificationService;

  constructor() {
    this.notificationRepository = notificationRepository;
    this.notificationService = notificationService;
  }

  async createNotification({
    senderId,
    recipientId,
    type,
    postId,
    commentId,
    push,
  }: {
    senderId: mongoose.Types.ObjectId;
    recipientId: mongoose.Types.ObjectId;
    type: NotificationTypeEnum;
    postId?: mongoose.Types.ObjectId;
    commentId?: mongoose.Types.ObjectId;
    push?: { title: string; body: string };
  }) {
    console.log("createNotification | push passed?", !!push);
    if (senderId.equals(recipientId)) return null;

    const notification = await this.notificationRepository.create({
      data: {
        senderId,
        recipientId,
        type,
        postId,
        commentId,
      },
    });
    if (push) await this.pushToUser(recipientId, push);
    return notification;
  }
  private async pushToUser(userId: string | mongoose.Types.ObjectId, notification: { title: string; body: string }) {
    try {
      const tokens = await this.notificationService.getFCMs({ userId });
      if (!tokens.length) return;
      await this.notificationService.sendNotifications({ userId, tokens, notification });
    } catch (error) {
      console.log("Push failed", error);
    }
  }

  async getNotifications(user: HydratedUser, { page, limit }: ListDto) {
    const [result, unseenCount] = await Promise.all([
      this.notificationRepository.paginate({
        filter: { recipientId: user._id },
        options: {
          sort: { createdAt: -1 },
          populate: [{ path: "senderId", select: "firstName lastName image" }],
        },
        limit,
        page,
      }),
      this.notificationRepository.countDocuments({ filter: { recipientId: user._id, isSeen: false } }),
    ]);
    return { count: result.count, unseenCount, limit, page, notifications: result.docs };
  }

  async markAsSeen(user: HydratedUser, notificationId: string) {
    const result = await this.notificationRepository.updateOne({
      filter: { _id: toObjectId(notificationId), recipientId: user._id },
      update: { isSeen: true },
    });
    if (result.matchedCount == 0) throw new NotFoundException("Notification not found");
  }

  async markAllSeen(user: HydratedUser) {
    await this.notificationRepository.updateMany({
      filter: { recipientId: user._id, isSeen: false },
      update: { isSeen: true },
    });
  }

  async deleteFriendRequestNotification({ senderId, recipientId }: { senderId: mongoose.Types.ObjectId; recipientId: mongoose.Types.ObjectId }) {
    await this.notificationRepository.deleteMany({
      filter: { senderId, recipientId, type: NotificationTypeEnum.FRIEND_REQUEST },
    });
  }

  async deleteNotification(user: HydratedUser, notificationId: string) {
    const result = await this.notificationRepository.softDeleteOne({
      filter: { _id: toObjectId(notificationId), recipientId: user._id },
    });
    if (result.matchedCount == 0) throw new NotFoundException("Notification not found");
  }

  async deleteByCommentsNotification(commentIds: mongoose.Types.ObjectId[]) {
    if (!commentIds.length) return;
    await this.notificationRepository.softDeleteMany({
      filter: { commentId: { $in: commentIds } },
    });
  }

  async deleteByPostNotification(postId: mongoose.Types.ObjectId) {
    await this.notificationRepository.softDeleteMany({
      filter: { postId },
    });
  }
}

export const userNotificationService = new UserNotificationService();
