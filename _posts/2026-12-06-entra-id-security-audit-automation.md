---
title: "Entra ID Security Audit Automation"
date: 2026-12-06
layout: post
platform: "Blog"
writeup_type: "blog"
series: "Cloud Security"
event_day: "Identity Audit"
permalink: "/blog/entra-id-security-audit-automation/"
tags:
  - entra-id
  - azure-ad
  - identity
  - compliance
  - graph-api
---

# Entra ID Security Audit Automation

Manual Entra ID security reviews take days. You open the Azure portal, click through Conditional Access policies one at a time, check MFA registration status per user, review app registrations for overprivileged permissions, and hope you do not miss anything. Then you do it again next quarter.

I built [entra-posture-audit](https://github.com/rumaiiis/entra-posture-audit) to automate this. Read-only Graph API queries, structured check categories, compliance mapping to CIS M365 Benchmark, ISO 27001, and NIST CSF 2.0, with HTML report output.

## Why automate Entra ID audits

Three reasons:

1. **Consistency.** A checklist in a spreadsheet drifts. Different analysts check different things. Automated checks run the same way every time.
2. **Coverage.** The Microsoft 365 admin portal makes it easy to miss things. Stale guest accounts, app permissions granted months ago, Conditional Access policies with broad exclusions. Automated queries surface everything.
3. **Frequency.** If audits are painful, they happen quarterly at best. If they run in minutes, you can run them weekly and catch configuration drift before it becomes a finding.

## Graph API for security auditing

Microsoft Graph is the unified API for Microsoft 365 and Entra ID. The audit tool uses these endpoints:

| Endpoint | Purpose |
|----------|---------|
| `/users` | User enumeration, MFA registration status |
| `/identity/conditionalAccess/policies` | Conditional Access policy review |
| `/directoryRoles` and `/roleManagement` | Privileged role assignments |
| `/applications` and `/servicePrincipals` | App registrations and permissions |
| `/groups` | Group membership and nesting |

All queries are read-only. The tool needs `Directory.Read.All`, `Policy.Read.All`, and `Application.Read.All` permissions. No write operations, no destructive actions.

Authentication uses the standard MSAL flow. For automated runs, a service principal with certificate authentication works best. For interactive use, device code flow or browser-based auth.

## Check categories

The audit covers five areas, each with multiple specific checks.

### MFA and authentication

MFA is the single highest-impact security control for identity protection. The checks:

- **MFA registration completeness** -- what percentage of users have registered at least one MFA method
- **MFA method distribution** -- how many use app-based (strong) vs. SMS (weaker)
- **Legacy authentication** -- are protocols like POP3, IMAP, and SMTP still allowed
- **Password policies** -- expiration settings, complexity requirements, banned password lists

A common finding: MFA is "enabled" but 15% of users never completed registration, so they fall back to password-only authentication. The tool flags this gap.

### Conditional Access policies

Conditional Access is the enforcement layer. The checks look for:

- **Coverage gaps** -- are all users covered by at least one policy, or do exclusion groups create holes
- **Platform coverage** -- policies that require MFA on Windows but not on mobile
- **Location gaps** -- trusted locations configured too broadly (entire country-level IP ranges)
- **Legacy auth blocks** -- is there a policy explicitly blocking legacy authentication protocols
- **Session controls** -- sign-in frequency, persistent browser sessions

```python
def check_ca_coverage(policies: list[dict], users: list[dict]) -> Finding:
    excluded_users = set()
    for policy in policies:
        if policy["state"] != "enabled":
            continue
        conditions = policy.get("conditions", {})
        excludes = conditions.get("users", {}).get("excludeUsers", [])
        excluded_users.update(excludes)
    
    if excluded_users:
        return Finding(
            severity="high",
            title="Users excluded from all CA policies",
            detail=f"{len(excluded_users)} user(s) excluded",
        )
```

### Privileged role assignments

The highest-risk area. Checks include:

- **Global Administrator count** -- more than 4 is a finding, more than 8 is critical
- **Permanent vs. eligible assignments** -- PIM (Privileged Identity Management) eligible assignments are safer than permanent
- **Role assignment to groups vs. individuals** -- group-based assignment is auditable, individual assignment drifts
- **Break-glass account configuration** -- at least 2 emergency access accounts, excluded from CA policies, cloud-only
- **Stale privileged accounts** -- accounts with admin roles that have not signed in for 90+ days

### Application permissions

App registrations in Entra ID can accumulate dangerous permissions over time:

- **Application vs. delegated permissions** -- application permissions (no user context) with `Mail.ReadWrite` or `Files.ReadWrite.All` are high risk
- **Unverified publishers** -- apps from unverified publishers with broad permissions
- **Expired credentials** -- app registrations with expired secrets or certificates (may indicate abandoned apps)
- **Admin consent grants** -- tenant-wide admin consent for third-party apps

A typical finding: a third-party integration app was granted `Directory.ReadWrite.All` during setup two years ago. Nobody revoked it after the integration was decommissioned. The app credentials are still valid.

### Guest access

External collaboration through guest accounts needs boundaries:

- **Guest count and ratio** -- if guests outnumber members, the tenant boundary is effectively meaningless
- **Stale guests** -- accounts that have not signed in for 180+ days
- **Guest permissions** -- default guest access level (restricted vs. same as members)
- **External collaboration settings** -- who can invite guests, which domains are allowed/blocked

## Compliance mapping

Each check maps to one or more compliance framework controls:

| Check | CIS M365 | ISO 27001 | NIST CSF 2.0 |
|-------|----------|-----------|---------------|
| MFA registration | 1.1.1 | A.8.5 | PR.AA-03 |
| Legacy auth blocked | 1.1.3 | A.8.5 | PR.AA-01 |
| Global admin count | 1.1.6 | A.8.2 | PR.AA-05 |
| CA policy coverage | 1.1.9 | A.8.5 | PR.AA-03 |
| App permission review | 1.3.1 | A.8.9 | PR.AA-06 |

This mapping is not decorative. When presenting findings to compliance teams, referencing specific control IDs turns a vague "you should fix this" into a concrete "this fails CIS 1.1.6 and will appear in your next ISO audit."

## Report generation

The tool generates an HTML report with:

- **Executive summary** -- pass/fail/warning counts, overall posture score
- **Category breakdown** -- each check area with its findings
- **Finding detail** -- severity, description, affected objects, remediation steps
- **Compliance matrix** -- which framework controls pass and which fail

The report uses a dark theme consistent with other tools in the portfolio. Findings are sorted by severity (critical, high, medium, low) within each category.

## Mock mode

For demonstration and testing, the tool includes a mock mode that generates synthetic Entra ID data:

- 50 users with varied MFA registration states
- 5 Conditional Access policies with different configurations
- 12 role assignments across 6 directory roles
- 8 app registrations with various permission levels
- 10 guest accounts with different activity patterns

This lets you run the full audit pipeline without connecting to a real tenant. Useful for CI testing and for evaluating the tool before granting it API access.

## Running the audit

```bash
# Interactive authentication
entra-audit run --auth interactive

# Service principal with certificate
entra-audit run --auth certificate \
  --tenant-id 00000000-0000-0000-0000-000000000000 \
  --client-id 11111111-1111-1111-1111-111111111111 \
  --cert-path ./cert.pem

# Mock mode for demo
entra-audit run --mock -o ./output
```

Output is an HTML report plus a JSON findings file for integration with ticketing systems or SOAR platforms.

## Practical patterns

A few patterns that apply to any identity audit automation:

**Paginate everything.** Graph API responses are paginated. A tenant with 10,000 users will not return all of them in one call. Always follow `@odata.nextLink` until exhausted.

**Rate limit gracefully.** Graph API enforces per-app and per-tenant throttling. Implement exponential backoff and batch requests where possible (the `$batch` endpoint supports up to 20 requests per batch).

**Cache expensive queries.** User enumeration and role assignment queries are slow on large tenants. Cache results for the duration of a single audit run so that multiple checks can reference the same data without redundant API calls.

Source: [entra-posture-audit](https://github.com/rumaiiis/entra-posture-audit)
