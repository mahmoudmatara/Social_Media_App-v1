import mongoose, { HydratedDocument } from "mongoose";
import { NotificationTypeEnum } from "../common/enum";
import { INotification } from "../common/interface";
import { softDeletePlugin } from "./softDelete";

const notificationSchema = new mongoose.Schema<INotification>(
  {
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: NotificationTypeEnum,
      required: true,
    },
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
      required: function (this): boolean {
        return this.type === NotificationTypeEnum.COMMENT || this.type === NotificationTypeEnum.REPLY || this.type === NotificationTypeEnum.MENTION;
      },
    },

    commentId: {
      type: mongoose.Schema.Types.ObjectId,
      required: function (this): boolean {
        return this.type === NotificationTypeEnum.COMMENT || this.type === NotificationTypeEnum.REPLY;
      },
    },

    isSeen: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

notificationSchema.plugin(softDeletePlugin);
notificationSchema.index({ recipientId: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, isSeen: 1 });
notificationSchema.index({ commentId: 1 });

export const NotificationModel = mongoose.model<INotification>("Notification", notificationSchema);

export type HydratedNotification = HydratedDocument<INotification>;
