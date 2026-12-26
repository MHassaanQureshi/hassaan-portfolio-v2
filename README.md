
## Contact form email

The contact form sends messages through the [Resend](https://resend.com) SDK (`src/app/api/contact/route.ts`). Configure these server-side environment variables in the deployment:

- `RESEND_API_KEY`: Resend API key. Keep it secret.
- `RESEND_FROM`: sender address verified with Resend.
- `MAIL_TO` (optional): recipient address. Defaults to `hassaanharoon03@gmail.com`.

For local development, copy `.env.example` to `.env.local`, fill it in, and restart the dev server. Do not commit `.env.local`.
