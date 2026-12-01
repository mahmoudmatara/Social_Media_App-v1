import z from "zod";
import { LanguageEnum } from "../../common/enum";
import { generalValidationFields } from "../../common/utils";

export const listNotificationValidation = (lang: LanguageEnum) => {
  return z.object({
    query: z.strictObject({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(50).default(10),
    }),
  });
};

export const notificationValidation = (lang: LanguageEnum) => {
  return z.object({
    params: z.strictObject({
      notificationId: generalValidationFields.id(lang),
    }),
  });
};
