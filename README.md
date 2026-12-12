# Ridgeline

Ridgeline is a sample SaaS app for finding, planning and sharing hiking trails. It connects [Fullstory](https://www.fullstory.com/) and Jira so that every support ticket arrives with a replay of what the customer was doing, and a bug found in that replay can go straight to engineering.

Built on the [Next.js SaaS Starter](https://github.com/nextjs/saas-starter), with its database and billing replaced by in-memory mocks.

## The flow

1. **The customer hits a problem.** Fullstory is capturing the session, the customer is identified, and key actions (like an upgrade failing) are recorded as custom events.
2. **The customer asks for help.** They open **Support** in the dashboard, pick a category and describe the problem.
3. **The app grabs a replay link.** On submit, the browser asks Fullstory for a link to that exact moment in the session.
4. **A ticket is created in Jira.** The server creates a Jira Service Management request with the customer, their plan, the replay link, the category and the customer's own words.
5. **Support opens the replay.** Instead of asking the customer what happened, the agent watches it.
6. **A bug goes to engineering.** From the replay, the agent uses Fullstory's Jira integration to create a bug in the engineering project, linked back to the session.
7. **The two tickets are linked.** The engineering bug is linked to the support ticket, so support can follow the fix and update the customer.

## Fullstory

The app uses the Fullstory Browser SDK (`@fullstory/browser`):

- **Capture:** initialized once per page load in `app/fullstory-init.tsx`.
- **Identity:** each signed-in user is identified by their internal user ID, with email, name and plan as user properties. Sign-out returns the session to anonymous.
- **Custom events:** sent through `lib/track.ts` from a fixed list: `Pricing Viewed`, `Plan Selected`, `Upgrade Started`, `Upgrade Completed`, `Upgrade Failed` (with error code and step) and `Team Invite Sent`.
- **Replay link:** `getSessionAsync` returns a link to the current moment of the session. If capture isn't running, the ticket is still created without one.
- **Privacy:** passwords are excluded from capture, and email fields and the support message are masked.

## Jira

`POST /api/support-ticket` creates the support ticket through the Jira Service Management REST API (`lib/jira.ts`):

- The customer's identity and plan come from their session on the server, not from the form.
- Replay links are accepted only if they point to Fullstory.
- The customer's text is added as plain text, so it can't add formatting or links to the ticket.
- Jira credentials stay on the server and are never sent to the browser.
- Each user can create up to 5 tickets every 10 minutes.

## Fullstory for Jira

Sending a bug to engineering uses Fullstory's native Jira integration, which is configured in Fullstory rather than in this code. From a session replay, an issue can be created in a Jira project with a link back to the moment in the session, so engineering sees exactly what the customer saw.

## License

MIT. See [LICENSE](LICENSE).
