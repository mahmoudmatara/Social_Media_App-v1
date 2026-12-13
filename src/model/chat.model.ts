import mongoose, { HydratedDocument } from "mongoose";
import { softDeletePlugin } from "./softDelete";
import { IChat } from "../common/interface";
import { ChatTypeEnum } from "../common/enum";

const chatSchema = new mongoose.Schema<IChat>(
  {
    createdBy: {
      type: mongoose.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: { type: Number, enum: ChatTypeEnum, default: ChatTypeEnum.INDIVIDUAL },
    participants: [{ type: mongoose.Types.ObjectId, ref: "User", required: true }],
    groupImage: { type: String },
    groupName: {
      type: String,
      required: function (this: IChat) {
        return this.type === ChatTypeEnum.GROUP;
      },
    },
  },

  {
    timestamps: true,
    strictQuery: true,
    autoIndex: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

chatSchema.virtual("messages", {
  localField: "_id",
  foreignField: "chatId",
  ref: "ChatMessage",
});

chatSchema.plugin(softDeletePlugin);
chatSchema.index({ participants: 1, updatedAt: -1 });

export const ChatModel = mongoose.model<IChat>("Chat", chatSchema);

export type HydratedChat = HydratedDocument<IChat>;
