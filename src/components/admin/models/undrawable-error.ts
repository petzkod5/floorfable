import { AppError } from "../../app-error.ts";

export class UndrawableError extends AppError {
  override name = "UndrawableError";
}
