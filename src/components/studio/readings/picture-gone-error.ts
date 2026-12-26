import { AppError } from "../../app-error.ts";

export class PictureGoneError extends AppError {
  override name = "PictureGoneError";
}
