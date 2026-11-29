---
title: "Building a DFIR Triage Tool in Python"
date: 2026-11-29
layout: post
platform: "Blog"
writeup_type: "blog"
series: "DFIR"
event_day: "EVTX Triage"
permalink: "/blog/building-dfir-triage-tool-python/"
tags:
  - dfir
  - python
  - evtx
  - incident-response
  - forensics
---

# Building a DFIR Triage Tool in Python

When you get paged at 2 AM for a potential compromise, the last thing you want is to manually grep through gigabytes of Windows event logs. I built [evtx-triage](https://github.com/rumaiiis/evtx-triage) to automate the first pass of EVTX analysis: parse the logs, match against known-bad patterns, and produce a timeline an analyst can actually work with.

This post covers the architecture decisions, the tricky parts of EVTX parsing, and what I would do differently.

## Why another EVTX tool

Existing tools fall into two camps: full forensic suites that do everything (and take forever to learn), or simple parsers that dump XML and leave the analysis to you. I wanted something in between. A focused tool that:

- Parses `.evtx` files and extracts structured records
- Matches events against Sigma-style patterns for known attack techniques
- Generates a super-timeline CSV that sorts all events chronologically
- Produces an HTML report for quick visual review
- Runs from the command line with zero configuration

## Architecture

```
evtx-triage/
  src/evtx_triage/
    parser.py        # EVTX parsing and record extraction
    matcher.py       # Pattern matching engine
    timeline.py      # Super-timeline CSV generation
    reporter.py      # HTML report builder
    cli.py           # Click-based CLI
    patterns/        # YAML detection patterns
```

The pipeline is linear: parse records from EVTX files, run each record through the matcher, collect matches into a timeline, render the report. Each stage is a standalone module with a clean interface so you can use the parser without the matcher, or the timeline generator without the reporter.

## Parsing EVTX records

EVTX files use a binary format with XML-encoded event data inside. The `python-evtx` library handles the binary parsing, but the XML extraction has edge cases.

```python
def parse_evtx(path: Path) -> list[EventRecord]:
    records = []
    with Evtx(str(path)) as log:
        for record in log.records():
            try:
                root = ET.fromstring(record.xml())
                event = extract_event_data(root)
                records.append(event)
            except ET.ParseError:
                # Corrupted records happen in real forensic images
                continue
    return records
```

The `extract_event_data` function handles the XML namespace juggling that makes EVTX parsing annoying. Windows event XML uses the `http://schemas.microsoft.com/win/2004/08/events/event` namespace, so every XPath query needs the namespace prefix. I normalize records into a flat `EventRecord` dataclass early in the pipeline so downstream code never touches XML.

**Lesson learned:** Always handle corrupted records gracefully. Real forensic images from compromised systems often have partial writes, truncated records, or outright corruption. Skipping bad records with a warning is better than crashing mid-analysis.

## Pattern matching

I wanted detection patterns that are readable, maintainable, and familiar to anyone who has written Sigma rules. The pattern format uses YAML:

```yaml
name: suspicious_service_install
description: Detects service installation with suspicious characteristics
event_id: 7045
conditions:
  ServiceName|contains:
    - "PSEXEC"
    - "meterpreter"
    - "cobalt"
  ServiceType: "user mode service"
severity: high
mitre:
  tactic: execution
  technique: T1569.002
```

The matcher compiles these patterns into a lookup structure keyed by event ID. When a parsed record comes through, the matcher checks its event ID against the pattern index, then evaluates conditions using the same modifier syntax Sigma uses (`|contains`, `|endswith`, `|startswith`, `|re`).

```python
def match_record(
    record: EventRecord,
    patterns: dict[int, list[Pattern]]
) -> list[Match]:
    hits = []
    for pattern in patterns.get(record.event_id, []):
        if evaluate_conditions(record, pattern.conditions):
            hits.append(Match(record=record, pattern=pattern))
    return hits
```

This is intentionally simple. A production SIEM handles complex correlation and temporal logic. This tool handles first-pass triage: flag the obviously suspicious events so the analyst knows where to dig deeper.

## Super-timeline generation

The timeline is the core output. It merges events from multiple EVTX files (Security, System, PowerShell, Sysmon) into a single chronological CSV:

```
timestamp,source,event_id,description,severity,user,computer,mitre_technique
2026-01-15T03:22:14Z,Security,4624,Logon Type 10 (RemoteInteractive),info,YOURORG\admin01,WS-PC042.yourorg.test,T1078
2026-01-15T03:22:18Z,Security,4672,Special privileges assigned,info,YOURORG\admin01,WS-PC042.yourorg.test,T1078
2026-01-15T03:23:01Z,System,7045,Service installed: PSEXEC,high,SYSTEM,WS-PC042.yourorg.test,T1569.002
```

Sorting across multiple log sources by timestamp reveals attack sequences that are invisible when you look at each log in isolation. An RDP logon in the Security log followed 47 seconds later by a service installation in the System log tells a story neither log tells alone.

## HTML reporting

The HTML report provides a visual layer on top of the timeline. It groups events by severity, highlights pattern matches, and includes expandable detail sections for each flagged event.

I went with Jinja2 templates rather than a frontend framework. For a tool that runs on an analyst's workstation during an incident, a single self-contained HTML file that opens in any browser is the right answer. No web server, no dependencies, no network required.

## Testing approach

The test suite uses synthetic EVTX-like data structures rather than actual binary EVTX files. Real EVTX files are large, platform-specific, and contain data you cannot redistribute. Instead, I build `EventRecord` objects directly in test fixtures:

```python
@pytest.fixture
def suspicious_service_event():
    return EventRecord(
        event_id=7045,
        timestamp=datetime(2026, 1, 15, 3, 23, 1, tzinfo=timezone.utc),
        channel="System",
        computer="WS-PC042.yourorg.test",
        data={"ServiceName": "PSEXEC-service-abc", "ServiceType": "user mode service"},
    )
```

This approach makes tests fast, portable, and free of real forensic data. The tradeoff is that it does not exercise the binary EVTX parsing layer, which I test separately with small crafted binary samples.

## What I would do differently

**Stream processing instead of batch.** The current implementation loads all records into memory before matching. For multi-gigabyte log sets, this is not ideal. A streaming architecture that parses, matches, and writes timeline entries one record at a time would handle larger inputs.

**Plugin architecture for patterns.** The built-in pattern set covers common attack techniques, but every environment has unique detections. A plugin system that loads external pattern directories would make the tool more adaptable without forking.

**Integration with other tools.** The timeline CSV is a good interchange format, but direct integration with tools like Timeline Explorer or Plaso would make the analyst workflow smoother.

The full source is at [evtx-triage](https://github.com/rumaiiis/evtx-triage). The test suite covers 39 cases across the parser, matcher, timeline generator, and reporter. All sample data is synthetic.
