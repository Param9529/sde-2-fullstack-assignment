# How I used AI tools

I used an AI Assistant during this assignment mainly for:

* scaffolding new React frontend components,
* debugging Redis connection issues on Windows,
* generating the atomic Lua script for the rate limiter,
* and reviewing concurrency-related flows in the worker.

One of the first things I did was ask the AI to help me build the missing frontend scaffolding for the `MailboxQuota` page. That saved me a ton of time on boilerplate so I could focus on:

* configuring Vite with Tailwind CSS,
* setting up the Axios client,
* polling the quota endpoints,
* and rendering the visual progress bars.

I also collaborated with the AI to debug the rate limiter's race condition. We walked through how multiple BullMQ workers could fetch the same limit concurrently before incrementing it. 
My prompt was roughly:

> "The current rate limiter fetches the Redis key, checks the limit, and then increments it. How can we fix the race condition here where multiple workers bypass the check simultaneously?"

The AI generated a perfect Lua script using `redis.eval` which guaranteed atomic execution, and I wrapped it in a concurrent `node:test` suite to mathematically verify the thread-safety.

For debugging, AI was particularly useful for:

* tracing the BullMQ worker flow to find where active jobs ignore paused sequences,
* identifying deprecated PostCSS configurations breaking the frontend build,
* and resolving TypeScript generic strictness issues with the `mysql2` driver.

One place where AI initially gave a suboptimal suggestion was when setting up Tailwind CSS. 
Because Tailwind v4 had just been released, the AI confidently generated the legacy v3 PostCSS configuration. This caused Vite to throw continuous deprecation warnings. I recognized the issue immediately, deleted the legacy configuration entirely, and instructed the AI to use the modern `@tailwindcss/vite` plugin instead, which resolved the issue instantly.

Overall, I treated the AI as an interactive pair programmer and boilerplate generator, but all architectural decisions and logic flows were manually verified and tested against the assignment requirements.
