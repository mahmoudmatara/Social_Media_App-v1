import { GraphQLID, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql";
import { GQLUserTypes } from "../../user";
import { reactionGQLTypes } from "../../post/gql/post.types.gql";

export const CommentGQLTypes = new GraphQLObjectType({
  name: "oneCommentTypes",
  description: "oneCommentTypes",
  fields: () => ({
    _id: { type: new GraphQLNonNull(GraphQLID) },
    folderId: { type:  GraphQLString },
    createdBy: { type: new GraphQLNonNull(GQLUserTypes) },
    postId: { type: new GraphQLNonNull(GraphQLID) },
    content: { type: GraphQLString },
    attachments: { type: new GraphQLList(GraphQLString) },
    mentions: { type: new GraphQLList(GQLUserTypes) },
    reactions: { type: new GraphQLList(reactionGQLTypes) },
    createdAt: { type: GraphQLString },
    updatedAt: { type: GraphQLString },
  }),
});
