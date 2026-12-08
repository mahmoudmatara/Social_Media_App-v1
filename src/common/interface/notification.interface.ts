import mongoose from "mongoose";
import { NotificationTypeEnum } from "../enum";

export interface INotification {
  recipientId: mongoose.Types.ObjectId;
  senderId: mongoose.Types.ObjectId;
  type: NotificationTypeEnum;
  postId?: mongoose.Types.ObjectId;
  commentId?: mongoose.Types.ObjectId;
  isSeen: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: Date;
}
