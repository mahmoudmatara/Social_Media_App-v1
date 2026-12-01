import z from "zod";
import { createPostValidation, deletePostValidation, listAllPostsValidation, reactValidation, updatePostValidation } from "./../post.validation";

export type CreatePostDto = z.infer<ReturnType<typeof createPostValidation>>["body"];
export type UpdatePostDto = z.infer<ReturnType<typeof updatePostValidation>>;
export type GetAllPostsDto = z.infer<ReturnType<typeof listAllPostsValidation>>["query"];
export type ReactDto = z.infer<ReturnType<typeof reactValidation>>;
export type DeletePostDto = z.infer<ReturnType<typeof deletePostValidation>>["params"];
