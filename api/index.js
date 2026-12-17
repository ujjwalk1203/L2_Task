/**
 * Vercel Serverless API Entry (`api/index.js`)
 * ------------------------------------------
 * Exposes our Express app as a Vercel Serverless Function so all `/api/*`
 * routes work when deployed to Vercel.
 */
import app from "../server/index.js";

export default app;
