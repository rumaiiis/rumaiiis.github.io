---
layout: post
title: "Structured Threat Hunting with ATT&CK Mapping"
date: 2026-12-02
categories: [security, threat-hunting]
tags: [threat-hunting, mitre-attack, kql, splunk]
---

Ad-hoc threat hunting is better than no hunting. But it's hard to measure, hard to reproduce, and easy to lose track of what you've already looked for. Structured hunting fixes that by treating each hunt as a tracked investigation with a hypothesis, evidence, and an outcome.

## Start with a hypothesis

A good hunt hypothesis is specific and falsifiable. "There might be something bad" is not a hypothesis. "An adversary is using scheduled tasks for persistence on domain-joined workstations" is one -- you can look for it, and you can determine whether the evidence supports it or not.

The best hypotheses come from your detection gaps. If your SIEM rules don't cover T1053.005 (Scheduled Task), that's a technique an attacker could use without triggering an alert. That gap becomes your hunt hypothesis.

```bash
# Generate hypotheses from ATT&CK coverage gaps
threat-hunt suggest --coverage-file coverage.json
```

## Generate the right queries

Once you have a hypothesis, you need queries for your SIEM. Writing KQL or SPL from scratch every time is slow. Pre-built query templates mapped to ATT&CK techniques speed this up significantly.

```bash
# Start a new hunt
threat-hunt new --hypothesis "RDP lateral movement from non-admin workstations" \
  --tactic lateral-movement

# Generate KQL queries for the hunt
threat-hunt queries --hunt-id 1 --format kql
```

For the RDP lateral movement example, the generated KQL might look for:

```
SecurityEvent
| where EventID == 4624 and LogonType == 10
| where TargetUserName !in ("admin", "svc_")
| summarize count() by SourceIP = IpAddress, TargetHost = Computer
| where count_ > 3
```

The same hypothesis also generates SPL and Sigma equivalents so you're not locked to one SIEM.

## Collect and tag evidence

Everything you find during a hunt -- log entries, screenshots, packet captures -- gets tagged and timestamped as evidence linked to the hunt. This creates an audit trail and makes the final report straightforward to write.

```bash
# Add evidence to the hunt
threat-hunt evidence --hunt-id 1 --file rdp_anomalies.csv --tag "rdp-lateral"
```

## Close with an outcome

Every hunt ends with one of three outcomes: confirmed (found adversary activity), refuted (hypothesis doesn't hold), or inconclusive (not enough data to determine). Each outcome feeds back into your detection engineering -- a confirmed hunt becomes a new detection rule, a refuted hunt validates existing coverage, and an inconclusive hunt identifies a telemetry gap.

```bash
# Close the hunt and generate report
threat-hunt close --hunt-id 1 --outcome confirmed --findings 3
threat-hunt report --hunt-id 1 -o hunt_report.html
```

## The feedback loop

The real value is the loop: detection gaps produce hunt hypotheses, hunts produce findings, findings become detection rules, and the new rules close the gaps. Each cycle makes your coverage stronger.

I built [threat-hunting-workbench](https://github.com/rumaiiis/threat-hunting-workbench) to manage this workflow -- 30 pre-built hypothesis templates, KQL/SPL/Sigma query generation, evidence collection with timelines, SQLite persistence, and HTML hunt reports. The demo mode walks through a complete hunt lifecycle with synthetic data so you can see the full flow without a live SIEM.
