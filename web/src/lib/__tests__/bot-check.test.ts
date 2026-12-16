import { afterEach, describe, expect, it, vi } from "vitest";

const checkBotId = vi.hoisted(() => vi.fn());
vi.mock("botid/server", () => ({ checkBotId }));

import { passesBotCheck } from "../bot-check";

describe("passesBotCheck", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    checkBotId.mockReset();
  });

  it("skips the check off Vercel", async () => {
    vi.stubEnv("VERCEL", "");
    expect(await passesBotCheck()).toBe(true);
    expect(checkBotId).not.toHaveBeenCalled();
  });

  it.each([
    [false, true],
    [true, false],
  ])("on Vercel, isBot=%s gives %s", async (isBot, allowed) => {
    vi.stubEnv("VERCEL", "1");
    checkBotId.mockResolvedValue({ isBot });
    expect(await passesBotCheck()).toBe(allowed);
  });

  it("fails closed when the check throws", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.spyOn(console, "error").mockImplementation(() => {});
    checkBotId.mockRejectedValue(new Error("unavailable"));
    expect(await passesBotCheck()).toBe(false);
  });
});
