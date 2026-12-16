
## Contact form email

The contact form sends messages through Resend. Configure these server-side environment variables in the deployment:

- `RESEND_API_KEY`: Resend API key. Keep it secret.
- `RESEND_FROM`: sender address verified with Resend.
- `MAIL_TO` (optional): recipient address. Defaults to `hassaanharoon03@gmail.com`.

For local development, set these in `.env.local` and do not commit that file.
