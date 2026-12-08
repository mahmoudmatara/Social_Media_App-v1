import { GraphQLObjectType, GraphQLSchema } from "graphql";
import { userGQLSchema } from "../user";
import { postGQLSchema } from "../post";
import { commentGQLSchema } from "../comment/gql/comment.schema.gql";

const query = new GraphQLObjectType({
  name: "Root_Schema_Query",
  description: "first api call to query",
  fields: {
    ...userGQLSchema.registerQuery(),
    ...postGQLSchema.registerQuery(),
    ...commentGQLSchema.commentQuery(),
  },
});

const mutation = new GraphQLObjectType({
  name: "Root_Schema_mutation",
  description: "first api call to mutation",
  fields: {
    ...userGQLSchema.registerMutation(),
    ...postGQLSchema.registerMutation(),
  },
});
export const schema = new GraphQLSchema({ query, mutation });
