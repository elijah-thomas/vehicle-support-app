# Vehicle Support

[![Dana Whitfield's vehicle page: a critical battery fault, its case history, and the assistant's answer](docs/images/vehicle-page.png)](https://vehicle-support-app.vercel.app/vehicles/0MRAE4LR5RA100001)

Meridian Motors built its Vehicle Support app for the service advisors who support customers'
vehicles across North America, Europe and the Middle East. When a customer calls about an issue,
the advisor uses the app to diagnose the problem, recommend solutions and manage the support case.

Meridian built it as a React single-page app. As the company grows, the app has become slow for
advisors far from its servers and slow to change, and it's hard to add AI securely to make
advisors more efficient. Meridian has decided to move to Next.js and is now deciding whether to
host it on Vercel.

This repo makes the case for Vercel. It rebuilds the vehicle screen, the one every call starts on,
in Next.js on Vercel, with an AI assistant for advisors. Customer data stays in Meridian's Google
Cloud.

**[Open the live app](https://vehicle-support-app.vercel.app/)** (no sign-in) ·
[Proposal, 6 pages](docs/vehicle-support-proposal.pdf) · [Decision log](docs/decisions.md)

## Why Vercel

Meridian could run Next.js on Cloud Run, but its team would then set up and maintain the CDN,
caching, previews and rollbacks. On Vercel, these come with every deployment.

- **Performance:** the page shell loads from the nearest location, and pages render next to
  Meridian's APIs and stream in, so advisors far from Iowa still get a fast screen.
- **Development speed:** every change gets its own preview, so product reviews happen the same day.
- **AI that scales with use:** an assistant answer spends most of its time waiting on the model.
  Fluid compute serves many answers on one instance and bills CPU only while code runs, so cost
  scales with how much advisors use the assistant, not with how long the model takes to answer.
- **Reliable, visible AI:** AI Gateway switches from Claude to Gemini if Claude fails, and shows
  spend by feature for the assistant and call summaries.

Customer data, Meridian's APIs and the database stay in Google Cloud. Vercel connects with
short-lived identity tokens, so no keys are stored, and access is as tightly controlled as it
would be inside Google Cloud.

The targets are a usable screen within 2.5 s in every region, calls 10% shorter, and weekly
releases.

## Try it: Dana's recurring fault

Dana Whitfield's 2024 Aster EV has lost power on the highway. The same battery fault has now
appeared three times, two dealer visits haven't fixed it, and Dana wants a buyback.

1. **Open the vehicle.** In the [live app](https://vehicle-support-app.vercel.app/), click the
   lookup and pick Dana Whitfield. The status row, telematics and case history load right away,
   and the assistant suggests questions for this vehicle.
2. **Diagnose.** In the **Ask** tab, choose *"Is P0C73 a recurring issue?"* The assistant brings
   the three faults and both earlier repairs together in one answer, so the advisor doesn't have
   to piece it together from telematics and case history mid-call.
3. **Recommend.** Ask *"What should I tell Dana?"* The answer turns the record into what to say to
   the customer and what to do next.
4. **Manage the case.** Switch to **Call summary**, choose **Use example transcript**, and review
   the draft note. Save it to the open case. It appears in Case history, and the assistant reads
   it on the next call.

The sample data resets every day, so anything you save is cleared by the next morning.

## Two versions of the assistant

The **AI SDK | Eve** switch in the Ask tab runs the same assistant two ways. Both run on the
server, with the same prompt, vehicle record, tool, models and evals. What differs is where the
conversation is kept.

- **AI SDK** is the default. Each answer finishes within one request, which is what
  [Vercel recommends](https://vercel.com/kb/guide/eve-vs-ai-sdk-agents-vs-workflowagent) for a
  single AI feature in an existing app. The conversation is kept in the browser tab.
- **Eve**, Vercel's agent framework, keeps the conversation on the server. It suits longer work,
  such as actions that wait for approval, which is where this assistant could go next.

To see the difference, switch to Eve, ask a question and reload: Eve replays the conversation from
the server. [D28](docs/decisions.md#eve-assistant) has the reasoning and the trade-offs.

## How it's built

Next.js 16 (App Router, AI SDK) runs on Vercel and calls Meridian's existing API on Cloud Run,
which reads Postgres on Cloud SQL. The prototype uses these Vercel features: Cache Components,
Runtime Cache, Fluid compute, AI Gateway (Claude on Anthropic, with Gemini on Vertex AI as
fallback), Eve, OIDC federation to Google Cloud, Firewall rate limits, Speed Insights, preview
deployments and Instant Rollback. Page 4 of the [proposal](docs/vehicle-support-proposal.pdf)
explains the main choices. Evals check the assistant on each model alone, and the Eve version too.

```
apps/web/              Next.js app on Vercel
  agent/               The Eve version of the assistant
  components/          UI, one folder per feature
  lib/customer/        The only code that talks to Meridian's systems
  lib/ai/              Model calls for the assistant and call summary
  lib/assistant/       The assistant panel's own logic
  evals/               Checks that AI answers stay grounded, on each model
services/vehicle-api/  Express API on Cloud Run, Postgres on Cloud SQL (Prisma)
infra/                 Terraform for Google Cloud, and Vercel Firewall rules
docs/                  Proposal and decision log
```

## Run it locally

Runs offline: Next.js, the API, and Postgres in Docker. Requires Node 22+, pnpm and Docker.

```bash
pnpm install
cp services/vehicle-api/.env.example services/vehicle-api/.env
pnpm db:reset    # start Postgres, apply migrations, load sample data
pnpm dev:local   # web on :3000, API on :8080
```

The assistant and call summary need an `AI_GATEWAY_API_KEY` in
`apps/web/.env.development.local`. Everything else works without it. To run against the staging
API instead, use `pnpm dev`, which gets its settings from `vercel env pull`. All variables are
listed in [`apps/web/.env.example`](apps/web/.env.example).

Checks: `pnpm typecheck`, `pnpm lint`, `pnpm test`. `pnpm eval` makes real model calls; see
[`apps/web/evals/README.md`](apps/web/evals/README.md).