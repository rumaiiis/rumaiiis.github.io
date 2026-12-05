---
layout: post
title: "Active Directory Security Audit Checklist"
date: 2026-12-01
categories: [security, active-directory]
tags: [active-directory, ldap, kerberos, security-audit]
---

Most AD environments I audit have the same handful of issues. Kerberoastable service accounts, unconstrained delegation left on machines nobody remembers, stale accounts that haven't logged in for years. These are well-known attack paths, but they persist because nobody checks systematically.

Here's the checklist I work from.

## Kerberos configuration

Service accounts with SPNs set and weak passwords are the easiest wins for attackers. Run a query for all accounts with `servicePrincipalName` set, then check whether they use AES encryption types or are still on RC4. Accounts set to "Do not require Kerberos preauthentication" are AS-REP roastable -- that flag should almost never be enabled.

```bash
ad-auditor demo -o report.html
# Check the Kerberos section for SPNs, encryption types, and preauth settings
```

## Delegation

Unconstrained delegation on a computer means any user authenticating to it forwards their TGT. That's a lateral movement goldmine. Constrained delegation is safer but still needs review -- check what services are targeted. Resource-based constrained delegation (RBCD) misconfigs can allow an attacker to impersonate any user to a target service.

## Stale objects

Accounts inactive for 90+ days, computers that haven't updated their machine password, groups with zero members, disabled accounts still in privileged groups. All of these expand the attack surface for no operational benefit. I flag anything inactive over 90 days and recommend disabling accounts at 60.

## Dangerous ACLs

GenericAll, WriteDACL, WriteOwner, ForceChangePassword -- these permissions on user or group objects can be chained into full domain compromise. The tricky part is that they're often nested through group membership. You need to recursively resolve group memberships to find effective permissions.

## AD CS certificates

This is the category most orgs miss entirely. Certificate template misconfigs (ESC1 through ESC8) can allow any domain user to escalate to Domain Admin. The common ones: templates with `CT_FLAG_ENROLLEE_SUPPLIES_SUBJECT` that allow the requester to specify any SAN, combined with client authentication EKU.

## Password policy

Fine-grained password policies are available but rarely used. Most environments have a single domain-level policy. Check minimum length (should be 14+), history depth, lockout thresholds, and whether any accounts are set to "Password never expires."

## Putting it together

Running these checks manually with LDAP queries works but takes hours. I built [ad-security-auditor](https://github.com/rumaiiis/ad-security-auditor) to run all 50+ checks in one pass and produce a scored report with remediation steps. It maps every finding to CIS AD Benchmark controls and MITRE ATT&CK techniques.

```bash
# Real AD audit
ad-auditor audit --server dc01.corp.test --domain corp.test -o report.html

# Demo with synthetic data showing common misconfigs
ad-auditor demo -o demo_report.html
```

The demo mode generates a synthetic AD environment with realistic misconfigs -- 3 Kerberoastable accounts, unconstrained delegation, stale objects, shadow admins, and an ESC1-vulnerable certificate template. Useful for demonstrating what the tool catches without needing a live environment.

The goal isn't to find everything in one scan. It's to make the checks repeatable so you catch drift over time.
