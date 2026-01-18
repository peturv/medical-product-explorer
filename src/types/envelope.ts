/**
 * Generic Envelope type for SEnsl schemas
 * All envelopes share the same structure: timestamp + content array
 */
export type Envelope<T extends Record<string, any[]>> = {
  timestamp: string; // xs:dateTime format
} & T;
