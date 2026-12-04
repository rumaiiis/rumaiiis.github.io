---
title: "Building a Threat Intel Aggregator From Scratch"
date: 2026-12-04
layout: post
platform: "Blog"
writeup_type: "blog"
series: "Threat Intelligence"
event_day: "Architecture"
permalink: "/blog/building-threat-intel-aggregator/"
tags:
  - threat-intelligence
  - ioc
  - python
  - stix
  - automation
---

# Building a Threat Intel Aggregator From Scratch

Most SOC teams subscribe to multiple threat intelligence feeds. URLhaus for malicious URLs, ThreatFox for hashes and C2 domains, Feodo Tracker for botnet infrastructure, OTX for community-contributed indicators. Then they add 40+ RSS feeds from security vendors for advisory coverage.

The problem: feeds overlap, indicators duplicate, stale data persists, and nobody knows which feeds actually add unique value. I built [threat-intel-aggregator](https://github.com/rumaiiis/threat-intel-aggregator) to solve this systematically.

## Architecture overview

The tool has three pipelines that share a SQLite backend:

1. **IOC pipeline** -- fetch indicators from structured feeds, deduplicate, enrich, export
2. **RSS pipeline** -- collect articles from vendor blogs, score relevance, classify by topic
3. **Digest pipeline** -- combine stored articles into a weekly threat landscape report

```
IOC Feeds (4)  -->  Fetcher  -->  Deduplicator  -->  SQLite
RSS Feeds (42) -->  Collector --> Scorer/Classifier --> SQLite
ADGM Advisories -> Scraper  -->  Scorer  -----------> SQLite
                                                        |
SQLite --> STIX 2.1 Export                              |
SQLite --> Sentinel TI CSV                              |
SQLite --> Digest Generator --> HTML + Text reports
```

## Feed connector pattern

Each IOC feed implements a common interface: a `fetch()` method that returns a list of `Indicator` objects, plus metadata about the feed (name, URL, license, supported IOC types).

```python
class FeedConnector:
    name: str
    
    def fetch(self) -> list[Indicator]:
        ...
    
    @property
    def metadata(self) -> FeedMetadata:
        ...
```

This matters because feed APIs differ significantly. URLhaus returns a CSV dump. ThreatFox uses a JSON API with query parameters. Feodo Tracker serves a plain text blocklist. OTX requires authentication and pagination. The connector pattern hides these differences behind a uniform interface.

Adding a new feed means writing one class. The rest of the pipeline -- deduplication, storage, export -- works without changes.

## Deduplication engine

Indicators from different feeds frequently overlap. The same C2 IP appears in ThreatFox and Feodo Tracker. The same malware hash shows up in OTX and ThreatFox with different tags.

The deduplication engine normalizes values before comparison:

- **Case folding** -- domains and URLs lowercased
- **Trailing slash removal** -- `https://malware.test/payload/` and `https://malware.test/payload` are the same
- **Leading zero removal** -- IP octets like `198.051.100.001` become `198.51.100.1`
- **Hash normalization** -- all hex strings lowercased

For RSS articles, deduplication uses three strategies layered together:

1. **URL exact match** -- same article URL from different feeds
2. **CVE overlap** -- two articles referencing the same CVE set with 80%+ overlap
3. **Title similarity** -- Jaccard similarity on tokenized titles, threshold 0.6

The Jaccard approach catches articles like "Critical Apache Vulnerability CVE-2026-XXXXX" and "Apache HTTP Server CVE-2026-XXXXX Patch Released" that cover the same vulnerability but have different titles.

```python
def jaccard_similarity(title_a: str, title_b: str) -> float:
    tokens_a = set(tokenize(title_a)) - STOP_WORDS
    tokens_b = set(tokenize(title_b)) - STOP_WORDS
    if not tokens_a or not tokens_b:
        return 0.0
    intersection = tokens_a & tokens_b
    union = tokens_a | tokens_b
    return len(intersection) / len(union)
```

## Relevance scoring

Not every RSS article belongs in a weekly threat digest. Marketing blog posts, product announcements, and webinar promotions score low. CVE advisories, exploit reports, and active campaign analysis score high.

The scoring algorithm uses keyword matching with weighted categories:

| Pattern | Score modifier |
|---------|---------------|
| CVE reference in title | +7 |
| Advisory/patch/update keywords | +4 |
| Exploit/PoC/zero-day keywords | +3 |
| AI threat keywords | +5 |
| AI SOC/agentic keywords | +8 |
| Marketing/webinar/promotional | -5 |

Articles below the minimum threshold (default 7) get filtered out. This keeps the digest focused on actionable intelligence rather than vendor noise.

## Article classification

Scored articles get classified into three sections:

- **normal** -- standard threat landscape content (CVEs, campaigns, advisories)
- **ai** -- AI-specific threats (prompt injection, model poisoning, adversarial ML)
- **ai_soc** -- AI applied to SOC operations (agentic triage, autonomous detection)

Classification uses keyword matching against curated term lists. An article about "LLM-powered phishing" goes into the AI threat section. An article about "autonomous SOC triage using large language models" goes into AI SOC.

## SQLite storage design

The storage layer uses a single SQLite database with two main tables:

- **indicators** -- IOC data with composite key on (type, value, source), upsert logic that merges tags and updates timestamps
- **articles** -- RSS/ADGM articles keyed by dedup_key, with indexes on published date and section

The upsert logic for indicators preserves the earliest `first_seen` timestamp while updating `last_seen`, merges tag sets, and keeps the highest confidence score. This means running `fetch` repeatedly builds a richer picture without losing historical context.

## ADGM/UAE advisory scraping

Regional advisories from ADGM (Abu Dhabi Global Market) and the UAE Cyber Security Council require a different approach. These are not RSS feeds. The advisory page embeds JSON arrays in JavaScript variables, and the actual content lives in PDF documents.

The scraper:

1. Fetches the ADGM cybercrime prevention page
2. Extracts embedded `Adgmdocumentitems` JSON arrays from the HTML
3. Parses advisory metadata (title, date, PDF URL)
4. Downloads each PDF
5. Extracts text using PyPDF2, pdfminer, or binary regex fallback
6. Scores and classifies like any other article

## Export formats

IOC data exports in three formats:

**STIX 2.1** -- standard bundle with proper indicator patterns. Each IOC type maps to its STIX pattern syntax: `[ipv4-addr:value = '198.51.100.23']` for IPs, `[domain-name:value = 'malware.test']` for domains.

**Microsoft Sentinel TI CSV** -- formatted for direct upload to Sentinel's threat intelligence blade. Columns include IndicatorType, IndicatorValue, ExpirationDateTime, Severity, Confidence.

**Plain CSV** -- simple flat export with type, value, source, timestamps, tags, confidence, threat_type, malware_family.

## Weekly digest pipeline

The digest generator pulls articles from SQLite for a configurable time window (default 7 days), runs them through deduplication again, groups by section, sorts by relevance score, and renders to HTML and/or plain text.

The HTML output uses a dark theme matching the IOC report style. Each entry includes the title, CVEs (if any), source attribution, and reference link. The text output follows the same structure in a plain format suitable for email distribution.

A GitHub Actions cron workflow runs the digest every Friday at 09:00 UTC, commits the output to a `digests/` directory, keeping a rolling archive of weekly reports.

## Feed overlap analysis

One of the more useful features for feed evaluation. The overlap analyzer compares every feed pair and reports:

- Shared indicator count
- Overlap percentage
- Unique indicators per feed

This tells you which feeds are worth keeping. If Feed A and Feed B share 90% of their indicators, one of them is redundant. If Feed C has 500 unique indicators that no other feed provides, it is high value.

## What I would change

The tool works well for small to mid-size deployments. For production scale, I would swap SQLite for PostgreSQL, add async fetching with connection pooling, and build a proper REST API for integration with SOAR platforms. The connector pattern makes all of this additive rather than rewrite-level work.

Source: [threat-intel-aggregator](https://github.com/rumaiiis/threat-intel-aggregator)
