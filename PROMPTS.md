# Prompts for zopdev MCP

Copy any prompt into your AI assistant after you [connect zopdev](README.md#get-started).
Prompts marked ✏️ make a change. They work only if your organisation allows changes.

## Find waste

- Which non-production databases ran all weekend?
- List idle resources that cost more than $100 a month.
- Which resources have no owner tag?
- Show unattached disks and old snapshots, with their monthly cost.

## Understand spend

- What is our cloud spend this month, by provider?
- What is our Azure spend this month, by service?
- Which team spent the most last month, and on what?
- Why did our AWS cost go up this week?

## Save money

- Show savings over $500 a month that we can apply without stopping anything.
- Which recommendations save the most money, and what evidence supports them?
- ✏️ Mark the top three recommendations as accepted.

## Schedules

- Which resources are on a start and stop schedule?
- How much did our schedules save last month?
- ✏️ Stop the staging environment every night at 8 pm and start it at 8 am on weekdays.

## Budgets

- Which budgets are close to their limit this month?
- ✏️ Create a $5,000 monthly budget for the data team.

## Kubernetes and deploys

- Which Kubernetes namespaces cost the most?
- Show the last five deploys of the payments service and their status.
- Why did the last deploy of the payments service fail?
- ✏️ Roll back the payments service in staging to the previous version.

## AI spend

- How much did we spend on LLMs this month, by model?
- Which team uses the most AI tokens?

## Governance

- Which resources break our tagging policy?
- Who changed our schedules this week? Use the audit log.
- What are my zopdev permissions?
