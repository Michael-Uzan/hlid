const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const tryDecode = (value: unknown): unknown => {
  if (typeof value !== 'string') {
    return value;
  }
  const text = value.trim();
  if (!text.startsWith('{') && !text.startsWith('[')) {
    return value;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return value; // not JSON after all: let the schema report it
  }
};

// Weak models often send a nested object as a JSON-encoded string ("{\"projectOverview\": …}").
// Decode top-level fields before validation instead of burning a retry on it.
// The raw input is still logged in the trajectory, so this is visible, not hidden.
export function decodeStringifiedJson(input: unknown): unknown {
  if (!isPlainObject(input)) {
    return input;
  }

  return Object.fromEntries(Object.entries(input).map(([key, value]) => [key, tryDecode(value)]));
}
