import { GraphQLList } from "graphql";
import { commentArgs } from "./comment.args.gql";
import { commentGQLResolver } from "./comment.resolver.gql";
import { CommentGQLTypes } from "./comment.types.gql";

export class CommentGQLSchema {
  constructor() {}

  commentQuery() {
    return {
      getComment: {
        type: new GraphQLList(CommentGQLTypes),
        args: commentArgs,
        resolve: commentGQLResolver.getComment,
      },
    };
  }
  commentMutation() {
    return {};
  }
}

export const commentGQLSchema = new CommentGQLSchema();
