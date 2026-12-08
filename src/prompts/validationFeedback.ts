export const invalidArgsFeedback = (toolName: string, error: string): string =>
  `Your call to ${toolName} had invalid arguments:\n${error}\nFix the arguments and call the tool again.`;

export const malformedJsonFeedback = (toolName: string, parseError: string): string =>
  `Your call to ${toolName} could not be parsed. ${parseError}\nSend the arguments as a valid JSON object.`;

export const unknownToolFeedback = (toolName: string, available: string[]): string =>
  `There is no tool named "${toolName}". Available tools: ${available.join(', ')}.`;

export const noToolCallNudge = (cutOff: boolean): string =>
  cutOff
    ? 'Your reply was cut off by the output limit. Keep replies short and continue with a tool call.'
    : 'You replied without calling a tool. Continue with a tool call, or call submit_report if you are done.';

export const groundingFeedback = (toolName: string, errors: string[]): string =>
  `${toolName} rejected: some evidence does not match lines you have read.\n${errors.join('\n')}\nRead those lines with read_file first, or cite only ranges you have read, then call ${toolName} again.`;
