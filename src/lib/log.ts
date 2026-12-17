/** Server logs get the error's name and a short message only: SDK errors can carry request options (auth headers, tokens). */
export const errText = (e: unknown) => e instanceof Error ? `${e.name}: ${e.message.slice(0, 200)}` : String(e).slice(0, 200);
