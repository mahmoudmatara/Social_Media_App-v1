import { GraphQLID, GraphQLNonNull } from "graphql";
import { EmojiGQLEnum } from "./post.types.gql";

export const postGQLArgs = {
  postId: { type: new GraphQLNonNull(GraphQLID) },
};

export const reactGQLArgs = {
  postId: { type: new GraphQLNonNull(GraphQLID) },
  emoji: { type: new GraphQLNonNull(EmojiGQLEnum) },
};
