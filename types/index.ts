/**
 * Shared public-facing types, re-exported from their owner domains.
 * Keep domain definitions in `types/<domain>.ts`; treat this file as a
 * thin barrel so consumers keep a single import surface.
 */
export * from "./content";
export * from "./media";
export * from "./reviews";
export * from "./certificates";
export * from "./showcase";
export * from "./contact";