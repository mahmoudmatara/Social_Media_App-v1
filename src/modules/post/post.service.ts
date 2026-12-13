import { BadRequestException, NotFoundException } from "../../common/exception";
import { commentRepository, CommentRepository, postRepository, PostRepository, UserRepository } from "../../common/repository";
import { tokenService, TokenService } from "../../common/service";
import { cacheService, CacheService } from "../../common/service/cache.service";
import { HydratedUser } from "../../model";
import { CreatePostDto, DeletePostDto, GetAllPostsDto, ReactDto, UpdatePostDto } from "./dto/post.dto";
import { IFile } from "../../common/types/express.types";
import { cloudService, CloudService } from "./../../common/service/cloud.service";
import { createOtp, toObjectId } from "../../common/utils";
import { userNotificationService, UserNotificationService } from "../notification/notification.service";
import { NotificationTypeEnum, PrivacyPostEnum } from "../../common/enum";
import { IPaginate, IPost, IUser } from "../../common/interface";
import { DefaultSchemaOptions, Document, HydratedDocument, Types, UpdateQuery } from "mongoose";
import { realtimeGetWay, RealtimeGetWay } from "./../realtime/realtime.gateway";

// const deleteImage = async (path: string) => {
//   await unlink(resolve(`./${path}`)).catch(() => {});
// };

const populate = [
  {
    path: "createdBy",
    populate: [{ path: "friends" }],
  },
  {
    path: "mentions",
  },
  {
    path: "sharedBy",
  },
  {
    path: "reactions.createdBy",
  },
];

export class PostService {
  private readonly userRepository: UserRepository;
  private readonly postRepository: PostRepository;
  private readonly userNotificationService: UserNotificationService;
  private readonly cloudService: CloudService;
  private readonly commentRepository: CommentRepository;
  private readonly realtimeGetWay: RealtimeGetWay;

  constructor() {
    this.userRepository = new UserRepository();
    this.postRepository = postRepository;
    this.cloudService = cloudService;
    this.userNotificationService = userNotificationService;
    this.commentRepository = commentRepository;
    this.realtimeGetWay = realtimeGetWay;
  }

  getPrivacy(user: HydratedUser) {
    return {
      $or: [
        { privacy: PrivacyPostEnum.PUBLIC },
        { privacy: PrivacyPostEnum.ONLY_ME, createdBy: user._id },
        { privacy: PrivacyPostEnum.FRIENDS, createdBy: { $in: [user._id, ...(user.friends ?? [])] } },
      ],
    };
  }

  async getPost(postId: string, user: HydratedUser): Promise<IPost> {
    const post = await this.postRepository.findOne({
      filter: { _id: postId, ...this.getPrivacy(user) },
      options: {
        populate: [
          { path: "createdBy", select: "firstName lastName image" },
          { path: "reactions.createdBy", select: "firstName lastName image" },
        ],
      },
    });
    if (!post) throw new NotFoundException("Invalid post");
    return post;
  }

  async createPost({ content, allowShare, privacy, mentions }: CreatePostDto, user: HydratedUser, files?: IFile[]): Promise<IPost> {
    const folderId = createOtp();

    if (mentions?.includes(user._id.toString())) {
      throw new BadRequestException("You cannot mention yourself");
    }

    if (mentions?.length && (await this.userRepository.find({ filter: { _id: { $in: mentions } } })).length != mentions.length) {
      throw new NotFoundException("Some of mentions account not exist ");
    }

    let attachments: string[] = [];
    if (files?.length) {
      attachments = await this.cloudService.uploadAssets({ files, path: `Post/${folderId}` });
    }

    let post: HydratedDocument<IPost>;
    try {
      post = await this.postRepository.createOne({
        data: {
          folderId,
          createdBy: user._id,
          content: content || undefined,
          attachments: attachments.length ? attachments : undefined,
          allowShare,
          privacy,
          mentions,
        },
      });
    } catch (error) {
      if (attachments.length) {
        await this.cloudService.deleteAssets({ Keys: attachments });
      }
      throw error;
    }

    if (mentions?.length && privacy !== PrivacyPostEnum.ONLY_ME) {
      await Promise.allSettled(
        mentions.map((mentionedId) =>
          this.userNotificationService.createNotification({
            senderId: user._id,
            recipientId: toObjectId(mentionedId),
            type: NotificationTypeEnum.MENTION,
            postId: post._id,
            push: { title: "You were mentioned", body: `${user.username} mentioned you in a post` },
          }),
        ),
      );
    }

    return post;
  }

  async updatePost(
    { postId }: UpdatePostDto["params"],
    { content, allowShare, privacy, mentions = [], removeAttachments = [], removeMentions = [] }: UpdatePostDto["body"],
    user: HydratedUser,
    files?: IFile[],
  ) {
    // 1 - Check if the post belongs to the current user
    const post = await this.postRepository.findOne({
      filter: { _id: toObjectId(postId), createdBy: user._id },
    });
    if (!post) throw new NotFoundException("Post not found");

    // 2 - Validate mentions
    if (mentions.includes(user._id.toString())) throw new BadRequestException("You cannot mention yourself");
    const currentMentions = (post.mentions ?? [])?.map((id) => id.toString());
    const newMentions = mentions.filter((id) => !currentMentions.includes(id));

    if (
      newMentions.length &&
      (
        await this.userRepository.find({
          filter: { _id: { $in: newMentions } },
        })
      ).length != newMentions.length
    ) {
      throw new NotFoundException("Some of mentions account not exist");
    }
    const finalMentions = [...currentMentions, ...newMentions].filter((id) => !removeMentions.includes(id));
    if (finalMentions.length > 5) throw new BadRequestException("Maximum 5 mentions per post");

    // 3 - Validate attachments
    const currentAttachments = post.attachments ?? [];
    if (removeAttachments.some((key) => !currentAttachments.includes(key))) {
      throw new BadRequestException("Some attachments do not belong to this post");
    }

    const remainingAttachments = currentAttachments.filter((key) => !removeAttachments.includes(key));
    if (remainingAttachments.length + (files?.length ?? 0) > 5) {
      throw new BadRequestException("Maximum 5 attachments per post");
    }

    // 4 - Ensure the post has content or attachments
    const finalContent = content === undefined ? post.content : content || undefined;
    if (!finalContent && !remainingAttachments.length && !files?.length) {
      throw new BadRequestException("Post must contain content or attachments");
    }

    // 5 - Upload new images
    const newKeys = files?.length
      ? await this.cloudService.uploadAssets({
          files,
          path: `Post/${post.folderId}`,
        })
      : [];

    // 6 - Prepare the update query
    const set: Record<string, unknown> = {};
    const unset: Record<string, ""> = {};

    if (content !== undefined) {
      if (content) set.content = content;
      else unset.content = "";
    }
    if (allowShare !== undefined) set.allowShare = allowShare;
    if (privacy !== undefined) set.privacy = privacy;

    if (removeAttachments.length || newKeys.length) {
      const finalAttachments = [...remainingAttachments, ...newKeys];
      if (finalAttachments.length) set.attachments = finalAttachments;
      else unset.attachments = "";
    }

    if (mentions.length || removeMentions.length) {
      if (finalMentions.length) set.mentions = finalMentions;
      else unset.mentions = "";
    }

    const update: UpdateQuery<IPost> = {};
    if (Object.keys(set).length) update.$set = set;
    if (Object.keys(unset).length) update.$unset = unset;
    if (!Object.keys(update).length) return post;

    // 7 - Save the update and delete newly uploaded images if it fails
    let updatedPost;
    try {
      updatedPost = await this.postRepository.findOneAndUpdate({
        filter: { _id: post._id, createdBy: user._id },
        update,
      });
    } catch (error) {
      if (newKeys.length) await this.cloudService.deleteAssets({ Keys: newKeys });
      throw error;
    }

    if (!updatedPost) {
      if (newKeys.length) await this.cloudService.deleteAssets({ Keys: newKeys });
      throw new NotFoundException("Post  not found");
    }

    // 8 - Delete old images after a successful update
    if (removeAttachments.length) {
      await this.cloudService.deleteAssets({ Keys: removeAttachments }).catch((error) => console.log("Delete assets failed", error));
    }

    // 9 - Send notifications to newly mentioned users only
    const finalPrivacy = privacy ?? post.privacy;
    const toNotifications = newMentions.filter((id) => finalMentions.includes(id));
    if (toNotifications.length && finalPrivacy !== PrivacyPostEnum.ONLY_ME) {
      await Promise.allSettled(
        toNotifications.map((mentionId) =>
          this.userNotificationService.createNotification({
            senderId: user._id,
            recipientId: toObjectId(mentionId),
            type: NotificationTypeEnum.MENTION,
            postId: post._id,
            push: { title: "You were mentioned", body: `${user.username} mentioned you in a post` },
          }),
        ),
      );
    }
    return updatedPost;
  }

  async getAllPosts(user: HydratedUser, { page, limit, search }: GetAllPostsDto): Promise<IPaginate<IPost>> {
    return await this.postRepository.paginate({
      filter: this.getPrivacy(user),
      options: { populate: [{ path: "comments", populate: [{ path: "replies", populate: [{ path: "replies" }] }] }] },
      page,
      limit,
    });
  }

  async getMyPosts(user: HydratedUser, { page, limit }: { page: number; limit: number }): Promise<IPaginate<IPost>> {
    return await this.postRepository.paginate({
      filter: {
        createdBy: user._id,
      },
      options: { sort: { createdAt: -1 } },
      page,
      limit,
    });

    // return { count: result.count, limit, page, docs: result.docs, currentPage: result.currentPage };
  }

  //SERVICE REACT WITH (UPDATE AGGREGATION PIPELINE)
  async reactPost(user: HydratedUser, { postId }: ReactDto["params"], { emoji }: ReactDto["body"]): Promise<IPost> {
    console.log({ emoji, postId });

    const post = await this.postRepository.findOneAndUpdate({
      filter: { _id: postId, ...this.getPrivacy(user) },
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
      options: { updatePipeline: true, populate: populate },
    });
    if (!post) throw new NotFoundException("Post not found");

    const receiversIds = await this.realtimeGetWay.realtimeService.getSockets({ userId: post.createdBy._id });
    if (receiversIds?.length) {
      this.realtimeGetWay.getIo().to(receiversIds).emit("reactPost", { postId, user: user._id, emoji });
    }

    return post.toJSON();
  }

  async deletePost(user: HydratedUser, { postId }: DeletePostDto): Promise<void> {
    // Only the post owner can delete it
    const post = await this.postRepository.findOne({
      filter: { _id: postId, createdBy: user._id },
    });
    if (!post) throw new NotFoundException("Post not found");

    // Collect every file: the post's and its comments'/replies'
    const comments = await this.commentRepository.find({ filter: { postId: post._id } });
    const keys = [...(post.attachments ?? []), ...comments.flatMap((item) => item.attachments ?? [])];

    // DB first, then notifications, then S3 (best effort)
    await this.commentRepository.softDeleteMany({ filter: { postId: post._id } });
    await this.postRepository.softDeleteOne({ filter: { _id: post._id } });
    await this.userNotificationService.deleteByPostNotification(post._id);
    if (keys.length) {
      await this.cloudService.deleteAssets({ Keys: keys }).catch((error) => console.log("Delete assets failed", error));
    }
  }
}

export const postService = new PostService();
