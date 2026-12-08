import mongoose from "mongoose";
import { IUser } from "./user.interface";
import { PrivacyPostEnum, ReactionEnum } from "../enum";

export interface IReaction {
  createdBy: mongoose.Types.ObjectId | IUser;
  emoji: ReactionEnum;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IPost {
  folderId: number;
  createdBy: mongoose.Types.ObjectId;
  content: string;
  attachments?: string[];
  mentions?: mongoose.Types.ObjectId[] | IUser[];
  reactions?: IReaction[];
  privacy: PrivacyPostEnum;
  sharedBy: mongoose.Types.ObjectId[] | IUser[];
  allowShare: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
}
