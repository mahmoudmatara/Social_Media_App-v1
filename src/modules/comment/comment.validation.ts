import z from "zod";
import { LanguageEnum, PrivacyPostEnum, ReactionEnum } from "../../common/enum";
import { generalValidationFields } from "../../common/utils";

export const createCommentValidation = (lang: LanguageEnum) => {
  return z
    .object({
      body: z.strictObject({
        postId: generalValidationFields.id(lang),
        content: z.string().trim().max(50000).optional(),
        mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
      }),
      files: z.array(generalValidationFields.file(lang)).optional(),
    })
    .superRefine((data, ctx) => {
      if (!data.body.content?.length && !data.files?.length) {
        ctx.addIssue({
          code: "custom",
          path: ["content"],
          message: "Comment must contain content or files",
        });
      }
      if (data.body.mentions?.length) {
        data.body.mentions = [...new Set(data.body.mentions)];
      }
    });
};

export const updateCommentValidation = (lang: LanguageEnum) => {
  return z
    .object({
      params: z.strictObject({
        commentId: generalValidationFields.id(lang),
      }),
      body: z.strictObject({
        content: z.string().trim().max(50000).optional(),
        removeAttachments: z.array(z.string()).min(1).optional(),
        mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
        removeMentions: z.array(generalValidationFields.id(lang)).min(1).optional(),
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

export const listMyCommentValidation = (lang: LanguageEnum) => {
  return z.object({
    query: z.strictObject({
      postId: generalValidationFields.id(lang),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(50).default(10),
    }),
  });
};

export const listAllCommentValidation = (lang: LanguageEnum) => {
  return z.object({
    query: z.strictObject({
      postId: generalValidationFields.id(lang),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(50).default(10),
    }),
  });
};

export const listAllCommentGQLValidation = (lang: LanguageEnum) => {
  return z.strictObject({
    postId: generalValidationFields.id(lang),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  });
};

export const reactValidation = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      commentId: generalValidationFields.id(lang),
    }),
    body: z.strictObject({
      emoji: z.enum(ReactionEnum).default(ReactionEnum.LIKE),
    }),
  });
};

export const createReplyCommentValidation = (lang: LanguageEnum) => {
  return z
    .object({
      body: z.strictObject({
        postId: generalValidationFields.id(lang),
        commentId: generalValidationFields.id(lang),
        content: z.string().trim().max(50000).optional(),
        mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
      }),
      files: z.array(generalValidationFields.file(lang)).optional(),
    })
    .superRefine((data, ctx) => {
      if (!data.body.content?.length && !data.files?.length) {
        ctx.addIssue({
          code: "custom",
          path: ["content"],
          message: "Comment must contain content or files",
        });
      }
      if (data.body.mentions?.length) {
        data.body.mentions = [...new Set(data.body.mentions)];
      }
    });
};

export const deleteCommentValidation = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      commentId: generalValidationFields.id(lang),
    }),
  });
};

export const listRepliesValidation = (lang: LanguageEnum) => {
  return z.object({
    query: z.strictObject({
      commentId: generalValidationFields.id(lang),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(50).default(10),
    }),
  });
};
