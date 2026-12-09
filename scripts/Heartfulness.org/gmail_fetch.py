"""Read the test e-mails sent to ONE address of the QA Gmail / Google Workspace mailbox (GMAIL_USER + GMAIL_APP_PASSWORD in .env).

Usage:  python gmail_fetch.py <to-address> [since-epoch-seconds]
Prints JSON: [{"subject", "from", "date", "epoch", "text", "html"}] newest first, for messages whose To is exactly <to-address>
(e.g. a "+tag" sub-address, so every test reads only its own mails). Read-only: messages are not changed or deleted.
"""
import email
import email.utils
import html
import imaplib
import json
import os
import re
import sys
from email.header import decode_header, make_header

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))


def env():
    vals = {}
    with open(os.path.join(ROOT, '.env'), encoding='utf-8') as f:
        for line in f:
            if '=' in line and not line.lstrip().startswith('#'):
                k, v = line.split('=', 1)
                vals[k.strip()] = v.strip().strip('"').strip("'")
    return vals


def html_of(msg):
    for part in msg.walk():
        if part.get_content_type() == 'text/html':
            return (part.get_payload(decode=True) or b'').decode(part.get_content_charset() or 'utf-8', errors='replace')
    return ''


def text_of(msg):
    plain, rich = [], []
    for part in msg.walk():
        if part.get_content_maintype() == 'multipart':
            continue
        ctype = part.get_content_type()
        payload = part.get_payload(decode=True) or b''
        body = payload.decode(part.get_content_charset() or 'utf-8', errors='replace')
        if ctype == 'text/plain':
            plain.append(body)
        elif ctype == 'text/html':
            body = re.sub(r'(?is)<(script|style).*?</\1>', ' ', body)
            rich.append(html.unescape(re.sub(r'<[^>]+>', ' ', body)))
    return re.sub(r'\s+', ' ', ' '.join(rich or plain)).strip()


def main():
    to = sys.argv[1].strip().lower()
    since = float(sys.argv[2]) if len(sys.argv) > 2 else 0
    e = env()
    m = imaplib.IMAP4_SSL('imap.gmail.com')
    m.login(e['GMAIL_USER'], e['GMAIL_APP_PASSWORD'].replace(' ', ''))
    m.select('"[Gmail]/All Mail"', readonly=True)  # also finds mails a filter archived / labelled
    typ, data = m.search(None, 'X-GM-RAW', '"to:%s"' % to)
    out = []
    for num in (data[0].split() if typ == 'OK' and data and data[0] else []):
        typ, msg_data = m.fetch(num, '(RFC822)')
        if typ != 'OK':
            continue
        msg = email.message_from_bytes(msg_data[0][1])
        rcpts = ' '.join(msg.get_all('To', []) + msg.get_all('Delivered-To', [])).lower()
        if to not in rcpts:
            continue
        dt = email.utils.parsedate_to_datetime(msg.get('Date')) if msg.get('Date') else None
        epoch = dt.timestamp() if dt else 0
        if epoch and epoch < since:
            continue
        out.append({'subject': str(make_header(decode_header(msg.get('Subject', '')))), 'from': str(make_header(decode_header(msg.get('From', '')))),
                    'date': msg.get('Date', ''), 'epoch': epoch, 'text': text_of(msg), 'html': html_of(msg)})
    m.logout()
    out.sort(key=lambda x: x['epoch'], reverse=True)
    sys.stdout.reconfigure(encoding='utf-8')
    print(json.dumps(out, ensure_ascii=False))


if __name__ == '__main__':
    main()
