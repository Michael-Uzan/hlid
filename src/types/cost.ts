export interface ModelPrice {
  inputPerMTok: number;
  outputPerMTok: number;
  cacheReadPerMTok: number;
  cacheWritePerMTok: number;
}

export interface PriceLookup {
  price: ModelPrice;
  known: boolean; // false → cost counted as 0 and flagged in the report
}
