export const wrapUpPrompt = (stepsLeft: number): string =>
  `You have ${stepsLeft} turn(s) left or the budget is nearly spent. Stop exploring: record any remaining grounded observations and call submit_report now.`;
