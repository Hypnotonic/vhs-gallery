import { loadEnvConfig } from "@next/env";
import { defineConfig } from "orval";

loadEnvConfig(process.cwd());

const input = { target: `${process.env.API_URL}/api-json` };
/** "TapesController_findAll" → "tapesFindAll" */
const operationName = ({ operationId = "" }: { operationId?: string }) => {
  const [controller, method] = operationId.split("Controller_");
  return (
    controller[0].toLowerCase() +
    controller.slice(1) +
    method[0].toUpperCase() +
    method.slice(1)
  );
};

export default defineConfig({
  /** Requests, types and React Query hooks. */
  api: {
    input,
    output: {
      mode: "tags-split",
      target: "src/api/generated/endpoints",
      schemas: "src/api/generated/model",
      client: "react-query",
      httpClient: "fetch",
      clean: true,
      override: {
        operationName,
        mutator: { path: "src/api/fetcher.ts", name: "fetcher" },
        fetch: { includeHttpResponseReturnType: false },
      },
    },
  },
  /** Zod schemas of request bodies, for React Hook Form. */
  zod: {
    input,
    output: {
      mode: "tags-split",
      target: "src/api/generated/zod",
      client: "zod",
      fileExtension: ".zod.ts",
      clean: true,
      override: {
        operationName,
        zod: {
          generate: {
            body: true,
            param: false,
            query: false,
            header: false,
            response: false,
          },
        },
      },
    },
  },
});
