---
title: "Purple Team Attack Simulation with Playbooks"
date: 2026-12-08
layout: post
platform: "Blog"
writeup_type: "blog"
series: "Purple Team"
event_day: "Simulation"
permalink: "/blog/purple-team-attack-simulation-playbooks/"
tags:
  - purple-team
  - attack-simulation
  - mitre-attack
  - detection-engineering
  - adversary-emulation
---

# Purple Team Attack Simulation with Playbooks

Running a purple team exercise where someone clicks through ATT&CK Navigator and manually checks "did the SIEM alert?" is tedious and unreliable. The person running the test forgets a step, skips cleanup, or records results inconsistently. Next quarter, you repeat the exercise and can't compare results because the methodology drifted.

I wanted a repeatable way to run attack chains against lab hosts, record exactly what happened at each step, and measure whether detections actually triggered. So I built an agent-based simulation framework that executes MITRE ATT&CK technique sequences from YAML playbooks.

## The problem with manual purple teaming

Most purple team exercises I've participated in follow a pattern: the red side runs a technique, the blue side checks their SIEM, everyone writes notes in a spreadsheet. This works for a one-off engagement, but it falls apart when you try to track detection coverage over time.

The issues:
- **Inconsistent execution** -- different operators run techniques differently, so results aren't comparable between exercises
- **Missing cleanup** -- techniques that modify the host (registry keys, scheduled tasks, local accounts) don't always get reversed
- **Partial coverage** -- time pressure means you test 15 techniques instead of the 40 in your plan
- **No baseline** -- you can't measure improvement if the previous exercise was run differently

## Agent-based approach

The framework runs as two components: a server that orchestrates campaigns, and lightweight agents deployed to target hosts.

```
Server (Flask)                    Agent (Python)
  ├── Technique library             ├── Heartbeat loop
  ├── Campaign engine               ├── Task executor
  ├── Agent manager                 ├── Evidence collector
  ├── Results collector             └── Cleanup handler (LIFO)
  └── HTML reporter
```

The server loads technique definitions from YAML and organizes them into playbooks. When you start a campaign, the server assigns techniques to registered agents based on their tags. Each agent pulls its assigned work, executes the atomic tests, collects evidence (command output, timestamps, success/failure), and reports back.

## Technique definitions

Each technique is a YAML file following the Atomic Red Team format:

```yaml
id: T1003.001
name: LSASS Memory Dump
tactic: credential_access
platform: windows
description: >
  Dump LSASS process memory to extract credentials.
  Common tools: procdump, comsvcs.dll, mimikatz.

atomic_tests:
  - name: Procdump LSASS dump
    command: procdump.exe -ma lsass.exe C:\temp\lsass.dmp
    cleanup: del C:\temp\lsass.dmp
    expected_logs:
      - source: Microsoft-Windows-Sysmon
        event_id: 10
        fields:
          TargetImage: "*lsass.exe"

sigma_rule: |
  title: LSASS Memory Dump via Procdump
  logsource:
    product: windows
    category: process_access
  detection:
    selection:
      TargetImage|endswith: '\lsass.exe'
      GrantedAccess|contains: '0x1F'
    condition: selection
  level: critical
```

The key detail is `expected_logs` -- it defines what the SIEM should see if the technique executed. After the campaign, the framework checks whether those log entries actually appeared. That's your detection coverage measurement.

## Playbooks

A playbook chains techniques into phases with configurable timing:

```yaml
name: initial_foothold
description: Discovery through persistence establishment
phases:
  - name: reconnaissance
    delay_seconds: 5
    techniques:
      - T1082     # System Info Discovery
      - T1087.001 # Local Account Discovery
      - T1018     # Remote System Discovery

  - name: credential_access
    delay_seconds: 10
    techniques:
      - T1003.001 # LSASS Memory Dump
      - T1558.003 # Kerberoasting

  - name: persistence
    delay_seconds: 5
    techniques:
      - T1547.001 # Registry Run Keys
      - T1053.005 # Scheduled Task
```

Phases execute in order. Within a phase, techniques run sequentially with the configured delay between them. The delay matters -- running all 7 techniques in 2 seconds doesn't look like a real intrusion and might trigger different detection logic than a spread-out attack chain.

## Demo mode

Everything runs in demo mode by default. No real commands execute. The agent generates synthetic output that looks like what would happen on a real host -- process lists, registry entries, scheduled task confirmations -- all with RFC 5737 addresses and `.test` domains.

This is important for two reasons: you can test the entire pipeline without touching production infrastructure, and you can demo the framework to stakeholders without anyone worrying about accidental damage.

```bash
# Start server in demo mode
attack-sim-server --demo --port 8443

# Start agent in demo mode
attack-sim-agent --server https://192.0.2.10:8443 --demo --tags web,dmz
```

## Measuring detection gaps

After a campaign completes, the results engine scores each technique:

- **Detected** -- the expected SIEM alert fired within the detection window
- **Missed** -- the technique executed successfully but no alert appeared
- **Blocked** -- endpoint protection prevented execution
- **Error** -- the technique failed for non-security reasons

The HTML report maps these results to ATT&CK tactics in a heatmap. Green cells mean your detections work. Red cells mean you have a gap. Yellow means the technique was blocked at the endpoint but you'd have no visibility if the endpoint agent wasn't running.

Over multiple campaigns, you can track which gaps are closing. If you ran the same playbook 3 months ago and had 4 missed techniques in credential access, and now you have 1, that's measurable progress you can present to leadership.

## What I learned building this

**Cleanup order matters.** Techniques that create persistence mechanisms need to be reversed in LIFO order. If you created a scheduled task and then added a registry run key, you remove the registry key first. The framework tracks this automatically.

**Agent tags are essential.** Not every technique makes sense on every host. A web server in the DMZ shouldn't run Active Directory discovery techniques. Tags let you target technique subsets to the right agent groups.

**Delays between techniques change detection behavior.** Some SIEM correlation rules look for multiple events within a time window. If your simulation fires everything simultaneously, you might trigger correlation rules that wouldn't fire in a real attack. Realistic pacing produces more accurate coverage measurements.

**Demo mode should be the default.** I've seen simulation tools where the "safe" mode is a flag you have to remember to set. That's backwards. Real execution should require an explicit opt-in (`--live`), and the tool should warn you when you use it.

## What's next

The framework currently targets Windows techniques. Linux and macOS coverage is on the roadmap. I also want to add direct SIEM query integration -- instead of manually checking whether alerts fired, the server would query Sentinel or Splunk and automatically score detection results.

The full source, technique library, and playbooks are at [attack-simulation-framework](https://github.com/rumaiiis/attack-simulation-framework).

---

*Rumais PP -- Detection Engineer*
