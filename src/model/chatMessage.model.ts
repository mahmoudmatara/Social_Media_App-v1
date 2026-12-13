import mongoose, { HydratedDocument } from "mongoose";
import { softDeletePlugin } from "./softDelete";
import { IChat, IChatMessage } from "../common/interface";
import { reactionSchema } from "./post.model";

const chatMessageSchema = new mongoose.Schema<IChatMessage>(
  {
    createdBy: {
      type: mongoose.Types.ObjectId,
      ref: "User",
      required: true,
    },
    chatId: { type: mongoose.Types.ObjectId, ref: "Chat", required: true },
    messageId: { type: mongoose.Types.ObjectId, ref: "ChatMessage" },
    attachments: [String],
    content: {
      type: String,
      minlength: 5,
      maxlength: 5000,
      required: function (this) {
        return !this.attachments?.length;
      },
    },
    mentions: [{ type: mongoose.Types.ObjectId, ref: "User" }],
    reaction: [reactionSchema],
    seenBy: [
      {
        at: { type: Date, required: true },
        by: { type: mongoose.Types.ObjectId, ref: "User", required: true },
      },
    ],
  },

  {
    timestamps: true,
    strictQuery: true,
    autoIndex: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

chatMessageSchema.virtual("replies", {
  localField: "_id",
  foreignField: "messageId",
  ref: "ChatMessage",
});

chatMessageSchema.plugin(softDeletePlugin);
chatMessageSchema.index({ createdBy: 1, createdAt: -1 });

export const ChatMessageModel = mongoose.model<IChatMessage>("ChatMessage", chatMessageSchema);

export type HydratedChatMessage = HydratedDocument<IChatMessage>;
