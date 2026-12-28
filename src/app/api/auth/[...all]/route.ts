import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";
import { isOpenAuthRoute } from "@/lib/auth-routes";

const handlers = toNextJsHandler(auth);

const guard = (handler: (request: Request) => Promise<Response>) => async (request: Request) =>
  isOpenAuthRoute(request.method, new URL(request.url).pathname)
    ? handler(request)
    : new Response("Not Found", { status: 404 });

export const GET = guard(handlers.GET);
export const POST = guard(handlers.POST);
