import mongoose from "mongoose";
import { IUser } from "./user.interface";
import { ChatTypeEnum } from "../enum";
import { IReaction } from "./post.interface";

export interface IChat {
  participants: mongoose.Types.ObjectId[] | IUser[];
  createdBy: mongoose.Types.ObjectId | IUser;

  //type:
  type: ChatTypeEnum;

  //group
  groupName?: string;
  groupImage?: string;

  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
}

export interface IChatMessage {
  createdBy: mongoose.Types.ObjectId | IUser;
  content: string;
  attachments: string[];

  chatId: mongoose.Types.ObjectId | IChat;
  messageId?: mongoose.Types.ObjectId | IChatMessage;
  mentions: mongoose.Types.ObjectId[] | IUser[];
  reaction: IReaction[];
  seenBy?: { at: Date; by: mongoose.Types.ObjectId | IUser }[];

  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
}
