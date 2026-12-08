import z from "zod";
import { LanguageEnum, PrivacyPostEnum, ReactionEnum } from "../../common/enum";
import { generalValidationFields } from "../../common/utils";

export const createPostValidation = (lang: LanguageEnum) => {
  return z
    .object({
      body: z.strictObject({
        content: z.string().trim().max(50000).optional(),
        mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
        allowShare: z.stringbool().default(true),
        privacy: z.enum(PrivacyPostEnum).default(PrivacyPostEnum.PUBLIC),
      }),
      files: z.array(generalValidationFields.file(lang)).optional(),
    })
    .superRefine((data, ctx) => {
      if (!data.body.content?.length && !data.files?.length) {
        ctx.addIssue({
          code: "custom",
          path: ["content"],
          message: "Post must contain content or files",
        });
      }
      if (data.body.mentions?.length) {
        data.body.mentions = [...new Set(data.body.mentions)];
      }
    });
};

export const updatePostValidation = (lang: LanguageEnum) => {
  return z
    .object({
      params: z.strictObject({
        postId: generalValidationFields.id(lang),
      }),
      body: z.strictObject({
        content: z.string().trim().max(50000).optional(),
        removeAttachments: z.array(z.string()).min(1).optional(),
        mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
        removeMentions: z.array(generalValidationFields.id(lang)).min(1).optional(),
        allowShare: z.stringbool().optional(),
        privacy: z.enum(PrivacyPostEnum).optional(),
      }),
      files: z.array(generalValidationFields.file(lang)).optional(),
    })
    .superRefine((data, ctx) => {
      if (!Object.keys(data.body).length && !data.files?.length) {
        ctx.addIssue({ code: "custom", path: ["body"], message: "Send at least one field to update" });
      }

      if (data.body.mentions?.length) {
        data.body.mentions = [...new Set(data.body.mentions)];
      }

      if (data.body.removeMentions?.length) {
        data.body.removeMentions = [...new Set(data.body.removeMentions)];
      }

      if (data.body.removeAttachments?.length) {
        data.body.removeAttachments = [...new Set(data.body.removeAttachments)];
      }
    });
};

export const listAllPostsValidation = (lang: LanguageEnum) => {
  return z.object({
    query: z.strictObject({
      page: z.coerce.number().min(1),
      limit: z.coerce.number().min(1),
      search: z.coerce.string().optional(),
    }),
  });
};

export const getPostValidation = (lang: LanguageEnum) => {
  return z.object({
    query: z.strictObject({
      postId: generalValidationFields.id(lang),
    }),
  });
};

export const GqlListAllPostsValidation = (lang: LanguageEnum) => {
  return z.strictObject({
    postId: generalValidationFields.id(lang),
  });
};

export const reactValidation = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      postId: generalValidationFields.id(lang),
    }),
    body: z.strictObject({
      emoji: z.enum(ReactionEnum).default(ReactionEnum.LIKE),
    }),
  });
};

export const reactGQLValidation = (lang: LanguageEnum) => {
  return z.strictObject({
    postId: generalValidationFields.id(lang),
    emoji: z.enum(ReactionEnum).default(ReactionEnum.LIKE),
  });
};

export const deletePostValidation = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      postId: generalValidationFields.id(lang),
    }),
  });
};
