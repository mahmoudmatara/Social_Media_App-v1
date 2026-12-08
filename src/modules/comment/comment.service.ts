import { BadRequestException, NotFoundException } from "../../common/exception";
import { UserRepository } from "../../common/repository";
import { HydratedUser } from "../../model";
import { IFile } from "../../common/types/express.types";
import { cloudService, CloudService } from "../../common/service/cloud.service";
import { createOtp, toObjectId } from "../../common/utils";
import { userNotificationService, UserNotificationService } from "../notification/notification.service";
import { NotificationTypeEnum, PrivacyPostEnum } from "../../common/enum";
import { IPaginate, IComment } from "../../common/interface";
import mongoose, { HydratedDocument, UpdateQuery } from "mongoose";
import {
  CreateCommentDto,
  CreateReplyCommentDto,
  DeleteCommentDto,
  GetAllCommentsDto,
  GetMyCommentsDto,
  GetRepliesDto,
  ReactDto,
  UpdateCommentDto,
} from "./dto/comment.dto";
import { commentRepository, CommentRepository } from "./../../common/repository/comment.repository";
import { postService, PostService } from "../post";
import { Params } from "zod/v4/core";

// const deleteImage = async (path: string) => {
//   await unlink(resolve(`./${path}`)).catch(() => {});
// };

export class CommentService {
  private readonly userRepository: UserRepository;
  private readonly commentRepository: CommentRepository;
  private readonly postService: PostService;
  private readonly userNotificationService: UserNotificationService;
  private readonly cloudService: CloudService;

  constructor() {
    this.userRepository = new UserRepository();
    this.postService = postService;
    this.commentRepository = commentRepository;
    this.cloudService = cloudService;
    this.userNotificationService = userNotificationService;
  }

  async createComment({ content, mentions, postId }: CreateCommentDto, user: HydratedUser, files?: IFile[]): Promise<IComment> {
    const post = await this.postService.getPost(postId, user);
    if (mentions?.includes(user._id.toString())) {
      throw new BadRequestException("You cannot mention yourself");
    }

    if (mentions?.length && (await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions.length) {
      throw new NotFoundException("Some of mentions account not exist ");
    }
    const folderId = createOtp();

    let attachments: string[] = [];
    if (files?.length) {
      attachments = await this.cloudService.uploadAssets({ files, path: `Post/${post.folderId}/Comments/${folderId}` });
    }

    let comment: HydratedDocument<IComment>;
    try {
      comment = await this.commentRepository.createOne({
        data: {
          postId,
          folderId,
          createdBy: user._id,
          content: content || undefined,
          attachments: attachments.length ? attachments : undefined,
          mentions,
        },
      });
    } catch (error) {
      if (attachments.length) {
        await this.cloudService.deleteAssets({ Keys: attachments });
      }
      throw error;
    }

    await this.userNotificationService
      .createNotification({
        senderId: user._id,
        recipientId: toObjectId(String(post.createdBy)),
        type: NotificationTypeEnum.COMMENT,
        postId: toObjectId(postId),
        commentId: comment._id,
        push: { title: "New comment", body: `${user.username} commented on your post` },
      })
      .catch((error) => console.log("Comment notification failed", error));

    if (mentions?.length && post.privacy !== PrivacyPostEnum.ONLY_ME) {
      await Promise.allSettled(
        mentions
          .filter((id) => id !== String(post.createdBy))
          .map((mentionedId) =>
            this.userNotificationService.createNotification({
              senderId: user._id,
              recipientId: toObjectId(mentionedId),
              type: NotificationTypeEnum.MENTION,
              postId: toObjectId(postId),
              commentId: comment._id,
              push: { title: "You were mentioned", body: `${user.username} mentioned you in a comment` },
            }),
          ),
      );
    }

    return comment;
  }

  async updateComment(
    { commentId }: UpdateCommentDto["params"],
    { content, mentions = [], removeMentions = [], removeAttachments = [] }: UpdateCommentDto["body"],
    user: HydratedUser,
    files?: IFile[],
  ) {
    // Only the comment owner can edit it
    const comment = await this.commentRepository.findOne({
      filter: { _id: commentId, createdBy: user._id },
    });
    if (!comment) throw new NotFoundException("Comment not found");

    // The post must still be visible to the user
    const post = await this.postService.getPost(comment.postId.toString(), user);

    // Mentions: no self-mention, only new ones are checked, max 5
    if (mentions.includes(user._id.toString())) throw new BadRequestException("You cannot mention yourself");
    const currentMentions = (comment.mentions ?? []).map((id) => id.toString());
    const newMentions = mentions.filter((id) => !currentMentions.includes(id));

    if (newMentions.length && (await this.userRepository.find({ filter: { _id: { $in: newMentions } } })).length != newMentions.length) {
      throw new NotFoundException("Some of mentions account not exist");
    }
    const finalMentions = [...currentMentions, ...newMentions].filter((id) => !removeMentions.includes(id));
    if (finalMentions.length > 5) throw new BadRequestException("Maximum 5 mentions per comment");

    // Attachments: removed keys must belong to this comment, max 5 in total
    const currentAttachments = comment.attachments ?? [];
    if (removeAttachments.some((key) => !currentAttachments.includes(key))) {
      throw new BadRequestException("Some attachments do not belong to this comment");
    }
    const remainingAttachments = currentAttachments.filter((key) => !removeAttachments.includes(key));
    if (remainingAttachments.length + (files?.length ?? 0) > 5) {
      throw new BadRequestException("Maximum 5 attachments per comment");
    }

    // The comment must keep content or attachments
    const finalContent = content === undefined ? comment.content : content || undefined;
    if (!finalContent && !remainingAttachments.length && !files?.length) {
      throw new BadRequestException("Comment must contain content or attachments");
    }

    // Upload new files (same path as on create; replies live under their parent)
    let newKeys: string[] = [];
    if (files?.length) {
      let path = `Post/${post.folderId}/Comments/${comment.folderId}`;
      if (comment.commentId) {
        const parent = await this.commentRepository.findOne({ filter: { _id: comment.commentId } });
        if (parent) path = `Post/${post.folderId}/Comments/${parent.folderId}/Replies/${comment.folderId}`;
      }
      newKeys = await this.cloudService.uploadAssets({ files, path });
    }

    // Build the update: $set for values, $unset for emptied fields
    const set: Record<string, unknown> = {};
    const unset: Record<string, ""> = {};

    if (content !== undefined) {
      if (content) set.content = content;
      else unset.content = "";
    }
    if (removeAttachments.length || newKeys.length) {
      const finalAttachments = [...remainingAttachments, ...newKeys];
      if (finalAttachments.length) set.attachments = finalAttachments;
      else unset.attachments = "";
    }
    if (mentions.length || removeMentions.length) {
      if (finalMentions.length) set.mentions = finalMentions;
      else unset.mentions = "";
    }

    const update: UpdateQuery<IComment> = {};
    if (Object.keys(set).length) update.$set = set;
    if (Object.keys(unset).length) update.$unset = unset;
    if (!Object.keys(update).length) return comment; // nothing to change

    // Save; if it fails, delete the files we just uploaded
    let updated;
    try {
      updated = await this.commentRepository.findOneAndUpdate({
        filter: { _id: comment._id, createdBy: user._id },
        update,
      });
    } catch (error) {
      if (newKeys.length) await this.cloudService.deleteAssets({ Keys: newKeys });
      throw error;
    }
    if (!updated) {
      if (newKeys.length) await this.cloudService.deleteAssets({ Keys: newKeys });
      throw new NotFoundException("Comment not found");
    }

    // Delete old files only after a successful save
    if (removeAttachments.length) {
      await this.cloudService.deleteAssets({ Keys: removeAttachments }).catch((error) => console.log("Delete assets failed", error));
    }

    // Notify newly mentioned users only (skip private posts)
    const toNotify = newMentions.filter((id) => finalMentions.includes(id));
    if (toNotify.length && post.privacy !== PrivacyPostEnum.ONLY_ME) {
      await Promise.allSettled(
        toNotify.map((mentionedId) =>
          this.userNotificationService.createNotification({
            senderId: user._id,
            recipientId: toObjectId(mentionedId),
            type: NotificationTypeEnum.MENTION,
            postId: comment.postId as mongoose.Types.ObjectId,
            commentId: comment._id,
            push: { title: "You were mentioned", body: `${user.username} mentioned you in a comment` },
          }),
        ),
      );
    }

    return updated;
  }

  async getAllComments(user: HydratedUser, { page, limit, postId }: GetAllCommentsDto): Promise<IPaginate<IComment>> {
    await this.postService.getPost(postId, user);
    return await this.commentRepository.paginate({
      filter: {
        postId,
        commentId: { $exists: false },
      },
      options: {
        sort: { createdAt: -1 },
        populate: [{ path: "createdBy", select: "username firstName lastName image" }],
      },
      page,
      limit,
    });
  }

  async getMyComments(user: HydratedUser, { page, limit }: GetMyCommentsDto): Promise<IPaginate<IComment>> {
    return await this.commentRepository.paginate({
      filter: {
        createdBy: user._id,
      },
      options: { sort: { createdAt: -1 } },
      page,
      limit,
    });
  }

  //SERVICE REACT WITH (UPDATE AGGREGATION PIPELINE)
  async reactComment(user: HydratedUser, { commentId }: ReactDto["params"], { emoji }: ReactDto["body"]): Promise<IComment> {
    const target = await this.commentRepository.findOne({
      filter: {
        _id: commentId,
      },
    });
    if (!target) throw new NotFoundException("Comment not found");

    await this.postService.getPost(target.postId.toString(), user);

    const comment = await this.commentRepository.findOneAndUpdate({
      filter: { _id: target._id },
      update: [
        {
          $set: {
            reactions: {
              $let: {
                vars: {
                  userReactions: {
                    $filter: {
                      input: { $ifNull: ["$reactions", []] },
                      as: "item",
                      cond: { $eq: ["$$item.createdBy", user._id] },
                    },
                  }, // [] or [{}]
                },
                in: {
                  $cond: [
                    { $gt: [{ $size: "$$userReactions" }, 0] },
                    //if true then check
                    {
                      $cond: [
                        {
                          $eq: [{ $first: "$$userReactions.emoji" }, emoji],
                        },
                        //if same reaction then delete
                        {
                          $filter: {
                            input: { $ifNull: ["$reactions", []] },
                            as: "item",
                            cond: { $ne: ["$$item.createdBy", user._id] },
                          },
                        },
                        //else change
                        {
                          $map: {
                            input: { $ifNull: ["$reactions", []] },
                            as: "item",
                            in: {
                              $cond: [
                                { $eq: ["$$item.createdBy", user._id] },
                                {
                                  $mergeObjects: [
                                    "$$item",
                                    {
                                      emoji,
                                      updatedAt: "$$NOW",
                                    },
                                  ],
                                },
                                "$$item",
                              ],
                            },
                          },
                        },
                      ],
                    },
                    //if not then add reactions
                    {
                      $concatArrays: [
                        { $ifNull: ["$reactions", []] },
                        [
                          {
                            createdBy: user._id,
                            emoji,
                            updatedAt: "$$NOW",
                            createdAt: "$$NOW",
                          },
                        ],
                      ],
                    },
                  ],
                },
              },
            },
          },
        },
      ],
      options: { updatePipeline: true, timestamps: false },
    });
    if (!comment) throw new NotFoundException("Comment not found");

    return comment.toJSON();
  }

  async createReplyComment({ content, mentions, postId, commentId }: CreateReplyCommentDto, user: HydratedUser, files?: IFile[]): Promise<IComment> {
    const parentComment = await this.commentRepository.findOne({
      filter: { _id: commentId },
    });

    if (!parentComment?.postId) throw new NotFoundException("Fail to find matching comment");
    if (parentComment.postId.toString() !== postId.toString()) throw new BadRequestException("Comment does not belong to this post");

    await this.postService.getPost(postId, user);

    if (mentions?.includes(user._id.toString())) {
      throw new BadRequestException("You cannot mention yourself");
    }

    if (mentions?.length && (await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions.length) {
      throw new NotFoundException("Some of mentions account not exist ");
    }
    const folderId = createOtp();

    let attachments: string[] = [];
    if (files?.length) {
      attachments = await this.cloudService.uploadAssets({ files, path: `Post/${postId.toString()}/Comments/${parentComment.folderId}` });
    }

    let comment: HydratedDocument<IComment>;
    try {
      comment = await this.commentRepository.createOne({
        data: {
          commentId,
          postId,
          folderId,
          createdBy: user._id,
          content: content || undefined,
          attachments: attachments.length ? attachments : undefined,
          mentions,
        },
      });
    } catch (error) {
      if (attachments.length) {
        await this.cloudService.deleteAssets({ Keys: attachments });
      }
      throw error;
    }

    await this.userNotificationService
      .createNotification({
        senderId: user._id,
        recipientId: parentComment.createdBy as mongoose.Types.ObjectId,
        type: NotificationTypeEnum.REPLY,
        postId: toObjectId(postId),
        commentId: comment._id,
        push: { title: "New reply", body: `${user.username} replied to your comment` },
      })
      .catch((error) => console.log("Reply notification failed", error));

    if (mentions?.length) {
      await Promise.allSettled(
        mentions
          .filter((id) => id !== String(parentComment.createdBy))
          .map((mentionedId) =>
            this.userNotificationService.createNotification({
              senderId: user._id,
              recipientId: toObjectId(mentionedId),
              type: NotificationTypeEnum.MENTION,
              postId: toObjectId(postId),
              commentId: comment._id,
              push: { title: "You were mentioned", body: `${user.username} mentioned you in a reply` },
            }),
          ),
      );
    }

    return comment;
  }

  async deleteComment(user: HydratedUser, { commentId }: DeleteCommentDto) {
    const comment = await this.commentRepository.findOne({
      filter: { _id: commentId },
    });
    if (!comment) throw new NotFoundException("Comment not found");
    const post = await this.postService.getPost(comment.postId.toString(), user);

    const isCommentOwner = comment.createdBy.toString() === user._id.toString();
    const isPostOwner = post.createdBy.toString() === user._id.toString();
    if (!isCommentOwner && !isPostOwner) throw new NotFoundException("Comment not found");

    // كل الـ replies (على أي عمق) تحت الكومنت ده
    const ids: mongoose.Types.ObjectId[] = [comment._id];
    let level = [comment._id];
    while (level.length) {
      const children = await this.commentRepository.find({ filter: { commentId: { $in: level } }, options: { select: "_id" } });
      level = children.map((item) => item._id);
      ids.push(...level);
    }

    // Soft delete للكومنت + الـ replies + النوتيفيكاشن (الصور بتفضل على S3)
    await this.commentRepository.softDeleteMany({ filter: { _id: { $in: ids } } });
    await this.userNotificationService.deleteByCommentsNotification(ids);
  }

  async getReplies(user: HydratedUser, { commentId, page, limit }: GetRepliesDto): Promise<IPaginate<IComment>> {
    const parent = await this.commentRepository.findOne({ filter: { _id: commentId } });
    if (!parent) throw new NotFoundException("Comment not found");
    await this.postService.getPost(parent.postId.toString(), user);

    return await this.commentRepository.paginate({
      filter: { commentId: parent._id },
      options: {
        sort: { createdAt: 1 },
        populate: [{ path: "createdBy", select: "username firstName lastName image" }],
      },
      page,
      limit,
    });
  }
}

export const commentService = new CommentService();
