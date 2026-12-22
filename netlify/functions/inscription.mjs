export { recevoirInscription as default } from "../../src/reponses.mjs";

export const config = {
  path: "/inscription",
  rateLimit: { windowSize: 60, windowLimit: 20, aggregateBy: ["ip", "domain"] },
};
