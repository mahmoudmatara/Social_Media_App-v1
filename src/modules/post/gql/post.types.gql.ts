import { GraphQLBoolean, GraphQLEnumType, GraphQLID, GraphQLInt, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql";
import { GQLUserTypes } from "../../user";
import { PrivacyPostEnum, ReactionEnum } from "../../../common/enum";
import { commentGQLResolver } from "../../comment/gql/comment.resolver.gql";
import { CommentGQLTypes } from "../../comment/gql/comment.types.gql";

export const PrivacyPostGQLEnum = new GraphQLEnumType({
  name: "PrivacyPostEnum",
  values: {
    FRIENDS: { value: PrivacyPostEnum.FRIENDS },
    ONLY_ME: { value: PrivacyPostEnum.ONLY_ME },
    PUBLIC: { value: PrivacyPostEnum.PUBLIC },
  },
});
export const EmojiGQLEnum = new GraphQLEnumType({
  name: "EmojiGQLEnum",
  values: {
    LIKE: { value: ReactionEnum.LIKE },
    HAPPY: { value: ReactionEnum.HAPPY },
    LOVE: { value: ReactionEnum.LOVE },
    SAD: { value: ReactionEnum.SAD },
  },
});

export const reactionGQLTypes = new GraphQLObjectType({
  name: "oneReactionResponse",
  description: "test one reaction api graphGQL",
  fields: {
    _id: { type: new GraphQLNonNull(GraphQLID) },
    createdBy: { type: new GraphQLNonNull(GQLUserTypes) },
    emoji: { type: new GraphQLNonNull(EmojiGQLEnum) },
    createdAt: { type: GraphQLString },
    updatedAt: { type: GraphQLString },
  },
});

export const postGQLTypes = new GraphQLObjectType({
  name: "onePostResponse",
  description: "test one post api graphGQL",
  fields: () => ({
    _id: { type: new GraphQLNonNull(GraphQLID) },
    folderId: { type: new GraphQLNonNull(GraphQLString) },
    createdBy: { type: new GraphQLNonNull(GQLUserTypes) },
    content: { type: GraphQLString },
    attachments: { type: new GraphQLList(GraphQLString) },
    mentions: { type: new GraphQLList(GQLUserTypes) },
    sharedBy: { type: new GraphQLList(GQLUserTypes) },
    createdAt: { type: GraphQLString },
    updatedAt: { type: GraphQLString },
    allowShare: { type: new GraphQLNonNull(GraphQLBoolean) },
    privacy: { type: new GraphQLNonNull(PrivacyPostGQLEnum) },
    reactions: { type: new GraphQLList(reactionGQLTypes) },
    comments: {
      type: new GraphQLList(CommentGQLTypes),
      args: {
        page: { type: GraphQLInt },
        limit: { type: GraphQLInt },
      },
      resolve: (post: { _id: unknown }, args: { page?: number; limit?: number }, ctx: any) =>
        commentGQLResolver.getComment(post, { postId: String(post._id), page: args.page ?? 1, limit: args.limit ?? 10 }, ctx),
    },
  }),
});
