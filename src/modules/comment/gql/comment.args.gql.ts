import { GraphQLID, GraphQLNonNull } from "graphql";

export const commentArgs = {
  postId: { type: new GraphQLNonNull(GraphQLID) },
};
