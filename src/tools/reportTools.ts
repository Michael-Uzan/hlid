import { MAX_OBSERVATIONS } from '../consts/agent';
import { STOP_REASON } from '../consts/stopReasons';
import { TOOL_ERROR_CODE } from '../consts/toolErrorCodes';
import { TOOL_NAME } from '../consts/toolNames';
import { groundingFeedback } from '../prompts/validationFeedback';
import { RecordObservationArgsSchema, SubmitReportArgsSchema } from '../schemas/toolArgs';
import { ToolError } from '../utils/errors';
import { validateEvidenceGrounded } from '../validation/validateEvidenceGrounded';
import { validateFinalReport } from '../validation/validateFinalReport';
import { defineTool } from './defineTool';

export const recordObservationTool = defineTool({
  name: TOOL_NAME.recordObservation,
  description: `Record one security observation (max ${MAX_OBSERVATIONS}). Every evidence item must point to lines you have read with read_file; it is checked.`,
  argsSchema: RecordObservationArgsSchema,
  execute(args, ctx) {
    const { observations, readLog } = ctx.state;
    if (observations.length >= MAX_OBSERVATIONS) {
      throw new ToolError(TOOL_ERROR_CODE.LIMIT_REACHED, `${MAX_OBSERVATIONS} observations already recorded. Call submit_report.`);
    }
    const grounded = validateEvidenceGrounded(args.evidence, readLog);
    if (!grounded.ok) {
      throw new ToolError(TOOL_ERROR_CODE.UNGROUNDED, groundingFeedback(TOOL_NAME.recordObservation, [grounded.error]));
    }
    const id = `OBS-${observations.length + 1}`;
    observations.push({ ...args, id, supportingCallIds: grounded.data });
    const slotsLeft = MAX_OBSERVATIONS - observations.length;

    return Promise.resolve(`Recorded ${id}, evidence verified against ${grounded.data.join(', ')}. ${slotsLeft} slot(s) left.`);
  },
});

export const submitReportTool = defineTool({
  name: TOOL_NAME.submitReport,
  description: 'Submit the attack surface map and the areas you checked. Every claim needs evidence from lines you read; it is checked. Ends the review.',
  argsSchema: SubmitReportArgsSchema,
  execute(args, ctx) {
    const { value, errors } = validateFinalReport(args.attackSurface, ctx.state.readLog);
    ctx.state.attackSurface = value; // keep the grounded part even if rejected: partial output beats none
    ctx.state.checkedAreas = args.checkedAreas;
    if (errors.length > 0) {
      throw new ToolError(TOOL_ERROR_CODE.UNGROUNDED, groundingFeedback(TOOL_NAME.submitReport, errors));
    }
    ctx.state.pendingStop = { reason: STOP_REASON.completed, detail: 'Agent submitted a fully grounded report' };

    return Promise.resolve('Report accepted. The review is complete.');
  },
});
