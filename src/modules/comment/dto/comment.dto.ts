import z from "zod";
import {
  createCommentValidation,
  createReplyCommentValidation,
  deleteCommentValidation,
  listAllCommentValidation,
  listMyCommentValidation,
  listRepliesValidation,
  reactValidation,
  updateCommentValidation,
} from "../comment.validation";

export type CreateCommentDto = z.infer<ReturnType<typeof createCommentValidation>>["body"];
export type UpdateCommentDto = z.infer<ReturnType<typeof updateCommentValidation>>;
export type GetAllCommentsDto = z.infer<ReturnType<typeof listAllCommentValidation>>["query"];
export type GetMyCommentsDto = z.infer<ReturnType<typeof listMyCommentValidation>>["query"];
export type ReactDto = z.infer<ReturnType<typeof reactValidation>>;
export type CreateReplyCommentDto = z.infer<ReturnType<typeof createReplyCommentValidation>>["body"];
export type DeleteCommentDto = z.infer<ReturnType<typeof deleteCommentValidation>>["params"];
export type GetRepliesDto = z.infer<ReturnType<typeof listRepliesValidation>>["query"];
