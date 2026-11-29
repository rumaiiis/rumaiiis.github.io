---
title: "SOC Metrics That Actually Matter"
date: 2026-11-30
layout: post
platform: "Blog"
writeup_type: "blog"
series: "Security Operations"
event_day: "SOC Metrics"
permalink: "/blog/soc-metrics-that-actually-matter/"
tags:
  - soc
  - metrics
  - security-operations
  - mttd
  - mttr
---

# SOC Metrics That Actually Matter

Most SOC dashboards track the wrong things. Alert volume. Tickets closed. Analyst utilization. These numbers keep management happy but tell you nothing about whether your security operations are actually effective at reducing risk.

After building [soc-metrics-tracker](https://github.com/rumaiiis/soc-metrics-tracker), I have a clearer picture of which metrics drive real improvement and which are vanity numbers. This post covers the metrics I think matter, why the common ones mislead, and how to instrument them.

## The vanity metrics trap

**Alert volume** tells you how noisy your detections are, not how effective they are. A SOC that generates 10,000 alerts per day is not more secure than one that generates 500. It is probably less secure because analysts are drowning.

**Tickets closed** incentivizes closing tickets, not investigating incidents. An analyst who closes 50 tickets by marking them as false positives looks productive. An analyst who spends a full day investigating one alert and discovers a real compromise looks slow. The metrics reward the wrong behavior.

**Mean time to acknowledge** measures how fast someone clicks a button. It correlates with staffing levels, not detection quality.

## Metrics that drive improvement

### MTTD: Mean Time to Detect

The time between when an adversary action occurs and when your SOC identifies it. This is the metric that matters most because every minute of undetected access is a minute the attacker has to achieve their objective.

Measuring MTTD requires knowing when the attack started, which means you need ground truth. For real incidents, you reconstruct this from forensic evidence after the fact. For validation, you get it from your purple team exercise timestamps.

```
MTTD = detection_timestamp - attack_start_timestamp
```

Track MTTD by MITRE ATT&CK technique. Your MTTD for initial access might be 4 hours while your MTTD for lateral movement is 20 minutes. That gap tells you exactly where to invest in detection coverage.

### MTTR: Mean Time to Respond

The time between detection and containment. Not acknowledgment, not ticket creation. Containment: the point where the attacker's access or capability is removed or blocked.

```
MTTR = containment_timestamp - detection_timestamp
```

MTTR is partly a people problem (analyst skill, playbook quality) and partly a tooling problem (can you isolate a host in one click or does it take 15 manual steps). Tracking MTTR over time shows whether your investments in automation and playbooks are paying off.

### False positive rate

The percentage of alerts that turn out to be benign after investigation. This directly impacts analyst capacity: a 95% false positive rate means your analysts spend 19 out of every 20 investigations on nothing.

```
FP_rate = false_positive_alerts / total_alerts
```

Track this per detection rule, not as a SOC-wide average. A SOC-wide 70% false positive rate hides the fact that 3 rules generate 90% of the noise. Fix those 3 rules and your analysts get their time back.

### Detection coverage ratio

The percentage of relevant ATT&CK techniques you have at least one working detection for. "Working" means tested, not theoretical. A rule that exists in your SIEM but has never fired on a simulated attack is not coverage.

```
coverage = techniques_with_validated_detections / relevant_techniques
```

What counts as "relevant" depends on your threat model. If you are a financial services company, the techniques used by FIN7 and FIN12 matter more than those used by APT groups targeting energy infrastructure. Weight your coverage map by threat relevance.

### Escalation accuracy

The percentage of analyst escalations that result in confirmed incidents. Low escalation accuracy means your L1 analysts are over-escalating (wasting L2/L3 time) or under-investigating (passing the buck). High escalation accuracy means your triage process is working.

## How I instrumented these

In [soc-metrics-tracker](https://github.com/rumaiiis/soc-metrics-tracker), I built collectors for each metric category that ingest data from common SOC tooling:

- **Alert data** from SIEM exports (CSV/JSON)
- **Incident data** from ticketing system exports
- **Coverage data** from ATT&CK Navigator layer files
- **Validation data** from purple team exercise logs

The tracker calculates rolling averages, trend lines, and per-rule breakdowns. The dashboard shows current state and historical trends so you can see whether changes are improving or degrading your metrics.

```python
def calculate_mttd(incidents: list[Incident]) -> MetricResult:
    deltas = []
    for incident in incidents:
        if incident.attack_start and incident.detection_time:
            delta = (incident.detection_time - incident.attack_start).total_seconds()
            deltas.append(delta)
    
    if not deltas:
        return MetricResult(value=None, sample_size=0)
    
    return MetricResult(
        value=statistics.mean(deltas),
        median=statistics.median(deltas),
        p95=sorted(deltas)[int(len(deltas) * 0.95)],
        sample_size=len(deltas),
    )
```

P95 matters more than mean for MTTD. A mean of 2 hours with a P95 of 48 hours means most incidents get caught fast but some slip through for days. The P95 reveals the tail risk the mean hides.

## Building a metrics practice

Metrics without action are just dashboards. Here is how I think about turning measurements into improvement:

**Weekly review.** Look at MTTD and MTTR trends. Did they improve or degrade? If degraded, what changed? New detection rules that fire late? Analyst turnover? Tooling issues?

**Per-rule hygiene.** Sort detection rules by false positive rate. The top 10 noisiest rules get reviewed monthly. Either tune them, replace them, or disable them. A disabled rule is better than one that trains analysts to ignore alerts.

**Purple team validation.** Run technique-specific exercises quarterly. Measure MTTD for each technique. Compare against the previous quarter. This is how you know if your detection engineering is working.

**Capacity planning.** If your false positive rate is 80% and each alert takes 15 minutes to investigate, you can calculate exactly how many analyst-hours you are burning on noise. That math makes the case for detection tuning investments better than any slide deck.

## The metrics I stopped tracking

**Alert volume:** replaced with false positive rate per rule. More actionable.

**Tickets closed per analyst:** replaced with escalation accuracy. Incentivizes quality over quantity.

**Coverage percentage (unvalidated):** replaced with validated coverage ratio. Only counts detections that have been tested.

**Time to acknowledge:** dropped entirely. It measures process compliance, not security outcomes.

## Closing thoughts

Good metrics are uncomfortable. They show you where your defenses are weak, where your analysts are struggling, and where your tooling falls short. That discomfort is the point. If your dashboard makes everything look green, you are probably measuring the wrong things.

The [soc-metrics-tracker](https://github.com/rumaiiis/soc-metrics-tracker) repo has the full implementation with 94 test cases. The sample data is synthetic and the metric calculations are documented in the README.
