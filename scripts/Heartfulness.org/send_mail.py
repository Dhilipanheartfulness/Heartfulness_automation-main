"""Send the scheduled-run status e-mail through Gmail (used by scheduled-run.js).

Environment: GMAIL_USER, GMAIL_APP_PASSWORD (a Gmail App Password, not the normal password),
MAIL_TO (comma-separated), MAIL_SUBJECT, MAIL_HTML (path of the HTML body), MAIL_ATTACH (paths separated by |).
Secrets are never printed.
"""
import os
import smtplib
import ssl
import sys
import time
from email.message import EmailMessage

# HOLD: while logs/scheduled/HOLD_MAIL exists the mail is not sent; its subject/body/attachments are saved to
# logs/scheduled/held-mail.json so a later step can merge more suites into the same report (used 2026-12-15).
_hold = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "logs", "scheduled", "HOLD_MAIL")
if os.path.exists(_hold):
    import json
    with open(os.path.join(os.path.dirname(_hold), "held-mail.json"), "w", encoding="utf-8") as f:
        json.dump({k: os.environ.get(k, "") for k in ("MAIL_SUBJECT", "MAIL_HTML", "MAIL_ATTACH")}, f, indent=1)
    print("send_mail: HOLD_MAIL present - e-mail held (logs/scheduled/held-mail.json), not sent")
    sys.exit(0)

user = os.environ.get("GMAIL_USER", "").strip()
password = os.environ.get("GMAIL_APP_PASSWORD", "").strip().replace(" ", "")
to = [a.strip() for a in os.environ.get("MAIL_TO", user).split(",") if a.strip()]
if not (user and password and to):
    sys.exit("send_mail: GMAIL_USER / GMAIL_APP_PASSWORD / MAIL_TO not set - nothing sent")

msg = EmailMessage()
msg["Subject"] = os.environ.get("MAIL_SUBJECT", "HFN regression")
msg["From"] = f"HFN Automation <{user}>"
msg["To"] = ", ".join(to)
msg.set_content("This e-mail is HTML - open it in a mail client that shows HTML.")
with open(os.environ["MAIL_HTML"], encoding="utf-8") as f:
    msg.add_alternative(f.read(), subtype="html")

for path in filter(None, os.environ.get("MAIL_ATTACH", "").split("|")):
    with open(path, "rb") as f:
        msg.add_attachment(f.read(), maintype="application",
                           subtype="vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                           filename=os.path.basename(path))

def send(m):
    # long timeout: ~18 MB of attachments on a slow upload can take several minutes
    with smtplib.SMTP_SSL("smtp.gmail.com", 465, context=ssl.create_default_context(), timeout=600) as s:
        # AUTH LOGIN (two steps): Gmail drops the connection on the one-line AUTH PLAIN smtplib.login() picks first
        s.ehlo()
        s.user, s.password = user, password
        s.auth("LOGIN", s.auth_login, initial_response_ok=False)
        s.send_message(m)


def without_issue_logs(m):
    # fallback: keep the body and the small scenario sheets, drop the large issue logs (they stay on disk under docs/)
    lite = EmailMessage()
    for h in ("Subject", "From", "To"):
        lite[h] = m[h]
    lite.set_content("This e-mail is HTML - open it in a mail client that shows HTML.")
    with open(os.environ["MAIL_HTML"], encoding="utf-8") as f:
        lite.add_alternative(f.read() + "<p><i>Issue-log Excel files were too large to send this time - "
                             "open them from docs\\Heartfulness.org\\&lt;locale&gt;\\ on the test PC.</i></p>", subtype="html")
    for part in m.iter_attachments():
        if "Issue_Log" not in (part.get_filename() or ""):
            lite.add_attachment(part.get_content(), maintype="application",
                                subtype="vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                                filename=part.get_filename())
    return lite


attempts = [msg, msg, without_issue_logs(msg)]
for i, m in enumerate(attempts, 1):
    try:
        send(m)
        print(f"send_mail: sent to {len(to)} recipient(s), {sum(1 for _ in m.iter_attachments())} attachment(s)"
              + (" (issue logs left out - too large/slow)" if i == len(attempts) else ""))
        break
    except (smtplib.SMTPException, OSError) as e:
        print(f"send_mail: attempt {i} failed ({type(e).__name__}: {e})" + (" - retrying" if i < len(attempts) else ""))
        if i == len(attempts):
            sys.exit(1)
        time.sleep(30)
