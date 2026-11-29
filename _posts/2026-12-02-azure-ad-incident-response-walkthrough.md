---
title: "Azure AD Incident Response: Compromised Identity Walkthrough"
date: 2026-12-02
layout: post
platform: "Lab"
writeup_type: "seasonal"
series: "Investigation Walkthroughs"
event_day: "Case 2"
permalink: "/writeups/investigations/azure-ad-incident-response/"
tags:
  - dfir
  - azure-ad
  - entra-id
  - cloud-security
  - investigation
---

# Azure AD Incident Response: Compromised Identity Walkthrough

## Scenario

An Entra ID (formerly Azure AD) alert triggered for impossible travel on a Global Administrator account. The user reported they had not logged in from the flagged location. Investigation revealed an app consent phishing campaign that escalated to tenant-wide compromise.

## Environment

| Item | Detail |
|------|--------|
| Tenant ID | `a1b2c3d4-e5f6-7890-abcd-ef1234567890` |
| Compromised UPN | `j.mitchell@labcorp.test` |
| Alert source | Entra ID Protection -- impossible travel |
| Alert time | 2026-11-20 09:15 UTC |
| Legitimate location | Dubai, AE |
| Suspicious location | Amsterdam, NL |

## Sign-In Log Analysis

Starting with the Entra ID sign-in logs via KQL in Log Analytics:

```kql
SigninLogs
| where TimeGenerated between (datetime(2026-11-19) .. datetime(2026-11-21))
| where UserPrincipalName == "j.mitchell@labcorp.test"
| project TimeGenerated, AppDisplayName, IPAddress, Location,
          ResultType, ConditionalAccessStatus, AuthenticationRequirement
| sort by TimeGenerated asc
```

Results showed a clear pattern:

```text
2026-11-19 16:42  | Microsoft 365    | 198.51.100.20 | AE | 0 | success   | singleFactorAuth
2026-11-20 08:47  | Microsoft 365    | 203.0.113.91  | NL | 0 | success   | singleFactorAuth
2026-11-20 08:48  | Azure Portal     | 203.0.113.91  | NL | 0 | success   | singleFactorAuth
2026-11-20 08:52  | Microsoft Graph  | 203.0.113.91  | NL | 0 | success   | singleFactorAuth
2026-11-20 09:01  | My Apps          | 203.0.113.91  | NL | 0 | notApplied| singleFactorAuth
```

Red flags:
- All sign-ins from `203.0.113.91` succeeded with **single-factor auth** only
- Conditional access was either `success` (policy matched but allowed) or `notApplied`
- Rapid escalation from mail to Azure Portal to Graph API within 5 minutes

## Conditional Access Bypass

The tenant had a CA policy requiring MFA for admin roles. How did it get bypassed?

```kql
SigninLogs
| where UserPrincipalName == "j.mitchell@labcorp.test"
| where IPAddress == "203.0.113.91"
| mv-expand ConditionalAccessPolicies
| project TimeGenerated, 
          PolicyName = ConditionalAccessPolicies.displayName,
          Result = ConditionalAccessPolicies.result
```

```text
2026-11-20 08:47 | Require MFA for Admins    | notApplied
2026-11-20 08:47 | Block Legacy Auth          | notApplied
```

Both policies showed `notApplied`. Checking the policy configuration revealed it targeted the "Global Administrator" role specifically, but the user's initial sign-in was to a standard Microsoft 365 app before the role was active in that session. The attacker authenticated as a regular user first, then accessed admin resources within the same session token.

This is a gap [entra-posture-audit](https://github.com/rumaiiis/entra-posture-audit) checks for: CA policies scoped to admin roles only trigger when the sign-in context includes that role, not on every sign-in by users who hold the role.

## Token Theft Evidence

The attacker never needed the user's password directly. Looking at the authentication method:

```kql
SigninLogs
| where UserPrincipalName == "j.mitchell@labcorp.test"
| where IPAddress == "203.0.113.91"
| extend AuthMethod = tostring(AuthenticationDetails[0].authenticationMethod)
| project TimeGenerated, AuthMethod, TokenIssuerType
```

```text
2026-11-20 08:47 | previouslySatisfied | AzureAD
```

`previouslySatisfied` means a refresh token was used. The attacker stole a session/refresh token rather than credentials directly.

## App Consent Phishing

Backtracking to find the initial compromise vector:

```kql
AuditLogs
| where TimeGenerated between (datetime(2026-11-15) .. datetime(2026-11-20))
| where OperationName == "Consent to application"
| where InitiatedBy.user.userPrincipalName == "j.mitchell@labcorp.test"
| project TimeGenerated, 
          AppName = TargetResources[0].displayName,
          AppId = TargetResources[0].id,
          Permissions = AdditionalDetails
```

```text
2026-11-18 14:23 | DocuShare Pro       | f9e8d7c6-b5a4-3210-fedc-ba9876543210
                 | Permissions: Mail.Read, Mail.Send, Files.ReadWrite.All, User.Read
```

Three days before the compromise, the user consented to an app called "DocuShare Pro" with broad permissions:
- `Mail.Read` and `Mail.Send` -- read and send email as the user
- `Files.ReadWrite.All` -- access all files in OneDrive/SharePoint
- `User.Read` -- read user profile

This is classic app consent phishing. The app name mimics a legitimate document sharing service. The permissions gave the attacker persistent API access via the OAuth app, independent of the user's password.

## Privilege Escalation

With Graph API access via the malicious app, the attacker escalated:

```kql
AuditLogs
| where TimeGenerated between (datetime(2026-11-20 08:00) .. datetime(2026-11-20 10:00))
| where OperationName has_any ("Add member to role", "Add app role assignment",
         "Add service principal", "Update application")
| project TimeGenerated, OperationName, 
          Target = TargetResources[0].displayName,
          Actor = InitiatedBy.user.userPrincipalName
```

```text
08:53 | Add service principal            | DataSync-Internal
08:54 | Add app role assignment           | DataSync-Internal -> Application.ReadWrite.All
08:55 | Update application                | DataSync-Internal -> added key credential
08:58 | Add member to role                | DataSync-Internal -> Global Administrator
```

Attack chain:
1. Created a new app registration `DataSync-Internal`
2. Granted it `Application.ReadWrite.All` (ability to modify any app in the tenant)
3. Added a certificate/key credential for password-less auth
4. Assigned Global Admin role to the service principal

This service principal now had persistent Global Admin access independent of any user account.

## Service Principal Abuse

```kql
AADServicePrincipalSignInLogs
| where TimeGenerated > datetime(2026-11-20 09:00)
| where ServicePrincipalName == "DataSync-Internal"
| project TimeGenerated, IPAddress, ResourceDisplayName
```

```text
09:05 | 203.0.113.91 | Microsoft Graph
09:06 | 203.0.113.91 | Microsoft Graph
09:12 | 203.0.113.91 | Microsoft Graph
09:15 | 203.0.113.91 | Microsoft Graph
```

The malicious service principal was actively querying Graph API. At this point the attacker had a backdoor that would survive password resets and MFA enrollment.

## Indicators of Compromise

```text
# Network
203.0.113.91       -- attacker IP (Amsterdam, NL)

# Entra ID Objects
f9e8d7c6-b5a4-3210-fedc-ba9876543210  -- "DocuShare Pro" malicious app
DataSync-Internal                       -- rogue service principal (created by attacker)

# Permissions Abused
Mail.Read, Mail.Send, Files.ReadWrite.All   -- via consent phishing app
Application.ReadWrite.All                    -- via rogue service principal
```

## Containment and Remediation

1. **Revoke sessions** -- revoked all refresh tokens for `j.mitchell@labcorp.test`
2. **Delete malicious apps** -- removed `DocuShare Pro` consent and `DataSync-Internal` app registration + service principal
3. **Reset credentials** -- password reset + re-enrollment of MFA
4. **Block attacker IP** -- added `203.0.113.91` to named locations block list in CA
5. **Audit all app consents** -- reviewed tenant-wide app registrations for other suspicious grants
6. **CA policy fix** -- changed MFA policy to target all sign-ins by admin role holders, not just admin-context sign-ins

## Detection Gaps Identified

| Gap | Fix |
|-----|-----|
| CA policy only applied during admin-context sign-ins | Require MFA for all sign-ins by users with admin roles |
| No monitoring on app consent events | Add alert rule for `Consent to application` with broad scopes |
| No alert on service principal creation by non-admin apps | Monitor `Add service principal` operations |
| Refresh token theft not detected | Enable token protection (preview) or continuous access evaluation |

These are checks that [entra-posture-audit](https://github.com/rumaiiis/entra-posture-audit) validates: conditional access coverage gaps, overpermissioned app registrations, and service principal monitoring blind spots.

## Lessons

- App consent phishing bypasses MFA entirely. Users clicking "Approve" on an OAuth consent screen grants persistent API access without credentials.
- Service principal creation is a high-value audit event. Any non-admin user creating app registrations with admin-level permissions should trigger an alert.
- Conditional access policies scoped to "admin role context" have a known gap. Attackers authenticate as a regular user first, then escalate within the session.
- Token-based attacks (refresh token theft, consent phishing) are becoming more common than credential-based attacks in cloud environments.
