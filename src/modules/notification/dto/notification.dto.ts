import z from "zod";
import { listNotificationValidation } from "../notification.validation";

export type ListDto = z.infer<ReturnType<typeof listNotificationValidation>>["query"];
