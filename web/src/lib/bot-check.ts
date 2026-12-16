import { checkBotId } from "botid/server";

/**
 * True if the current request to a public form may go ahead, using Vercel BotID.
 * BotID only works on Vercel, so the check is skipped elsewhere (local dev, CI, tests).
 * On Vercel it fails closed: a bot verdict or a failed check rejects the request.
 * The browser side is registered in src/instrumentation-client.ts.
 */
export async function passesBotCheck(): Promise<boolean> {
  if (!process.env.VERCEL) return true;
  try {
    const { isBot } = await checkBotId();
    return !isBot;
  } catch (error) {
    console.error("BotID check failed:", (error as Error).message);
    return false;
  }
}
