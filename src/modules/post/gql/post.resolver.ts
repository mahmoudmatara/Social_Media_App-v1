import { ReactionEnum, RoleEnum } from "../../../common/enum";
import { GqlAuthentication } from "../../../common/utils";
import { GqlAuthorization, GQLValidationMiddleware } from "../../../middleware";
import { postService, PostService } from "../post.service";
import * as validators from "../post.validation";

export class PostGQLResolver {
  private postService: PostService;

  constructor() {
    this.postService = postService;
  }

  getPost = async (parent: unknown, args: { postId: string }, ctx: any) => {
    //validation
    const validationResult = await GQLValidationMiddleware<{ postId: string }>(validators.GqlListAllPostsValidation, args, ctx);

    //authentication
    const { payload, user } = await GqlAuthentication(ctx);

    //authorization
    await GqlAuthorization(RoleEnum.USER, user);

    //postService
    return this.postService.getPost(validationResult.postId, user);
  };

  react = async (parent: unknown, { postId, emoji }: { postId: string; emoji: ReactionEnum }, ctx: any) => {
    //validation
    const validationResult = await GQLValidationMiddleware<{ postId: string; emoji: ReactionEnum }>(validators.reactGQLValidation, { postId, emoji }, ctx);

    //authentication
    const { payload, user } = await GqlAuthentication(ctx);

    //authorization
    await GqlAuthorization(RoleEnum.USER, user);

    //postService
    return this.postService.reactPost(user, { postId: validationResult.postId }, { emoji: validationResult.emoji });
  };
}

export const postGQLResolver = new PostGQLResolver();
