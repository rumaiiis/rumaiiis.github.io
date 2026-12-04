---
title: "Measuring ATT&CK Coverage Gaps (and Actually Closing Them)"
date: 2026-12-03
layout: post
platform: "Blog"
writeup_type: "blog"
series: "Detection Engineering"
event_day: "Coverage"
permalink: "/blog/measuring-attack-coverage-gaps/"
tags:
  - mitre-attack
  - detection-engineering
  - siem
  - sentinel
  - coverage-analysis
---

# Measuring ATT&CK Coverage Gaps (and Actually Closing Them)

Every SOC I've worked with says they "use MITRE ATT&CK." Usually that means someone mapped a few detection rules to technique IDs in a spreadsheet 6 months ago and nobody has updated it since. The Navigator layer looks green, but when an actual intrusion uses T1021.002 (SMB/Windows Admin Shares), there's no alert because the rule was written for an older log format.

Coverage mapping is only useful if it's honest, current, and actionable. Here's how I approach it.

## The gap between rules and coverage

Having a Sigma rule tagged with T1003.001 doesn't mean you detect LSASS dumps. It means you have a rule that *could* detect LSASS dumps if:

- The right log source is ingested (Sysmon with ProcessAccess logging)
- The rule is deployed to your SIEM (not just sitting in a Git repo)
- The rule actually fires when the technique executes (tested, not assumed)
- The alert gets triaged and not buried in noise

Each of those steps can fail independently. I've seen environments with 200 Sigma rules where only 60 were actually deployed, and of those, 15 were broken because field names changed after a Sysmon config update.

## Start with what you actually have

Before mapping to ATT&CK, audit your deployed detection rules. Not the ones in your repo -- the ones running in production right now.

For Sentinel, that's pulling analytics rules from the workspace:

```python
rules = client.list_alert_rules(workspace_id)
deployed = []
for rule in rules:
    if rule.kind == "Scheduled" and rule.enabled:
        deployed.append({
            "name": rule.display_name,
            "query": rule.query,
            "tactics": rule.tactics or [],
            "techniques": rule.techniques or [],
        })
```

For Splunk, export your saved searches. For Elastic, pull detection rules from the Security API. The point is: start from the SIEM, not from your rule repo.

## Mapping techniques honestly

When I map a rule to an ATT&CK technique, I ask three questions:

1. **Does the rule detect the technique, or just a tool that uses the technique?** A rule for `mimikatz.exe` in the command line detects Mimikatz. It doesn't detect T1003.001 (OS Credential Dumping: LSASS Memory). An attacker using `comsvcs.dll` or a custom tool won't trigger it. That rule gets a "partial" tag, not full coverage.

2. **What log source does the rule depend on?** If the rule needs Sysmon EventID 10 (ProcessAccess) and your environment runs default Windows auditing, the rule is dead. I track log source dependencies alongside technique mappings so gaps in log ingestion are visible.

3. **Has the rule been tested against a sample?** If I can't point to a test event that made the rule fire, the coverage claim is unverified. I mark these "untested" in the coverage map.

This produces a coverage matrix with four states per technique:

| State | Meaning |
|-------|---------|
| **Covered** | Tested rule, correct log source ingested, fires on the technique |
| **Partial** | Rule exists but only catches specific tool variants |
| **Untested** | Rule exists, log source present, but never validated |
| **Gap** | No rule or missing log source |

## Prioritizing what to fix

You can't cover all 200+ ATT&CK techniques at once. Prioritize by threat relevance:

**Start with what threat actors actually use against your sector.** If you're in financial services, ransomware groups and banking trojans are your top concern. Map their known TTPs and check coverage against those first.

**Focus on post-compromise techniques.** Initial access techniques (phishing, exploiting public apps) are hard to detect reliably because they look like normal activity until context is added. Credential access, lateral movement, and execution techniques are where detection rules have higher fidelity.

**Check the "everyone assumes someone else covers it" techniques.** T1059.001 (PowerShell) is the classic. Everyone thinks they detect malicious PowerShell. Run an encoded download cradle in a lab and see if your rules actually fire. I've been surprised more than once.

For gap recommendations, I map each uncovered technique to the log sources that would enable detection:

```
T1021.002 (SMB/Windows Admin Shares)
  Required: Windows Security EventID 5140, 5145
  Connector: SecurityEvent or WindowsSecurityEvent table
  Priority: HIGH -- used in 73% of ransomware intrusions

T1053.005 (Scheduled Task)
  Required: Windows Security EventID 4698, 4699, 4702
  Connector: SecurityEvent table
  Priority: HIGH -- common persistence mechanism
```

This turns a red square on the ATT&CK heatmap into an action item with a specific log source to onboard.

## Tracking improvement

Coverage analysis is useless as a one-time exercise. The value comes from tracking changes over time.

I store coverage snapshots in SQLite -- technique ID, coverage state, timestamp, notes. After each rule deployment or log source change, take a new snapshot. Compare against previous snapshots to see:

- How many techniques moved from "gap" to "covered" this quarter
- Whether any previously-covered techniques regressed (log source removed, rule disabled)
- Which tactics improved and which are stuck

```bash
# Take a snapshot
coverage-dashboard analyze --snapshot

# Compare two snapshots
coverage-dashboard analyze --compare snap_001,snap_005

# Show trends over last 6 months
coverage-dashboard analyze --trends
```

The trend data is what makes this presentable to management. "We improved ATT&CK coverage from 34% to 52% over Q3, with the biggest gains in credential access (+6 techniques) and lateral movement (+4 techniques)" is a concrete metric. "We wrote some new detection rules" is not.

## Lessons from doing this in production

**Coverage percentages are misleading without context.** 50% ATT&CK coverage sounds bad, but if you cover the 50% that matters for your threat landscape, you're in a strong position. I always pair the percentage with a "priority coverage" number that only counts techniques relevant to your top 5 threat actors.

**Log source gaps are bigger blockers than rule gaps.** In every environment I've audited, the primary reason for coverage gaps wasn't "nobody wrote a rule" -- it was "we don't ingest the right logs." DNS query logs, process creation with command lines, authentication events from cloud identity providers. Fix log ingestion first, then write rules.

**Automated testing catches regression.** A rule that worked in January can break silently by March. Running detection tests on a schedule (I use the same approach as [detection-as-code](https://github.com/rumaiiis/detection-as-code)) catches these before they matter.

The coverage dashboard tool is at [sentinel-coverage-dashboard](https://github.com/rumaiiis/sentinel-coverage-dashboard). It handles Sentinel-specific analytics rule extraction and ATT&CK mapping, but the approach works for any SIEM.

---

*Rumais PP -- Detection Engineer*
