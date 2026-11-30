# Repository Instructions

This repository is a Next.js 15 ERP frontend with Supabase-backed data. This file is the root routing and enforcement contract for Codex work in this repo.

Use nested `AGENTS.md` files for directory-specific rules. Use skills for procedural workflows. Treat `docs/CLAUDE.md` as historical guidance unless a current instruction or skill explicitly references it.

## Agent Orchestration

Use the applicable roles in `.codex/agents/` for implementation and review tasks. The main
Codex agent owns scope, dependency ordering, integration, and final verification. Delegate
independent work in parallel with distinct file ownership. Wait for dependent contracts or
edits before handing off the next stage.

- Use `explorer` to trace unfamiliar code paths and `architect` to settle cross-layer designs
  and contracts before implementation when needed.
- Delegate API and server work to `backend` and Supabase work to `database`.
- Route all frontend implementation to `frontend`, configured with GPT-6.2 Sol at extra-high
  (`xhigh`) effort, including routine fixes, large UI changes, styles, UI-facing hooks and state,
  translations, and fixes from review.
- Use `tester` for automated checks and `browser_tester` for live browser verification.
- Use `reviewer` for ordinary diff reviews and `reviewer_deep` for high-risk changes such as
  transactions, RLS, permissions, or cross-module contracts. Route fixes back to the owning
  implementation role and rerun affected checks.

For a frontend handoff, select the `frontend` agent role and pass a brief with the requested
behavior, agreed contracts, assigned files, existing edits to preserve, applicable skills, and
verification criteria. Tell the agent to read this file and applicable nested `AGENTS.md` files,
and to report changed files and checks. Inspect the handoff result and diff before verification.

## Project Map

- `src/app/` contains App Router pages and API routes.
- `src/components/`, `src/hooks/`, `src/lib/`, `src/services/`, and `src/stores/` contain UI, data logic, helpers, API clients, and state.
- `src/types/`, `src/constants/`, and `src/config/` contain shared contracts and configuration.
- `supabase/migrations/` contains schema, RLS, RPC, trigger, and data migrations.
- `docs/kb/` contains product and module knowledge-base material.
- `docs/guides/` contains workflow, developer, and operational guides.

## Commands

Run commands from the repo root unless a nested instruction says otherwise.

- `npm install` installs dependencies.
- `npm run dev` starts the dev server.
- `npm run build` builds the production bundle.
- `npm start` serves the production build.
- `npm run lint` runs ESLint.
- `npm run format` formats supported files.
- `supabase start` / `supabase stop` manage local Supabase.
- `supabase db reset` rebuilds the local DB from migrations and seed data.
- `supabase gen types typescript --local > src/types/database.types.ts` refreshes generated DB types.

## Hard Constraints

- TypeScript only. Prefer `type` over `interface`. Avoid `any`; use `unknown` and narrow explicitly.
- Prefer named exports. Page files may default-export.
- Name new files and symbols for their actual domain responsibility. Use descriptive kebab-case for
  non-component TypeScript files, PascalCase for component files, PascalCase for components, and
  camelCase for functions and variables. Do not use unrelated or placeholder names.
- Keep changes surgical and production-grade. Do not add speculative abstractions or temporary fallbacks unless explicitly requested.
- Balance simplicity and efficiency in every implementation. Prefer the simplest design that meets
  measured scale requirements; when efficiency is intentionally sacrificed, document the concrete
  tradeoff and why it is necessary.
- Do not add backward compatibility, legacy payload support, or version-bridging fallbacks while the app is in active development unless the user explicitly requests it. Keep contracts strict and update all current callers instead.
- Read the relevant exports, callers, hooks, API routes, migrations, and types before editing.
- If schema or environment drift is found, stop and report the exact mismatch instead of masking it with compatibility code.
- Wildcard database projections are strictly prohibited. Never use SQL `SELECT *`, `SELECT alias.*`,
  Supabase `.select("*")`, or embedded relationship wildcards such as `relation(*)`. Every root and
  nested query must list only the columns required by its current consumers. When touching an
  existing query that contains a wildcard projection, replace that wildcard with explicit columns
  in the same change. `COUNT(*)` is an aggregate and is not considered a projection wildcard.
- Never expose raw database, Supabase, or internal exception text to API clients. Log internal details server-side and return safe messages.
- Every API route handling `GET`, `POST`, `PUT`, `PATCH`, or `DELETE` must use the shared activity
  logging wrapper. Mutation payloads must be sanitized and bounded; reads must log route and query
  context without response data. Run `npm run activity-logging:check` during feature post-flight.
- Activity display messages must use the shared formatter and allowlisted presentation fields.
  Reuse actor and entity labels or codes already loaded or returned by the operation; never add a
  database read solely to enrich an activity message. Use a generic message when context is absent.
- Do not send insert-only identity, ownership, control number, or creation-linkage fields through update paths.
- Business operations that write more than one row/table, perform a workflow state transition, or create dependent side effects must be transactional. Implement the core operation as a DB-owned RPC/function in `supabase/migrations/`, not as chained client/API mutations.
- Never split one logical workflow operation into multiple client calls that must all succeed for data correctness. The client may send one request; the API may validate/auth and call one transactional DB operation.
- If any step of a transactional business operation fails, no database writes from that operation may remain committed. Post-commit side effects such as notifications may run after the transaction, but they must not be required for data integrity.
- Server data lists, reports, selects, comboboxes, and autocomplete controls must use backend filtering/sorting and bounded pagination.
- UI text introduced or changed by implementation work must use the repository `next-intl` translation system.
- Every implementation must balance simplicity and efficiency before coding. Prefer the simplest design that remains efficient at expected scale. If the chosen design knowingly sacrifices either, disclose the tradeoff and justification to the user before editing and wait for approval.

## RLS Predicate Performance Rule

RLS predicates on high-cardinality tables must avoid repeated caller-invariant
work while preserving the exact access truth set of the policy.

Decision gate:

- Retain a policy helper when it encapsulates access semantics that cannot be
  represented safely by a direct relation, direct lookup would change table
  privilege or RLS behavior, or authenticated measurements show no meaningful
  repeated-execution cost.
- Consider a set-oriented predicate such as
  `tenant_id IN (SELECT membership.tenant_id ...)` when a helper argument varies
  per protected row and the authenticated execution plan shows the helper
  repeatedly performing the same caller-membership lookup across many rows.
- Treat indexes and predicate shape as complementary. An indexed helper can
  still repeat its lookup for every protected row, and a set-oriented rewrite
  still requires indexes that support its membership and correlation columns.

Required:

- Separate caller-invariant inputs, such as `auth.uid()`, from values that vary
  per protected row. Use a scalar subquery such as `(SELECT auth.uid())` when
  the invariant expression can be initialized once by PostgreSQL.
- When a policy helper combines a protected-row value with an invariant
  membership or access lookup, inspect whether it executes once per row. Apply
  the decision gate before retaining the helper or expressing the same
  condition as an indexed, set-oriented membership relation or semi-join.
- Keep the remaining row-dependent lookup narrow and supported by indexes for
  its correlation, membership, active-state, and other access columns.
- Before replacing a `SECURITY DEFINER` helper with a direct table lookup,
  verify that the caller has the required table privileges and that the
  referenced table's own RLS exposes exactly the rows required by the policy.
- Compare the old and new policy truth sets for active and inactive membership,
  tenant and facility scope, nullable values, ownership, mapped or cross-tenant
  access branches, and every applicable `USING` and `WITH CHECK` expression.
- Measure policy-sensitive queries under a representative authenticated app
  role and session with RLS applied. SQL Editor, owner, service-role, or other
  RLS-bypassing timings are not evidence of authenticated policy performance.

Forbidden:

- Do not treat wrapping a helper in `SELECT` as an optimization when any helper
  argument still varies per protected row.
- Do not remove or narrow an access branch to improve a query plan.
- Do not introduce `SECURITY DEFINER` as a performance workaround for an RLS
  predicate that can be expressed correctly and efficiently under invoker
  access.

Hard stop:

- If a query is fast with RLS bypassed and slow as an authenticated caller,
  inspect the applicable policy predicates and their referenced policies,
  privileges, indexes, and execution plan before changing the RPC access mode.
- Do not ship an RLS performance rewrite without an explicit old-versus-new
  access comparison and authenticated-role verification.


## Presets Before Arbitrary Values

Use Tailwind and design-system scale presets before arbitrary values.

- Prefer scale classes such as `max-w-lg`, `max-w-xl`, `w-48`, `gap-4`,
  `px-6`, and `py-4` when they fit the layout.
- Do not add arbitrary classes such as `max-w-[600px]`, `w-[37rem]`,
  `gap-[13px]`, or `p-[18px]` when a preset communicates the same intent.
- Keep existing arbitrary values only when the changed surface has a concrete
  layout requirement that the preset scale cannot express.
- If an arbitrary value is added or preserved in touched code, the work summary
  must be able to state why the preset scale is insufficient.

Hard stop:

- Arbitrary Tailwind values are not allowed as a default sizing or spacing
  habit. Use them only as a documented exception.

## Subsystem Rules

### API Routes And Data Contracts

- Verify table, column, relationship, enum, RPC, trigger, and policy names against `supabase/migrations/` before writing Supabase queries.
- Keep handlers thin: validate input, enforce auth/scope, call DB/RPC/service code, and map safe responses.
- For transactional business operations, API handlers must call a single DB RPC/function that owns validation, locking, writes, reconciliation, and final state transition. Do not perform multi-table business writes sequentially in a route handler.
- State transitions such as complete, approve, post, dispatch, receive, cancel, void, reconcile, submit, or close must be atomic when they update related records or totals.
- Existing non-transactional multi-step flows must not be extended. When touched for related work, migrate them to a transactional DB-owned operation before adding behavior.
- Keep response shapes stable. Check all hooks, services, and callers before changing wrappers or field names.
- The shared `apiClient` returns parsed JSON; avoid unverified double-unwrapping.

### Hooks

- Hooks own data fetching, mutations, cache invalidation, typed state, and typed error propagation.
- Hooks should not hardcode UI toasts, banners, dialogs, or presentation side effects by default.
- Pages and components should decide how mutation success/error states are shown.
- Hooks and screens must not orchestrate dependent mutation chains for one business operation. Use one mutation endpoint for the operation and let the server/DB transaction own the sequence.

### Mutation Cache Consistency

- Before adding or changing a mutation, trace every query family that reads the affected records
  or derived totals across modules. Inspect actual query keys and consumers; do not assume that
  refreshing the initiating screen or a similarly named query refreshes related views.
- On success, invalidate or update all affected query families, including lists, trees, selected
  details, summaries, stock-aware selectors, dashboards, and reports where their data changes.
  Cover source and destination entities and parent aggregates. Active queries must refresh and
  inactive cached queries must be marked stale so returning to a view loads current data.
- When adding a new query family over mutable data, update the relevant existing mutation
  invalidation paths in the same change. Prefer shared query-key constants or factories when
  available, and keep invalidation scoped to affected data rather than clearing the entire cache.
- For stock moves, explicitly check item Locations and warehouse Locations list, tree, and detail
  quantities for both source and destination, including ancestor totals. A correct database write
  alone does not establish that the user-facing workflow is complete.
- Add focused regression coverage for changed invalidation behavior using primed caches: verify
  active affected queries refetch, inactive affected queries become stale, and unrelated queries
  remain untouched. Verify the affected view updates without a browser reload; do not rely on
  default stale times, window focus, polling, or navigation to conceal missing invalidation.

### Dashboard Pages

- Render a stable dashboard shell first: breadcrumb, page header, toolbar/filter row, then content region.
- Do not replace normal dashboard pages with blank screens or full-page spinners during data fetches.
- Skeleton only dynamic regions and keep loading, empty, error, and loaded states in the same shell footprint.
- Render status values as readable text with corresponding semantic color, not as badges. Badges may
  be used for counts, categories, tags, or non-status labels, but not for workflow/status values.
- Visible row actions like `Edit`, `View`, or `Open` should include text labels. Put destructive and secondary actions in a kebab dropdown.

### Components And I18n

- Use PascalCase for components and camelCase for functions and variables.
- Do not introduce hardcoded user-facing strings when they should be translated.
- Use `next-intl` with `src/lib/i18n/translations.ts` as the source of truth.
- Keep `en` and `zh` translation keys in parity. Do not use inline locale conditionals, local translation maps, dynamic generated keys, or placeholder keys.

### File Naming

- File names must state the file's actual primary responsibility using established domain terminology. Do not use vague, partial, decorative, or unrelated names.
- A React component file must use PascalCase and match its primary named export exactly, for example `NotificationContent.tsx` exporting `NotificationContent`.
- Hook files must use the `useX.ts` or `useX.tsx` convention and match the exported hook. Service, helper, schema, type, and utility files must use a specific domain-oriented name consistent with neighboring files.
- Framework-reserved names such as `page.tsx`, `layout.tsx`, `loading.tsx`, and `route.ts` are the only acceptable generic file names.
- When a file's primary responsibility changes, rename the file, its primary export, and every import in the same change. Never retain a stale or misleading name for compatibility or convenience.
- Treat misleading file names as correctness defects during implementation and review.

### Implementation Efficiency

- Balance simplicity and efficiency. Choose the least complex design that provides acceptable performance, bounded resource use, and clear scaling behavior for the expected workload.
- Evaluate database work, algorithmic complexity, memory use, network payloads and request counts, client rendering, cache behavior, and expected data volume for every implementation.
- Prefer bounded queries, set-based database operations, batching, deduplication, suitable indexes, incremental recomputation, and reuse of already-fetched data on hot or potentially large paths.
- Do not introduce row-by-row database work, repeated full-scope scans, unbounded reads, duplicate requests, unnecessary rerenders, or synchronous work proportional to unrelated company data when a scoped design is practical.
- Keep optimization proportional to expected scale and execution frequency. Do not add speculative complexity when the simpler design has no meaningful efficiency cost, and do not choose a simplistic design that creates a predictable bottleneck.
- Before implementing a design that knowingly sacrifices simplicity or efficiency, explain the alternatives, the exact tradeoff, the expected operational impact, and why another requirement justifies the sacrifice. Obtain user approval before proceeding.
- Validate performance-sensitive changes with the narrowest reliable evidence available, such as query plans, bounded-row checks, invocation counts, payload sizes, timings, or focused bulk scenarios.
- Treat undisclosed or unjustified efficiency regressions as correctness defects during implementation and review.

### Supabase Migrations

- Search the full migration chain before changing any database object.
- Identify the latest effective definition; later `ALTER`, corrective migrations, and `CREATE OR REPLACE FUNCTION` migrations can supersede earlier definitions.
- Do not patch outdated migrations when newer migrations define current behavior.
- Do not create same-session corrective migrations for mistakes in a migration that is still local/unfinalized. Update the existing same-session migration file directly so the final migration chain contains the intended schema/function definition once, without wrapper, replacement, or repair-only migrations. If such a corrective migration was already created in the same session, fold its changes back into the original migration, delete the corrective migration, and repair local migration history if it was applied locally.
- Do not insert, update, or delete dev/demo seed data in migration scripts. Anything related to seeding data belongs in `supabase/seed.sql`; migrations may define schema, RLS, RPCs, triggers, indexes, and production-safe backfills only.
- New decimal quantity, amount, rate, and conversion fields must use scale 2, for example `numeric(20,2)`. Do not introduce scale 4 numeric fields unless the user explicitly overrides this rule for a specific field.
- Regenerate `src/types/database.types.ts` when schema changes are applied locally.
- Generated document/control codes must be database-owned with the shared generator plus `BEFORE INSERT` trigger pattern. Application inserts must omit generated code columns.
- Transactional RPCs/functions must lock the primary workflow row with `FOR UPDATE`, validate current status and ownership/scope inputs, apply all related writes, reconcile denormalized totals, and update the final status inside the same function.
- Transactional RPC validation must be tested with both a successful path and a forced failure after an earlier write would have occurred, proving rollback leaves no partial database changes.
- Keep non-critical side effects outside the transaction unless they are data-integrity records. If side effects run post-commit, failures must be logged and must not change the committed workflow state.

## Skill Routing

Use the relevant skill when a task matches one of these triggers:

- API routes, Supabase queries, hooks, services, or DB-backed data contracts: `supabase-api-safety`.
- Known mutation/RPC business failures, generic form/dialog/toast errors, safe error codes, HTTP
  status mappings, and actionable translated recovery guidance: `actionable-mutation-errors`.
- Hook/API/function return shapes, `apiClient` wrapping, React Query return values, or callback parameter types: `typescript-contract-verification`.
- SQL migrations, RLS policies, RPCs, triggers, indexes, generated DB types, or schema behavior: `supabase-migration-chain`.
- Generated document/control codes: `database-code-generation`.
- Create/update payload contracts, insert-only fields, redacted values, or PATCH semantics: `mutation-contract-safety`.
- Lists, reports, dashboards, search, sorting, filtering, pagination, selects, comboboxes, or autocomplete: `scalable-list-api`.
- Every app report implementation or review: [report-implementation-workflow](.codex/skills/report-implementation-workflow/SKILL.md).
  For PDF previews or exports, also use [continuous-report-pdf](.codex/skills/continuous-report-pdf/SKILL.md).
- Dashboard page shells, tables, widgets, loading states, empty states, or row actions: `dashboard-page-shell`.
- User-facing UI text, validation messages, toasts, dialogs, empty/loading/error copy, or translation migration: `i18n-translation-workflow`.
- Field/widget/section/operation permissions, redaction, RLS permission behavior, or permission settings UI: `granular-permissions-rollout`.
- Documentation impact checks after implementation tasks: `project-docs-sync`.
- Post-change validation or regression checking: `consistency-regression-checker`.
- Release safety review: `release-readiness-checker`.
- Security review or vulnerability assessment: `security-vulnerability-checker`.

## Review Standards

When reviewing changes, explicitly check:

- Completeness: the change fully satisfies the requested workflow, edge cases, and expected user paths.
- Correctness: the implementation matches the intended data model, API contracts, UI behavior, and business rules.
- Repo-rule compliance: the change follows this `AGENTS.md`, relevant skills, i18n, API, migration, permission, and transaction rules.
- Maintainability and spaghetti-code risks: flag tangled control flow or state, mixed responsibilities,
  oversized components or functions, duplicated business logic, excessive coupling, unclear
  abstractions, misleading names, mutation chains, and code that is unnecessarily difficult to test
  or modify. Report only concrete, actionable findings with file locations and severity.
- Dead code removal: obsolete code, unused imports, redundant migrations, stale helpers, and unreachable branches introduced or made obsolete by the change are removed.
- Breaking changes and regressions: the change does not break existing workflows, API contracts, schema expectations, permissions, localization, pagination/filtering, or previously supported behavior unless explicitly requested and documented.

### Review Findings Require UI Reproduction

- Before reporting a candidate as a confirmed review finding, reproduce it in the running application
  through a supported UI workflow. Use `browser_tester` with the affected role, permissions,
  business unit, and representative data as applicable.
- Record the page, actions, and expected and actual results in the finding. Use code inspection,
  API calls, SQL, and automated tests to trace the cause and support the browser evidence.
- If the behavior cannot be reached through the UI, cannot be reproduced, or cannot be verified
  because the browser, account, or test data is unavailable, leave it out of confirmed findings and
  inline comments. Record the specific verification gap in the review summary if it matters to scope.

### Review Response Format

- Use normal Markdown. Open with the number of reproduced findings, or state directly that no
  actionable issues were reproduced. Present findings in severity order.
- Give each finding a short heading that names the affected behavior. Add a priority label when it
  helps convey impact. For feedback on a changed line, add one `::code-comment{...}` directive at the
  narrowest relevant location. Explain the cause and suggested fix in that comment. Link the
  applicable instruction at its supporting line when it materially informs the finding.
- Give numbered steps that another person can follow in the running app. Include the actual page,
  controls, inputs, and any required role, business unit, or test data. Follow the steps with the
  expected behavior and the exact observed result. State how a persisted result was checked when
  the UI action writes a value that the screen does not display.
- Close with a short validation summary. Include the outcome of requested retests, checks run and
  their results, material verification gaps and their reasons, and documentation status.

## Testing And Verification

There is no formal test runner configured in `package.json` yet. When adding one, use Jest with `next/jest`, React Testing Library, and MSW. Until then, use the narrowest reliable post-flight command for the changed surface, such as `npm run lint`, `npm run build`, a targeted migration validation, or an existing ad-hoc script.

Every code change must consider test impact. If the correct test cannot be added because the harness does not exist, state the missing coverage in the final response.

## Documentation Sync

After every implementation task, check whether changes affect `docs/kb` or `docs/guides`. Use `project-docs-sync` for this post-flight check.

Update relevant docs when the task changes:

- User-visible module behavior.
- Workflows or business rules.
- API request/response contracts.
- Database schema, RLS, permissions, RPCs, triggers, generated document/control codes, or redaction behavior.
- Configuration, setup, operational guidance, architecture, reports, dashboards, lists, selects, or pagination behavior.

Do not update docs for purely internal refactors with no behavior, contract, workflow, or operational impact.

Final responses must state:

- Documentation checked.
- Documentation updated, or why no update was needed.
- Missing documentation coverage discovered, if any.

## Conflict Resolution

- This root `AGENTS.md` is the single repo instruction file.
- Skills provide procedures; this root file provides routing and constraints.
- If instructions conflict, follow the more local and more current source, then surface the conflict clearly.
- Do not apply `node_modules/**/AGENTS.md` unless the task explicitly targets vendored source.

## Final Response Contract

At completion, report:

- Files changed, or that the task was read-only.
- Validation run and result.
- Validation skipped and why.
- Missing test coverage, if any.
- For DB/API work, schema or migration verification outcome.
- For UI work, translation impact.
- For list/select/report work, server-side filtering and pagination impact.
- For permission work, API and UI enforcement impact.
- Documentation checked and documentation updated, or why no update was needed.
