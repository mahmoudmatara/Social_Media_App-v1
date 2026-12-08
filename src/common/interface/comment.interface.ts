import mongoose from "mongoose";
import { IUser } from "./user.interface";
import { IPost, IReaction } from "./post.interface";

export interface IComment {
  folderId: number;
  createdBy: mongoose.Types.ObjectId | IUser;
  postId: mongoose.Types.ObjectId | IPost;
  commentId: mongoose.Types.ObjectId | IComment;
  content: string;
  attachments?: string[];
  mentions?: mongoose.Types.ObjectId[] | IUser[];
  reactions?: IReaction[];
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
}
