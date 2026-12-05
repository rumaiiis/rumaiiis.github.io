---
layout: post
title: "Ransomware Readiness Goes Beyond Backups"
date: 2026-12-03
categories: [security, risk-assessment]
tags: [ransomware, nist-csf, cis-controls, incident-response, backup]
---

Every ransomware readiness conversation starts with "do you have backups?" -- and usually stops there. Backups matter, but they're one category out of at least eight that determine whether an organization survives a ransomware incident without paying.

## The blind spots

I've seen environments with perfect backup coverage that still got hit hard. The problems were elsewhere:

- **Identity hygiene**: Service accounts with static passwords and no MFA. Domain admins with unconstrained delegation. Stale accounts from employees who left two years ago. Ransomware operators don't brute-force their way in -- they find the one overprivileged account that nobody monitors.

- **Network segmentation**: Flat networks where a compromised workstation can reach the backup server, the domain controller, and the file shares in one hop. If the attacker can touch your backup infrastructure from the same VLAN as the initial foothold, the backup story falls apart.

- **IR readiness**: Having an incident response plan is different from having a *tested* plan. I've worked cases where the IR plan existed as a 40-page PDF that nobody had opened since it was written. No tabletop exercises, no communication plan, no ransomware-specific playbook.

- **Recovery procedures**: Can you actually rebuild your critical systems? Not "do you have the data" but "do you have documented procedures, clean images, and a priority list for what comes back first?"

## Mapping to frameworks

Each of these maps to specific NIST CSF functions. Backups are Recover. Identity controls are Protect. IR plans are Respond. Network segmentation crosses Protect and Detect. A solid readiness assessment needs to cover all five CSF functions, not just one.

The same applies to CIS Controls -- backup validation maps to Control 11, but identity hygiene (Controls 5-6), network monitoring (Control 13), and IR (Control 17) are equally important.

## Scoring it

I built [ransomware-readiness-assessor](https://github.com/rumaiiis/ransomware-readiness-assessor) to formalize this. It runs 70 checks across 8 weighted categories:

```bash
# Run a demo assessment with synthetic answers
ransomware-readiness demo -o report.html

# Interactive assessment
ransomware-readiness assess --org "Your Org" -o readiness_report.html
```

Each check scores 0-3 (not implemented through implemented and validated). Categories are weighted by impact -- Backup & Recovery gets 25%, but Identity & Access, Endpoint Protection, and Network Segmentation each get 15%. The combined score maps to a maturity level from Critical to Strong.

The HTML report includes a radar chart showing category scores, a NIST CSF coverage heatmap, and a prioritized remediation roadmap. The roadmap orders fixes by risk reduction per effort, so the first items on the list are the ones that move the needle most.

## The takeaway

If your ransomware readiness assessment is just a backup check, you're measuring one dimension of a multi-dimensional problem. The question isn't whether you can restore data -- it's whether you can detect the intrusion early, contain it before it spreads, respond with a tested plan, and recover in the right order.
