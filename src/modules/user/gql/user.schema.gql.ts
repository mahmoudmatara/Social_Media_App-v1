import { GraphQLString } from "graphql";
import * as UserGQlTypes from "./user.types.gql";
import * as UserGQlArgs from "./user.args.gql";
import { UserResolver, userResolver } from "./user.resolver";

export class UserGQLSchema {
  private userResolver: UserResolver;
  constructor() {
    this.userResolver = userResolver;
  }

  registerQuery() {
    return {
      sayHi: {
        type: UserGQlTypes.sayHiType,
        args: UserGQlArgs.sayHiArgs,
        resolve: userResolver.welcome,
      },
      profile: {
        type: UserGQlTypes.GQLUserTypes,
        resolve: this.userResolver.profile,
      },
    };
  }
  registerMutation() {
    return {
      welcome: {
        type: GraphQLString,
        args: { name: { type: GraphQLString } },
        resolve: (parent: unknown, args: { name: string }) => {
          return args.name;
        },
      },
    };
  }
}

export const userGQLSchema = new UserGQLSchema();
