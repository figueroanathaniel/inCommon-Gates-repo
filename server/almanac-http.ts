import { nodeHTTPRequestHandler } from "@trpc/server/adapters/node-http";
import { createClient } from "@supabase/supabase-js";
import type { Connect, Plugin } from "vite";
import { almanacRouter, type AlmanacContext } from "./almanac";
import { PROJECT_URL, ANON_KEY } from "../src/lib/cloud-project";

export const almanacHttp: Connect.NextHandleFunction = (req, res, next) => {
  const prefix = "/bazi/api/trpc/";
  const path = req.url?.split("?")[0];
  if (!path?.startsWith(prefix)) return next();
  void nodeHTTPRequestHandler({
    req,
    res,
    path: path.slice(prefix.length),
    router: almanacRouter,
    createContext: async (): Promise<AlmanacContext> => {
      const bearer = req.headers.authorization;
      if (!bearer?.startsWith("Bearer ")) return { db: null, userId: null };
      const db = createClient(PROJECT_URL, ANON_KEY, {
        global: { headers: { Authorization: bearer } },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      });
      const { data, error } = await db.auth.getUser(bearer.slice(7));
      return { db, userId: error ? null : (data.user?.id ?? null) };
    },
  });
};
export function academyRpc(): Plugin {
  return {
    name: "academy-almanac",
    configureServer(s) {
      s.middlewares.use(almanacHttp);
    },
    configurePreviewServer(s) {
      s.middlewares.use(almanacHttp);
    },
  };
}
