# Decisions

## Quota UI Refresh Strategy
**Strategy chosen:** Short-interval polling (every 5 seconds) via `setInterval` in a `useEffect`.

**Trade-offs:**
- *Pros:* Extremely simple to implement. It provides near real-time updates as the worker dispatches emails in the background. It doesn't require setting up complex WebSocket infrastructure or Server-Sent Events (SSE).
- *Cons:* It generates constant HTTP traffic to the backend even when no emails are actively being sent (staleness vs load trade-off). For a massive amount of active users, polling could overload the server.
- *Alternative considered:* WebSockets or SSE would be more efficient for the server (push-based instead of pull-based) but represent significant over-engineering for a simple, single-page dashboard in this assignment scope.

*(Note: Add your other decisions regarding pause/resume here!)*
