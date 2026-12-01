import z from "zod";
import { logoutValidation, searchValidation, updateProfileValidation } from "./../user.validation";

export type UpdateProfileDto = z.infer<ReturnType<typeof updateProfileValidation>>["body"];
export type LogoutDto = z.infer<ReturnType<typeof logoutValidation>>["body"];
export type SearchDto = z.infer<ReturnType<typeof searchValidation>>["query"];
