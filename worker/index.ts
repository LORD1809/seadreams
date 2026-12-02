/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";
import { setRuntimeEnv, type SeaDreamsRuntimeEnv } from "../server/runtime-env";
import {syncRuntime} from '../server/fleet/google-calendar';

interface Env {
  ASSETS: {fetch(request:Request):Promise<Response>};
  DB: NonNullable<SeaDreamsRuntimeEnv['DB']>;
  ADMIN_PASSCODE?: string;
  ADMIN_SESSION_SECRET?: string;
  GOOGLE_SHEET_ID?: string;
  GOOGLE_SERVICE_ACCOUNT_JSON?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  WHATSAPP_CREW_NUMBER?: string;
  WHATSAPP_CUSTOMER_TEMPLATE?: string;
  WHATSAPP_CREW_TEMPLATE?: string;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    setRuntimeEnv(env);
    const url = new URL(request.url);

    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
    }

    const response=await handler.fetch(request, env, ctx);
    if((env as SeaDreamsRuntimeEnv).GOOGLE_CALENDAR_SYNC_ENABLED==='1')ctx.waitUntil(syncRuntime(env,1).catch(()=>undefined));
    return response;
  },
  async scheduled(_event:unknown,env:Env,ctx:ExecutionContext){ctx.waitUntil(syncRuntime(env,1).catch(()=>undefined));},
};

export default worker;
