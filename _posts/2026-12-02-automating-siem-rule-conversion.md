---
title: "Automating SIEM Rule Conversion"
date: 2026-12-02
layout: post
platform: "Blog"
writeup_type: "blog"
series: "Detection Engineering"
event_day: "SIEM Rules"
permalink: "/blog/automating-siem-rule-conversion/"
tags:
  - detection-engineering
  - sigma
  - kql
  - splunk
  - siem
  - detection-as-code
---

# Automating SIEM Rule Conversion

If you have worked with more than one SIEM, you know the problem. You build a detection library in Splunk SPL, then the organization migrates to Sentinel. Or you pick up Sigma rules from a threat report and need them running in Chronicle by end of day. Manual conversion is tedious, error-prone, and does not scale.

This post covers the approach I took with [detection-as-code](https://github.com/rumaiiis/detection-as-code) to automate rule conversion between platforms, and the field mapping challenges that make it harder than it looks.

## Why Sigma is the starting point

Sigma is the lingua franca of detection rules. It describes what to detect without locking you into a specific query language. A Sigma rule specifying process creation with a suspicious command line translates into SPL, KQL, YARA-L, or any other backend.

The theory is clean. The practice is not. Each SIEM has different field names, different log schemas, different operators, and different aggregation syntax. A Sigma rule that works perfectly in one backend may silently miss events in another because a field mapping is wrong.

## The same detection, four ways

Take a simple detection: PowerShell execution with a base64-encoded command. Here is what it looks like across platforms.

**Sigma (source of truth):**

```yaml
title: Encoded PowerShell Command Execution
id: b4c6a870-example-4f2a-b1c3-detection0001
status: stable
logsource:
  category: process_creation
  product: windows
detection:
  selection:
    Image|endswith: '\powershell.exe'
    CommandLine|contains|all:
      - '-enc'
  condition: selection
level: medium
```

**Splunk SPL:**

```
index=windows sourcetype="WinEventLog:Security" EventCode=4688
| where like(NewProcessName, "%\\powershell.exe")
| where like(CommandLine, "%-enc%")
| table _time, Computer, User, CommandLine
```

**Microsoft Sentinel KQL:**

```
DeviceProcessEvents
| where FileName =~ "powershell.exe"
| where ProcessCommandLine has "-enc"
| project TimeGenerated, DeviceName, AccountName, ProcessCommandLine
```

**Chronicle YARA-L:**

```
rule encoded_powershell_execution {
  meta:
    description = "PowerShell with encoded command"
    severity = "MEDIUM"

  events:
    $e.metadata.event_type = "PROCESS_LAUNCH"
    $e.target.process.file.full_path = /\\powershell\.exe$/
    $e.target.process.command_line = /\-enc/

  condition:
    $e
}
```

Same detection intent. Four different syntaxes. Four different field names. Four different matching operators.

## Field mapping is where conversions break

The biggest source of conversion failures is not syntax. It is field mapping. Each SIEM normalizes log data differently.

| Concept | Splunk CIM | Sentinel | Chronicle UDM |
|---------|-----------|----------|---------------|
| Process path | `process_path` or `NewProcessName` | `FileName` or `FolderPath` | `target.process.file.full_path` |
| Command line | `CommandLine` or `process` | `ProcessCommandLine` | `target.process.command_line` |
| Username | `user` or `Account_Name` | `AccountName` or `AccountUpn` | `principal.user.userid` |
| Hostname | `dest` or `Computer` | `DeviceName` | `principal.hostname` |
| Timestamp | `_time` | `TimeGenerated` | `metadata.event_timestamp` |

A converted rule that maps `CommandLine` to `process` instead of `CommandLine` in a Splunk environment that uses Windows Security logs will silently return zero results. The query runs fine. It just matches nothing.

**The toolkit handles this with layered field maps:**

```yaml
# Field mapping config excerpt
splunk:
  process_creation:
    default:
      Image: NewProcessName
      CommandLine: CommandLine
      User: Account_Name
      Computer: Computer
    cim:
      Image: process_path
      CommandLine: process
      User: user
      Computer: dest
```

Each backend gets a default mapping plus optional profiles for different data models. When converting, you specify which profile matches your environment.

## Platform-specific quirks

Beyond field names, each platform has behavioral differences that affect detection logic.

**Splunk: case sensitivity**

SPL `where` comparisons are case-sensitive by default. Sigma's `contains` modifier is case-insensitive. A naive conversion that uses `like(CommandLine, "%-enc%")` will miss `-Enc` and `-ENC`. The converter wraps these in `lower()`:

```
| where like(lower(CommandLine), "%-enc%")
```

**Sentinel: has vs contains**

KQL's `has` operator matches whole terms (token-based). `contains` does substring matching. For short strings like `-enc`, `has` might miss cases where the flag is part of a longer token. The converter uses `contains` for short patterns and `has` for longer, distinct strings to balance accuracy and performance.

**Chronicle: regex required**

YARA-L does not have a `contains` operator. Everything that is not an exact match becomes a regex. The converter escapes special characters and wraps patterns:

```
# Sigma: CommandLine|contains: '-enc'
# YARA-L: $e.target.process.command_line = /\-enc/
```

**Aggregation differences**

Sigma rules with `count() >= 5` conditions translate differently per platform:

```
# Splunk
| stats count by Computer | where count >= 5

# KQL
| summarize count() by DeviceName | where count_ >= 5

# YARA-L
condition:
  #e >= 5
```

The variable name for the count result (`count` vs `count_` vs `#e`) is a common source of copy-paste errors in manual conversions.

## Testing converted rules

Conversion is only half the problem. You need to verify the converted rule detects the same thing as the original.

The pipeline runs three validation steps:

**1. Syntax validation**

Each backend has a syntax checker. For KQL, the toolkit sends the query to a dry-run endpoint. For SPL, it uses `btool` syntax checking. For YARA-L, it validates against Chronicle's rule API.

**2. Sample event matching**

Each Sigma rule in the repo ships with a sample event in YAML:

```yaml
# test event for encoded powershell detection
test_events:
  - should_match:
      Image: 'C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe'
      CommandLine: 'powershell.exe -enc SQBuAHYAbwBrAGUALQA='
      User: 'WORKSTATION01.corp.test\admin.user'
  - should_not_match:
      Image: 'C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe'
      CommandLine: 'powershell.exe -ExecutionPolicy Bypass -File script.ps1'
      User: 'WORKSTATION01.corp.test\admin.user'
```

The converter transforms both the rule and the test events to the target platform, then evaluates whether the converted rule correctly matches the positive cases and rejects the negative ones.

**3. Coverage diff**

After batch conversion, the toolkit generates a coverage report showing which rules converted successfully, which had field mapping warnings, and which failed entirely:

```
Conversion Report (synthetic)
-------------------------------------------------
Total rules:              87
Converted successfully:   79 (90.8%)
Converted with warnings:   5 (5.7%)
  - field_mapping_fallback: 3
  - aggregation_approx: 2
Failed:                    3 (3.4%)
  - unsupported_modifier: 2
  - no_logsource_mapping: 1
```

The 3.4% failure rate is typical. Some Sigma modifiers (like `base64offset`) have no equivalent in certain backends and require manual handling.

## CI/CD integration

The [detection-as-code](https://github.com/rumaiiis/detection-as-code) repo runs this pipeline on every push:

1. Lint all Sigma rules (valid YAML, required fields present)
2. Convert to all configured backends
3. Validate syntax per backend
4. Run sample event matching
5. Generate coverage diff against the previous commit

If a new rule fails conversion for any backend, the CI pipeline flags it. If an existing rule's conversion breaks (usually because a field mapping changed), it blocks the merge.

## Practical advice

**Pick one source format.** Author in Sigma. Convert to everything else. Maintaining parallel rule sets in native formats guarantees drift.

**Version your field maps.** When your Splunk admin changes from `CommandLine` to `process`, that is a field map update, not a rule rewrite. Keep field maps in version control alongside the rules.

**Test with real log samples.** Synthetic test events catch logic errors. Real log samples from your environment catch field mapping gaps that synthetic data cannot replicate. Export a few hundred events from each log source and use them as a test corpus.

**Accept some manual rules.** Not everything converts cleanly. Complex SPL lookups, KQL joins across tables, or Chronicle reference lists may need native authoring. The goal is automating the 90%, not forcing the 10%.

The [detection-as-code](https://github.com/rumaiiis/detection-as-code) repo has the full pipeline, field map configs, and sample rules with test events.
