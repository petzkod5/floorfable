import { catchError } from "next/error";

import { HomeCrash } from "./HomeCrash.tsx";

export const HomeGuard = catchError(HomeCrash);
