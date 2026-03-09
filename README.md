# MoneyTree

Pay-to-receive simple, actionable business ideas you can build in a week.

Built with Next.js 14, TypeScript, TailwindCSS, Stripe, and OpenAI.

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env.local
```

Fill in your keys:

| Variable | Where to get it |
|---|---|
| `STRIPE_SECRET_KEY` | [Stripe Dashboard → API Keys](https://dashboard.stripe.com/apikeys) |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Same page |
| `STRIPE_WEBHOOK_SECRET` | Stripe CLI or Dashboard → Webhooks |
| `STRIPE_PRICE_1_IDEA` | Create a €3 one-time price in Stripe |
| `STRIPE_PRICE_5_IDEAS` | Create a €10 one-time price in Stripe |
| `OPENAI_API_KEY` | [OpenAI Platform](https://platform.openai.com/api-keys) |
| `NEXT_PUBLIC_BASE_URL` | `http://localhost:3000` for dev |

### 3. Set up Stripe products

In your Stripe Dashboard:

1. Create a product called "1 Strong Idea" with a one-time price of €3
2. Create a product called "5 Strong Ideas" with a one-time price of €10
3. Copy both Price IDs into your `.env.local`

### 4. Set up Stripe webhook (local dev)

```bash
# Install Stripe CLI: https://stripe.com/docs/stripe-cli
stripe listen --forward-to localhost:3000/api/webhook
```

Copy the webhook signing secret into `STRIPE_WEBHOOK_SECRET`.

### 5. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploying to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
```

1. Add all environment variables in Vercel project settings
2. Set `NEXT_PUBLIC_BASE_URL` to your production URL
3. In Stripe Dashboard → Webhooks, add your production endpoint: `https://yourdomain.com/api/webhook`
4. Listen for the `checkout.session.completed` event
5. Copy the production webhook secret to Vercel env vars

## Architecture

```
src/
├── app/
│   ├── page.tsx              # Landing page with pricing
│   ├── generate/page.tsx     # Idea display page
│   └── api/
│       ├── checkout/route.ts # Creates Stripe checkout session
│       ├── webhook/route.ts  # Handles Stripe payment webhooks
│       ├── verify-session/   # Verifies payment before generating
│       └── generate/route.ts # Calls OpenAI to generate ideas
└── lib/
    ├── sessions.ts           # In-memory paid session store
    ├── stripe.ts             # Stripe client singleton
    └── openai.ts             # OpenAI client singleton
```

## Production Notes

- The in-memory session store (`src/lib/sessions.ts`) works for single-instance deployments. For multi-instance or serverless, replace with Redis or a database.
- The Stripe webhook provides payment verification. The `/api/verify-session` endpoint falls back to direct Stripe API calls if the webhook hasn't fired yet.
- Each payment session can only generate ideas once (replay protection).
