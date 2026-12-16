import { initBotId } from "botid/client/core";

// Server actions post to the URL of the page they are used on, and the newsletter form is in the footer
// of every page, so every same-site POST carries the BotID headers. Only actions that call
// passesBotCheck() are actually checked.
initBotId({ protect: [{ path: "/*", method: "POST" }] });
