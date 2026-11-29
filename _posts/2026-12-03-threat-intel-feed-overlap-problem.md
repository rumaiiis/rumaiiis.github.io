---
title: "The Threat Intel Feed Overlap Problem"
date: 2026-12-03
layout: post
platform: "Blog"
writeup_type: "blog"
series: "Threat Intelligence"
event_day: "Feed Overlap"
permalink: "/blog/threat-intel-feed-overlap-problem/"
tags:
  - threat-intelligence
  - ioc
  - deduplication
  - automation
  - soc
---

# The Threat Intel Feed Overlap Problem

Most SOC teams subscribe to multiple threat intelligence feeds. URLhaus for malicious URLs. ThreatFox for malware IOCs. Feodo Tracker for C2 infrastructure. AlienVault OTX for community-sourced indicators. Maybe a commercial feed or two on top. The assumption is that more feeds means better coverage.

The reality is different. More feeds means more duplicate indicators, more stale data, more noise in your SIEM, and more time spent triaging indicators that three other feeds already told you about yesterday. This post covers how I measured the problem and what I built in [threat-intel-aggregator](https://github.com/rumaiiis/threat-intel-aggregator) to fix it.

## Measuring the overlap

Before building anything, I needed data on how bad the overlap actually was. I pulled a week of indicators from four free feeds and compared them.

**Feed overlap analysis (synthetic data, one-week window):**

```
Feed A          Feed B           Shared    Overlap   Unique A   Unique B
----------------------------------------------------------------------
urlhaus         threatfox            847     18.3%       3782       1024
urlhaus         feodo                 23      0.5%       4606        189
urlhaus         otx                  312      6.1%       4317       1203
threatfox       feodo                 41      2.1%       1830        171
threatfox       otx                  198     10.1%       1673       1317
feodo           otx                   15      1.0%        197       1500
```

Key findings from this synthetic run:

- **URLhaus and ThreatFox overlap at 18.3%.** Both track malware distribution URLs. Nearly one in five indicators from URLhaus already appears in ThreatFox.
- **Feodo Tracker is highly unique.** C2 IP addresses have minimal overlap with URL and hash feeds. Only 23 shared indicators with URLhaus.
- **OTX has moderate overlap everywhere.** Community-sourced feeds aggregate from many sources, so they naturally duplicate what specialized feeds already provide.

If you ingest all four feeds without deduplication, roughly 1,400 indicators (out of about 7,500 total) are duplicates. That is 18.7% of your indicator volume adding zero detection value while consuming SIEM storage and query time.

## Why duplicates hurt

Duplicate indicators are not just wasted storage. They cause real operational problems:

**Alert fatigue.** A URL that appears in three feeds generates three TI match alerts when a user visits it. The SOC analyst investigates the first alert, marks it as true positive, and then has to triage and close the other two. Multiply by dozens of overlapping indicators per day.

**Inflated metrics.** If your SOC reports "10,000 active threat indicators," but 2,000 of them are duplicates, you are overstating your detection coverage. Worse, you might be understating your gap because the unique coverage is smaller than the raw count suggests.

**Stale indicator retention.** Different feeds have different retention periods. URLhaus might drop an indicator after 30 days while OTX keeps it indefinitely. Without deduplication, the stale OTX copy persists in your SIEM long after the original source considered it no longer relevant.

**Query performance.** SIEM threat intelligence matching runs every indicator against every log event. 2,000 extra indicators in a lookup table that runs against every DNS query, proxy log, and firewall event adds measurable query cost at scale.

## Deduplication strategy

The aggregator uses three layers of deduplication:

**Layer 1: Value normalization**

Before comparing indicators, normalize them:

- Lowercase all domains and URLs
- Strip trailing slashes from URLs
- Remove leading zeros from IP octets (`198.051.100.001` becomes `198.51.100.1`)
- Normalize hash values to lowercase hex

This catches formatting differences between feeds. URLhaus might report `HTTP://MALWARE.TEST/payload` while ThreatFox has `http://malware.test/payload`. Same indicator, different casing.

**Layer 2: Exact match deduplication**

After normalization, group by `(type, value)`. When multiple feeds report the same indicator:

- Merge tags from all sources
- Keep the highest confidence score
- Track first_seen from the earliest feed and last_seen from the most recent
- Preserve feed attribution for overlap analysis

```python
# Simplified upsert logic
def upsert_indicator(self, indicator):
    existing = self.get_by_value(indicator.type, indicator.value)
    if existing:
        existing.tags = list(set(existing.tags + indicator.tags))
        existing.confidence = max(existing.confidence, indicator.confidence)
        existing.last_seen = max(existing.last_seen, indicator.last_seen)
        existing.sources.append(indicator.source)
    else:
        self.insert(indicator)
```

**Layer 3: Fuzzy matching for near-duplicates**

Some indicators are functionally identical but not exact matches:

- `http://malware.test/payload.exe` and `http://malware.test/payload.exe?utm_source=email`
- `198.51.100.42` reported as both an IPv4 indicator and embedded in a URL indicator
- Two domains that resolve to the same IP and serve the same malware

The aggregator extracts the base domain and path from URL indicators and flags near-duplicates for review. It does not auto-merge these because sometimes the query parameters or path variations are meaningful.

## Relevance scoring

Deduplication handles the overlap. Relevance scoring handles the noise. Not every indicator from a feed is equally useful.

The scoring algorithm assigns points based on content signals:

```
Scoring weights (configurable):
  CVE reference:         +7
  Advisory language:     +4
  Exploit/PoC mention:   +3
  AI threat keywords:    +5
  AI SOC operations:     +8
  Marketing language:    -5
  Vendor promotion:      -3
```

An article titled "Critical RCE in Apache HTTP Server (CVE-2026-99999)" scores +7 (CVE) +4 (advisory) = 11. An article titled "Why Our Platform Is the Best Choice for Modern SOC Teams" scores -5 (marketing) -3 (promotion) = -8.

The minimum score threshold (default: 7) filters out vendor marketing posts and promotional content that pollutes advisory feeds. Legitimate security advisories with CVEs consistently score above the threshold.

## Building the weekly digest

Raw indicators and articles are useful for automated detection. But the SOC team also needs a human-readable summary of what happened this week. The digest pipeline takes deduplicated, scored articles and produces a weekly report.

**Pipeline flow:**

1. Fetch articles from 42 RSS feeds and ADGM/UAE advisories
2. Score and classify each article (normal threat, AI threat, AI SOC)
3. Deduplicate by URL, CVE overlap, and title similarity
4. Group by section and sort by relevance score
5. Render as HTML (dark-themed) and plain text

**Title similarity deduplication:**

Multiple vendors often cover the same vulnerability. "Microsoft Patches Critical Exchange RCE" from BleepingComputer and "Exchange Server Remote Code Execution Patch Released" from The Hacker News describe the same event. The digest catches these using Jaccard similarity on tokenized titles:

```
Title A tokens: {microsoft, patches, critical, exchange, rce}
Title B tokens: {exchange, server, remote, code, execution, patch, released}
Shared tokens:  {exchange, patch/patches}  (stemmed)
Jaccard score:  0.33
Threshold:      0.60
Result:         Not a duplicate (different enough to both include)
```

The 0.6 threshold keeps both when coverage differs meaningfully but collapses near-identical rewrites. Tuning this threshold lower catches more duplicates but risks merging articles that cover different aspects of the same event.

## Digest output

The weekly digest splits into three sections:

**Threat Landscape:** Vendor advisories, CVEs, active exploits, campaigns. These are the items the SOC needs to assess for patching priority and detection coverage. This section also includes regional advisories from ADGM/UAE Cyber Security Council for organizations operating in the UAE regulatory space.

**AI Threat Landscape:** Prompt injection, model poisoning, adversarial ML, AI supply chain attacks. A growing category that most traditional feeds do not cover well.

**AI SOC:** Agentic SOC operations, autonomous triage, AI-driven detection. Research and tooling relevant to teams building or evaluating AI-augmented security operations.

**Sample output (synthetic):**

```
Weekly Threat Landscape Digest - Week 48

Threat Landscape

1. Apache HTTP Server Buffer Overflow (CVE-2026-50001, CVSS 9.8)
   CVEs: CVE-2026-50001
   Source: Apache Security Advisory
   Reference: https://httpd.apache.test/security/CVE-2026-50001

2. Fortinet FortiGate SSL-VPN Pre-Auth RCE
   CVEs: CVE-2026-32800
   Source: Fortinet PSIRT
   Reference: https://fortiguard.fortinet.test/psirt/FG-IR-26-0042

AI Threat Landscape

1. Data Poisoning Attacks Against Fine-Tuned Language Models
   Source: Trail of Bits
   Reference: https://blog.trailofbits.test/data-poisoning-fine-tuned-llms
```

## Results after running for a few cycles

After several weekly cycles with synthetic test data:

- **Duplicate reduction:** 18-22% of raw articles are duplicates that get collapsed
- **Noise filtering:** Relevance scoring removes 30-40% of feed content that is marketing or low-value
- **Digest size:** A typical week produces 25-40 entries across all three sections, down from 150+ raw articles
- **Time saved:** Manual feed review took 2-3 hours per week. The automated digest takes 5 minutes to scan

## Running it

```bash
# Install
pip install -e .

# Fetch and generate in one step
ti-aggregator digest --fetch -o ./output

# Or schedule via cron (GitHub Actions workflow included)
# Runs every Friday at 09:00 UTC
```

The [threat-intel-aggregator](https://github.com/rumaiiis/threat-intel-aggregator) repo has the full implementation: RSS collector, ADGM scraper, relevance scoring, deduplication engine, and digest generator with 167 tests covering the pipeline end to end.
