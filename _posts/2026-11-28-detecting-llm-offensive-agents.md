---
title: "Detecting LLM-Powered Offensive Agents"
date: 2026-11-28
layout: post
platform: "Blog"
writeup_type: "blog"
series: "Detection Engineering"
event_day: "LLM Agents"
permalink: "/blog/detecting-llm-offensive-agents/"
tags:
  - detection-engineering
  - sigma
  - llm
  - ai-security
  - kql
---

# Detecting LLM-Powered Offensive Agents

LLM-powered agents are changing the threat landscape. Tools that chain reasoning, code execution, and system interaction into autonomous loops create detection challenges traditional signature-based approaches were never designed for. This post walks through how I built detection logic for these patterns and what I learned along the way.

## The problem with agent-driven attacks

Traditional attacks follow predictable sequences. An attacker runs a tool, reads the output, decides what to do next, runs another tool. There are pauses. There is variation. The timing is human.

Autonomous agents operate differently. They execute commands in rapid succession with minimal delay between steps. They follow consistent patterns because the same prompt template drives the same reasoning chain. They enumerate systematically rather than selectively. And they generate artifacts like encoded scripts, temporary files, and API calls that follow recognizable structural patterns.

## Detection dimensions I focused on

When building [ai-agent-detection-pack](https://github.com/rumaiiis/ai-agent-detection-pack), I organized detections around five behavioral dimensions:

**1. Rapid sequential execution**

Agents tend to fire commands faster than a human would. If you see `whoami`, `ipconfig`, `net user`, and `net group "Domain Admins"` all within 3 seconds of each other on the same host, that is not someone typing in a terminal.

```yaml
# Sigma rule excerpt - rapid recon pattern
detection:
  selection_commands:
    CommandLine|contains:
      - 'whoami'
      - 'ipconfig'
      - 'net user'
      - 'net group'
  timeframe: 5s
  condition: selection_commands | count() >= 4
```

**2. Encoded payload generation**

LLM agents love base64. When the model needs to move a script to a target, encoding is the path of least resistance. Detecting base64-encoded PowerShell is not new, but the frequency and pattern of agent-generated encoding has distinct characteristics: longer payloads, consistent structure, and often a decode-and-execute wrapper.

**3. Systematic enumeration**

Humans cherry-pick. Agents enumerate. If an entity queries every single share on a file server, reads every GPO, or checks every service principal in sequence, that breadth of enumeration in a compressed timeframe is a strong signal.

**4. Tool-output parsing artifacts**

Agents parse command output to decide the next step. This often means piping output through formatting commands, writing temporary files with structured data, or making API calls that extract specific fields. The intermediate artifacts are detectable.

**5. Session behavioral correlation**

No single event is conclusive. The power comes from correlating across a session. A Sigma correlation rule that ties rapid enumeration + encoded payload + lateral movement attempt within a window gives high-confidence detection with low false positive rates.

```yaml
# Correlation across detection dimensions
correlation:
  type: event_count
  rules:
    - rapid_recon_pattern
    - encoded_payload_execution
    - systematic_enumeration
  group-by:
    - HostName
    - UserName
  timespan: 15m
  condition:
    gte: 2
```

## Writing Sigma rules for behavioral patterns

Standard Sigma rules match on field values. Behavioral detections need something more: temporal correlation, counting, and cross-rule chaining.

I used Sigma's correlation syntax to link individual detections into compound behavioral signatures. Each atomic rule catches one dimension. Correlation rules combine them into high-fidelity alerts.

The key tradeoff: tight timeframes reduce false positives but risk missing slower agent execution. I settled on 15-minute windows for correlation after testing against simulated telemetry. Fast enough to catch most agent loops, wide enough to handle agents that add deliberate delays.

## KQL translation for Sentinel

Sigma rules are portable, but production deployment means translating to your SIEM's query language. For Microsoft Sentinel, I used pySigma with the Sentinel backend to generate KQL:

```
DeviceProcessEvents
| where Timestamp > ago(15m)
| where ProcessCommandLine has_any (
    "whoami", "ipconfig", "net user", "net group"
)
| summarize CommandCount = dcount(ProcessCommandLine),
    Commands = make_set(ProcessCommandLine)
    by DeviceName, AccountName, bin(Timestamp, 5s)
| where CommandCount >= 4
```

The translated KQL preserves the detection intent while leveraging Sentinel-native operators like `has_any` and `make_set` for performance.

## Lessons learned

**Start with telemetry, not signatures.** I spent the first week generating synthetic telemetry that mimics agent behavior patterns before writing a single rule. Understanding what the data looks like matters more than guessing what to match on.

**False positive tuning is the real work.** The initial rules fired on legitimate admin scripts, SCCM sequences, and monitoring tools. Each false positive required understanding why the benign activity matched and adding exclusions without creating blind spots.

**Correlation beats individual rules.** A single detection dimension catches too much noise. Two dimensions correlated on the same host and user within a time window gets you to actionable alert quality.

**Version your detections.** I treat detection rules like code: version controlled, tested in CI, and deployed through a pipeline. The repo runs Sigma validation on every push to catch syntax errors before they reach production.

## What is next

Agent capabilities are evolving fast. Multi-agent architectures where one LLM orchestrates several specialized sub-agents will make session correlation harder because the activity spreads across multiple execution contexts. I am working on detection patterns for these distributed agent topologies.

The [ai-agent-detection-pack](https://github.com/rumaiiis/ai-agent-detection-pack) repo has the full rule set with documentation. All rules are synthetic and generic, so they should adapt to your environment with tuning.
