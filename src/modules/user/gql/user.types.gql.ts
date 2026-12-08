import { GraphQLBoolean, GraphQLEnumType, GraphQLID, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql";
import { GenderEnum, ProviderEnum, RoleEnum, StatusEnum } from "../../../common/enum";

export const sayHiType = new GraphQLObjectType({
  name: "sayHiResponse",
  fields: {
    name: { type: GraphQLString },
  },
});

export const GenderGQLEnum = new GraphQLEnumType({
  name: "GenderGQLEnum",
  values: {
    MALE: { value: GenderEnum.MALE },
    FEMALE: { value: GenderEnum.FEMALE },
  },
});

export const ProviderGQLEnum = new GraphQLEnumType({
  name: "ProviderGQLEnum",
  values: {
    GOOGLE: { value: ProviderEnum.GOOGLE },
    SYSTEM: { value: ProviderEnum.SYSTEM },
  },
});

export const StatusGQLEnum = new GraphQLEnumType({
  name: "StatusGQLEnum",
  values: {
    ACTIVE: { value: StatusEnum.ACTIVE },
    ARCHIVE: { value: StatusEnum.ARCHIVE },
  },
});

export const RoleGQLEnum = new GraphQLEnumType({
  name: "RoleGQLEnum",
  values: {
    ADMIN: { value: RoleEnum.ADMIN },
    USER: { value: RoleEnum.USER },
  },
});

export const GQLUserTypes: GraphQLObjectType = new GraphQLObjectType({
  name: "oneUserType",
  fields: () => {
    return {
      _id: { type: new GraphQLNonNull(GraphQLID) },
      firstName: { type: new GraphQLNonNull(GraphQLString) },
      lastName: { type: new GraphQLNonNull(GraphQLString) },
      username: { type: GraphQLString },
      email: { type: new GraphQLNonNull(GraphQLString) },
      confirmEmail: { type: GraphQLString },
      password: { type: new GraphQLNonNull(GraphQLString) },
      phone: { type: GraphQLString },
      DOB: { type: GraphQLString },
      coverImage: { type: new GraphQLList(GraphQLString) },
      image: { type: GraphQLString },
      changeCredentialsTime: { type: GraphQLString },
      changeStatusAt: { type: GraphQLString },
      createdAt: { type: GraphQLString },
      updatedAt: { type: GraphQLString },
      isPrivate: { type: GraphQLBoolean },
      gender: { type: new GraphQLNonNull(GenderGQLEnum) },
      provider: { type: new GraphQLNonNull(ProviderGQLEnum) },
      status: { type: new GraphQLNonNull(StatusGQLEnum) },
      role: { type: new GraphQLNonNull(RoleGQLEnum) },
      friends: { type: new GraphQLList(GQLUserTypes) },
    };
  },
});
