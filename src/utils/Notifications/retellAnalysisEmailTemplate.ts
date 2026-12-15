import { escapeHtml } from "./reservationEmailFormatting";

type RetellAnalysisEmailParams = {
  callId: string;
  analysis: object;
};

function formatValue(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value, null, 2);
}

function formatLabel(key: string): string {
  return key
    .replace(/_/g, " ")
    .replace(/^./, (character) => character.toUpperCase());
}

export function retellAnalysisEmailTemplate({
  callId,
  analysis,
}: RetellAnalysisEmailParams) {
  const entries = Object.entries(analysis);
  const customData = entries.find(
    ([key]) => key === "custom_analysis_data",
  )?.[1];
  const hasCustomFields =
    customData !== null &&
    typeof customData === "object" &&
    !Array.isArray(customData);
  const analysisFields = entries.filter(
    ([key]) => key !== "custom_analysis_data" || !hasCustomFields,
  );
  const customFields = hasCustomFields ? Object.entries(customData) : [];

  function renderFields(fields: [string, unknown][]) {
    return fields
      .map(
        ([
          key,
          value,
        ]) => `<tr><td style="padding:10px 0;border-bottom:1px solid #eeeeee;">
          <p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#767676;">${escapeHtml(formatLabel(key))}</p>
          <p style="margin:0;font-size:14px;line-height:1.6;color:#111111;white-space:pre-wrap;overflow-wrap:anywhere;">${escapeHtml(formatValue(value))}</p>
        </td></tr>`,
      )
      .join("");
  }

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Retell call analysis</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f5f5f0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5f5f0;padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
          <tr><td align="center" style="background-color:#111111;padding:36px 24px;border-radius:12px 12px 0 0;">
            <p style="margin:0;font-size:13px;letter-spacing:4px;text-transform:uppercase;color:#b8b8b8;">Candle Cow Bar</p>
            <h1 style="margin:16px 0 0;font-size:28px;line-height:1.3;color:#ffffff;">Call analysis</h1>
          </td></tr>
          <tr><td style="background-color:#ffffff;padding:32px 24px;">
            <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#555555;overflow-wrap:anywhere;"><strong>Call ID:</strong> ${escapeHtml(callId)}</p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f9f9f7;border:1px solid #e8e8e3;border-radius:10px;">
              <tr><td style="padding:24px;">
                <p style="margin:0 0 12px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#767676;">Call analysis</p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${renderFields(analysisFields)}</table>
              </td></tr>
            </table>
            ${
              hasCustomFields
                ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:24px;background-color:#f9f9f7;border:1px solid #e8e8e3;border-radius:10px;">
              <tr><td style="padding:24px;">
                <p style="margin:0 0 12px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#767676;">Custom extraction</p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${renderFields(customFields)}</table>
              </td></tr>
            </table>`
                : ""
            }
          </td></tr>
          <tr><td align="center" style="background-color:#f0f0eb;padding:24px;border-radius:0 0 12px 12px;border-top:1px solid #e4e4de;">
            <p style="margin:0;font-size:12px;letter-spacing:1px;color:#666666;">Candle Cow Bar &middot; Call analysis</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;

  return {
    html,
    text: `Call ID: ${callId}\n\nCall analysis:\n${JSON.stringify(analysis, null, 2)}`,
  };
}
