import { getDatabase } from "@netlify/database";

let base;
export const pool = () => (base ??= getDatabase()).pool;
