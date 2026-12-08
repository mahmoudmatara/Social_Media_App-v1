import { postGQLTypes, reactionGQLTypes } from "./post.types.gql";
import { postGQLArgs, reactGQLArgs } from "./post.args.gql";
import { postGQLResolver } from "./post.resolver";

export class PostGQLSchema {
  constructor() {}

  registerQuery() {
    return {
      getPost: {
        type: postGQLTypes,
        args: postGQLArgs,
        resolve: postGQLResolver.getPost,
      },
    };
  }
  registerMutation() {
    return {
      react: {
        type: postGQLTypes,
        args: reactGQLArgs,
        resolve: postGQLResolver.react,
      },
    };
  }
}

export const postGQLSchema = new PostGQLSchema();
