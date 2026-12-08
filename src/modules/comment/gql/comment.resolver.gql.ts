import { RoleEnum } from "../../../common/enum";
import { GqlAuthentication } from "../../../common/utils";
import { GqlAuthorization, GQLValidationMiddleware } from "../../../middleware";
import { commentService } from "../comment.service";
import * as validators from "../comment.validation";

export class CommentGQLResolver {
  constructor() {}

  getComment = async (parent: unknown, args: { postId: string; page: number; limit: number }, ctx: any) => {
    //authentication
    const { payload, user } = await GqlAuthentication(ctx);

    //authorization
    await GqlAuthorization(RoleEnum.USER, user);

    //validation
    const { postId, limit, page } = await GQLValidationMiddleware<{ postId: string; page: number; limit: number }>(
      validators.listAllCommentGQLValidation,
      args,
      ctx,
    );

    return (await commentService.getAllComments(user, { page, limit, postId })).docs;
  };
}

export const commentGQLResolver = new CommentGQLResolver();
