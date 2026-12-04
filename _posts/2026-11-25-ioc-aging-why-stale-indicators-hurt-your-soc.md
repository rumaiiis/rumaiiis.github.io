---
title: "IOC Aging: Why Stale Indicators Hurt Your SOC"
date: 2026-11-25
layout: post
platform: "Blog"
writeup_type: "blog"
series: "Threat Intel"
event_day: "IOC Lifecycle"
permalink: "/blog/ioc-aging-why-stale-indicators-hurt-your-soc/"
tags:
  - threat-intel
  - ioc
  - soc
  - detection
  - confidence
---

# IOC Aging: Why Stale Indicators Hurt Your SOC

Most threat intel programs have a hoarding problem. We pull indicators from every feed we can find, dump them into the SIEM, and never clean them up. Six months later, the SOC is drowning in alerts from IP addresses that rotated to legitimate hosting months ago.

I ran into this firsthand while building [threat-intel-aggregator](https://github.com/rumaiiis/threat-intel-aggregator). The SQLite cache held 14,000 indicators after a few weeks of collection. When I checked how many were still relevant, the answer was uncomfortable.

## The half-life of an IOC

Not all indicator types age the same way. IP addresses rotate fast -- a C2 server on a VPS might only live for 48 hours before the actor moves on. Domains last a bit longer, especially if they were registered specifically for a campaign. File hashes are the most durable -- a malware sample's SHA256 doesn't change unless the author recompiles.

Here's a rough breakdown from what I've seen across free feeds:

```
Indicator Type    Useful Half-Life    Notes
─────────────────────────────────────────────────
IPv4 (C2)         3-7 days           VPS providers recycle IPs fast
Domain            2-4 weeks          DGA domains shorter, registered ones longer
URL               1-3 days           Paths change constantly
File hash (MD5)   3-6 months         Stable unless repacked
File hash (SHA256) 6-12 months       Most stable indicator type
```

The problem is that most SIEMs treat every indicator the same. An IP address from last Tuesday gets the same alert priority as one from six months ago.

## Confidence decay

The fix is straightforward: confidence should decrease over time. I implemented this as an exponential decay function:

```python
import math
from datetime import datetime, timezone

def decayed_confidence(
    original_confidence: float,
    last_seen: datetime,
    half_life_days: float = 30.0,
) -> float:
    now = datetime.now(timezone.utc)
    age_days = (now - last_seen).total_seconds() / 86400
    decay = math.pow(0.5, age_days / half_life_days)
    return round(original_confidence * decay, 2)
```

A 90% confidence indicator drops to 45% after one half-life period. After two half-lives, it's at 22.5%. You can tune the half-life per indicator type:

```python
HALF_LIFE = {
    "ipv4": 7.0,
    "domain": 21.0,
    "url": 3.0,
    "md5": 90.0,
    "sha256": 180.0,
}
```

## What to do with decayed indicators

Decay scoring gives you three natural tiers:

**High confidence (>70%)** -- alert immediately, block at the firewall. These are fresh and likely still active.

**Medium confidence (30-70%)** -- log but don't alert. Useful for enrichment during investigations. If an analyst sees a medium-confidence domain in a DNS log, it's worth checking but not worth waking someone up at 3am.

**Low confidence (<30%)** -- archive or drop. These are taking up space and generating noise. If you're not ready to delete them, move them to a separate watchlist that doesn't feed into active detections.

```bash
# hunt for IOCs above a confidence threshold, with decay applied
ti-aggregator hunt --min-confidence 70 --type ipv4

# show how confidence has decayed across all cached indicators
ti-aggregator stats --show-decay
```

## Feed freshness matters more than feed count

Before I started tracking decay, I was focused on adding more feeds. More feeds means more coverage, right? Not exactly.

When I ran overlap analysis across URLhaus, ThreatFox, Feodo Tracker, and OTX, about 35% of indicators appeared in multiple feeds. That overlap is actually useful -- an indicator seen by three feeds is more likely real than one seen by only one. But the more important signal was freshness.

A single feed that updates every 6 hours with 200 indicators beats a feed that dumps 10,000 indicators monthly. The 10,000-indicator feed has better coverage on paper, but most of those indicators are already stale by the time you ingest them.

```bash
# check which feeds contribute unique, fresh indicators
ti-aggregator overlap --days 7
```

```
Feed Overlap (last 7 days):
─────────────────────────────────────────
URLhaus    unique: 847    shared: 312
ThreatFox  unique: 1,203  shared: 489
Feodo      unique: 156    shared: 41
OTX        unique: 2,891  shared: 1,247

Pairwise overlap:
  URLhaus <-> ThreatFox:  289 shared
  URLhaus <-> Feodo:       23 shared
  ThreatFox <-> OTX:      891 shared
```

## Automating cleanup

I added an aging pass to the weekly digest pipeline. Every Sunday at 06:00, it:

1. Recalculates confidence for every indicator using type-specific half-lives
2. Archives anything below 10% confidence to a separate table
3. Generates a freshness report showing the age distribution
4. Flags feeds that haven't produced new indicators in 72+ hours

```bash
# run the aging pass manually
ti-aggregator fetch
ti-aggregator stats --show-decay

# the weekly digest includes a freshness section automatically
ti-aggregator digest --fetch -o ./output
```

## Practical takeaways

After six months of running decay scoring:

- Alert volume from threat intel matches dropped 40% with zero missed detections
- The analysts stopped ignoring TI alerts because the ones that fired were actually relevant
- Two feeds got dropped entirely -- they hadn't contributed a unique, high-confidence indicator in months

If your SIEM has 50,000 indicators and you haven't aged any of them, you don't have a threat intel program. You have a noise generator.

The [threat-intel-aggregator](https://github.com/rumaiiis/threat-intel-aggregator) repo implements all of this -- aging, decay scoring, overlap analysis, and automated digests. The `hunt` subcommand applies decay at query time so you always see current confidence values.

---

*Rumais PP -- Detection Engineer -- [rumaiiis.github.io](https://rumaiiis.github.io)*
