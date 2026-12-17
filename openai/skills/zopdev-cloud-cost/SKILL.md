---
name: zopdev-cloud-cost
description: Answer questions about cloud cost, waste, budgets, tagging and deploys on AWS, Azure and GCP with the zopdev tools. Use when the user asks what their cloud spend is, where money is wasted, which recommendations to apply, whether budgets or tagging policies are met, or what changed in their zopdev organisation.
---

# zopdev cloud cost and governance

Use the zopdev tools to answer from the user's own zopdev organisation. Do not guess figures.

## Before the first answer

1. Call `list_organisations`. Every other tool needs an `org_id`.
2. If the user has more than one organisation, ask which one, unless the question names it.
3. If a tool says MCP is not enabled for the organisation, tell the user that an admin must turn it on in zopdev under Settings > Organisation > MCP Server. Do not retry.

## Answering

- Spend: use the cost tools (for example `get_cost_overview`, `get_cost_trends`). Say the period and the currency the tool returns.
- Waste and savings: use `get_recommendations`. Give the monthly saving and the evidence the tool returns for each one.
- Budgets: use `list_budgets` and `get_budget_spend`. A cloud budget only sends alerts. It never stops or limits a resource. The organisation AI budget (`set_ai_org_budget`) is different: it is a hard limit, and AI calls are refused once it is reached.
- Tagging: use `list_tagging_violations`.
- Keep amounts exactly as returned. Do not add up figures in different currencies.

## Changes

- Reading never changes anything. Change something only when the user asks for that change.
- Before a change, say what will change, on which resource, and ask the user to confirm.
- If a write is refused because of the organisation's write level, the user's role or the connection's permissions, explain which one and stop. Do not look for another tool that does the same change.
- zopdev has no tool made to show stored cloud credentials or Kubernetes Secret values. Some tools can return sensitive data: shell commands return raw output and Kubernetes details include plain environment values. Basic auth passwords are never returned: they are shown only in the zopdev console. Do not ask the user to paste keys or passwords into the chat.
