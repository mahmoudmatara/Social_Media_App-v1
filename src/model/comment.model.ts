import mongoose, { HydratedDocument } from "mongoose";
import { reactionSchema } from "./post.model";
import { IComment } from "../common/interface";
import { softDeletePlugin } from "./softDelete";

const commentSchema = new mongoose.Schema<IComment>(
  {
    createdBy: {
      type: mongoose.Types.ObjectId,
      ref: "User",
      required: true,
    },
    postId: {
      type: mongoose.Types.ObjectId,
      ref: "Post",
      required: true,
    },
    commentId: {
      type: mongoose.Types.ObjectId,
      ref: "Comment",
    },
    content: {
      type: String,
      minlength: 5,
      maxlength: 5000,
      required: function (this) {
        return !this.attachments?.length;
      },
    },
    folderId: { type: Number, required: true },
    attachments: { type: [String], default: undefined },
    mentions: [{ type: mongoose.Types.ObjectId, ref: "User" }],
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

commentSchema.virtual("replies", {
  localField: "_id",
  foreignField: "commentId",
  ref: "Comment",
  justOne: false,
});

commentSchema.plugin(softDeletePlugin);
commentSchema.index({ createdBy: 1, createdAt: -1 });

commentSchema.pre("validate", function () {
  const hasContent = Boolean(this.content?.trim());
  const hasAttachments = Boolean(this.attachments && this.attachments.length > 0);

  if (!hasContent && !hasAttachments) {
    this.invalidate("content", "Comment must contain text or attachments");
  }
});

export const CommentModel = mongoose.model<IComment>("Comment", commentSchema);

export type HydratedComment = HydratedDocument<IComment>;
