# ASK Creator

**Source preview only. Live onboarding is not available.** Production builds are deliberately blocked until the official onboarding host and public template repository are verified. There is no active deploy button in this snapshot.

ASK Creator is a mobile affiliate catalog with an owner Studio in Bahasa Melayu and English. Each creator has a separate site. The profile and product illustrations are examples. Product actions are optional Shopee, TikTok Shop and the creator’s own TikTok review. Verify shortened links and video ownership before publishing.

## Check source locally

Use Node 24. Run npm ci then node --test. The checks compile the client authentication module and server function in memory, test access restrictions, validate URLs and exercise the catalog lifecycle with simulated storage. They do not contact any platform accounts or deploy the site.

## Architecture

- Netlify Identity must have registration disabled for the public. The server requires the signed-in user ID to match the site's ASK_OWNER_ID. Missing permissions fail closed.
- Server-only Netlify Blobs storage uses strong reads and conditional writes. A single versioned record holds the working draft and a distinct released snapshot. Public reads expose only the released snapshot. Confirm publishing in Studio. Unpublishing removes the public listing while retaining the draft. Open visitors must refresh to see changes.
- The PWA caches static assets only. Studio, the live catalog and external links require internet. Imported JSON changes store data only. No AI connection is required.
- The official onboarding page source is in docs/. It requires a separately verified host before launch. The normal distribution flow needs a public template repository. See [Deploy to Netlify](https://docs.netlify.com/deploy/create-deploys/#deploy-to-netlify-button).

Powered by ASK Environment, an initiative by Alumacare.
