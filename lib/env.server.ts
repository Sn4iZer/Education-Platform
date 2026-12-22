import "server-only";
import { parseServerEnv } from "./env-schema";

export const getServerEnv = () => parseServerEnv(process.env);
