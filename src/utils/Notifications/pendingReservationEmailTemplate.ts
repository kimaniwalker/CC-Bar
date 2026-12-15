type PendingReservationEmailParams = {
  name: string;
  datetime: string;
  guests: number | null;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return character;
    }
  });
}

export function pendingReservationEmailTemplate({
  name,
  datetime,
  guests,
}: PendingReservationEmailParams) {
  const date = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(datetime));
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(datetime));
  const guestCount =
    guests === null
      ? "To be confirmed"
      : `${guests} ${guests === 1 ? "guest" : "guests"}`;
  const lines = [
    `Hi ${name},`,
    "",
    "Your Candle Cow Bar reservation has been created. Your balance is due upon arrival.",
    `Date: ${date}`,
    `Time: ${time}`,
    `Guests: ${guestCount}`,
    "",
    "Questions? Contact support@candlecowbar.com.",
  ];

  return {
    text: lines.join("\n"),
    html: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Your Candle Cow Bar reservation</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f5f5f0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5f5f0;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
            <tr>
              <td align="center" style="background-color:#111111;padding:36px 24px;border-radius:12px 12px 0 0;">
                <p style="margin:0;font-size:13px;letter-spacing:4px;text-transform:uppercase;color:#b8b8b8;">Candle Cow Bar</p>
                <h1 style="margin:16px 0 0;font-size:28px;line-height:1.3;color:#ffffff;">Your reservation is created, ${escapeHtml(name)}!</h1>
                <p style="margin:12px 0 0;font-size:15px;line-height:1.5;color:#d0d0d0;">We look forward to welcoming you.</p>
              </td>
            </tr>
            <tr>
              <td style="background-color:#ffffff;padding:32px 24px;">
                <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#444444;">Thank you for choosing Candle Cow Bar. Here are the details of your upcoming experience.</p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f9f9f7;border:1px solid #e8e8e3;border-radius:10px;">
                  <tr>
                    <td style="padding:24px;">
                      <p style="margin:0 0 18px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#767676;">Reservation details</p>
                      <p style="margin:0 0 14px;font-size:15px;line-height:1.5;color:#111111;"><strong>Date:</strong> ${escapeHtml(date)}</p>
                      <p style="margin:0 0 14px;font-size:15px;line-height:1.5;color:#111111;"><strong>Time:</strong> ${escapeHtml(time)}</p>
                      <p style="margin:0;font-size:15px;line-height:1.5;color:#111111;"><strong>Guests:</strong> ${escapeHtml(guestCount)}</p>
                    </td>
                  </tr>
                </table>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:24px;background-color:#fff8f0;border-left:3px solid #d97706;">
                  <tr>
                    <td style="padding:16px 20px;">
                      <p style="margin:0 0 4px;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#9a5200;">Payment pending</p>
                      <p style="margin:0;font-size:14px;line-height:1.6;color:#555555;">Your reservation has been created. Payment is pending.</p>
                    </td>
                  </tr>
                </table>
                <p style="margin:28px 0 0;font-size:14px;line-height:1.6;color:#555555;text-align:center;">Questions about your reservation?<br />Contact us at <a href="mailto:support@candlecowbar.com" style="color:#111111;font-weight:600;">support@candlecowbar.com</a>.</p>
              </td>
            </tr>
            <tr>
              <td align="center" style="background-color:#f0f0eb;padding:24px;border-radius:0 0 12px 12px;border-top:1px solid #e4e4de;">
                <p style="margin:0;font-size:12px;letter-spacing:1px;color:#666666;">Candle Cow Bar &middot; Helena, AL</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
  };
}
