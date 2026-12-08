import mongoose, { HydratedDocument } from "mongoose";
import { IPost, IReaction } from "../common/interface/post.interface";
import { PrivacyPostEnum, ReactionEnum } from "../common/enum";
import { softDeletePlugin } from "./softDelete";

export const reactionSchema = new mongoose.Schema<IReaction>(
  {
    createdBy: {
      type: mongoose.Types.ObjectId,
      ref: "User",
      required: true,
    },
    emoji: { type: String, enum: ReactionEnum, default: ReactionEnum.LIKE },
  },
  {
    timestamps: true,
    strictQuery: true,
    autoIndex: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

const postSchema = new mongoose.Schema<IPost>(
  {
    createdBy: {
      type: mongoose.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      min: 5,
      max: 500000,
      required: function (this) {
        return !this.attachments?.length;
      },
    },
    folderId: { type: Number, required: true },
    attachments: { type: [String], default: undefined },
    sharedBy: [{ type: mongoose.Types.ObjectId, ref: "User" }],
    mentions: [{ type: mongoose.Types.ObjectId, ref: "User" }],
    allowShare: { type: Boolean, default: true },
    privacy: { type: String, enum: PrivacyPostEnum, default: PrivacyPostEnum.PUBLIC },
    reactions: [reactionSchema],
  },

  {
    timestamps: true,
    strictQuery: true,
    autoIndex: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

postSchema.virtual("comments", {
  localField: "_id",
  foreignField: "postId",
  ref: "Comment",
  justOne: false,
});

postSchema.plugin(softDeletePlugin);
postSchema.index({ createdBy: 1, createdAt: -1 });

postSchema.pre("validate", function () {
  const hasContent = Boolean(this.content?.trim());
  const hasAttachments = Boolean(this.attachments && this.attachments.length > 0);

  if (!hasContent && !hasAttachments) {
    this.invalidate("content", "Post must contain text or attachments");
  }
});

export const PostModel = mongoose.model<IPost>("Post", postSchema);

export type HydratedPost = HydratedDocument<IPost>;
