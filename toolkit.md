---
layout: page
title: Toolkit
permalink: /toolkit/
description: 27 open-source security tools covering detection engineering, threat intelligence, forensics, cloud security, SOC operations, purple teaming, and emerging threat domains.
---
<header class="page-hero">
  <p class="eyebrow">$ find ./tools -type f -name "*.py" | wc -l  # 27 repositories</p>
  <h1>Security Toolkit</h1>
  <p class="lede">Open-source tools I've built for detection engineering, threat intel, incident response, cloud security, adversary emulation, and emerging security domains. All MIT-licensed, tested, and Dockerized.</p>
</header>

<div class="filters" role="toolbar" aria-label="Filter tools">
  <button type="button" class="filter is-on" data-filter="all" aria-pressed="true">All <span>27</span></button>
  <button type="button" class="filter" data-filter="tk-detection" aria-pressed="false">Detection <span>6</span></button>
  <button type="button" class="filter" data-filter="tk-intel" aria-pressed="false">Threat Intel <span>4</span></button>
  <button type="button" class="filter" data-filter="tk-forensics" aria-pressed="false">Forensics & IR <span>3</span></button>
  <button type="button" class="filter" data-filter="tk-cloud" aria-pressed="false">Cloud & Infra <span>5</span></button>
  <button type="button" class="filter" data-filter="tk-ops" aria-pressed="false">SOC Ops <span>2</span></button>
  <button type="button" class="filter" data-filter="tk-purple" aria-pressed="false">Purple Team <span>4</span></button>
  <button type="button" class="filter" data-filter="tk-emerging" aria-pressed="false">Emerging <span>3</span></button>
</div>

<section class="section section--tight">
<header class="sec-head"><p class="sec-head__idx mono">$ cat detection-engineering.yml</p><h2>Detection Engineering</h2></header>
<div class="toolkit-table" data-group="tk-detection">
<table>
<thead><tr><th>Tool</th><th>What it does</th><th>Stack</th></tr></thead>
<tbody>
<tr>
  <td><a href="https://github.com/rumaiiis/detection-as-code"><strong>detection-as-code</strong></a></td>
  <td>Sigma rule CI pipeline -- lint, test against attack samples, convert to KQL/SPL/Lucene, measure ATT&CK coverage</td>
  <td><span class="mono">Python, Sigma, pySigma</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/sigma-rule-generator"><strong>sigma-rule-generator</strong></a></td>
  <td>Generate Sigma detection rules from raw event samples with quality scoring and ATT&CK enrichment</td>
  <td><span class="mono">Python, Sigma</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/ai-agent-detection-pack"><strong>ai-agent-detection-pack</strong></a></td>
  <td>24 detection rules for LLM-driven attack agents -- prompt injection, model exfiltration, training data poisoning</td>
  <td><span class="mono">Sigma, KQL</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/sentinel-coverage-dashboard"><strong>sentinel-coverage-dashboard</strong></a></td>
  <td>Map Sentinel analytics rules to MITRE ATT&CK, identify coverage gaps, track improvement over time</td>
  <td><span class="mono">Python, KQL</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/sentinel-defender-lab"><strong>sentinel-defender-lab</strong></a></td>
  <td>Bicep templates for deploying Sentinel + Defender lab environments with analytics rules and data connectors</td>
  <td><span class="mono">Bicep, Python</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/threat-hunting-workbench"><strong>threat-hunting-workbench</strong></a></td>
  <td>Structured threat hunting management -- hypothesis tracking, evidence collection, KQL/SPL/Sigma query generation, hunt playbooks with ATT&CK mapping</td>
  <td><span class="mono">Python, SQLite</span></td>
</tr>
</tbody>
</table>
</div>
</section>

<section class="section section--tight">
<header class="sec-head"><p class="sec-head__idx mono">$ cat threat-intel.yml</p><h2>Threat Intelligence</h2></header>
<div class="toolkit-table" data-group="tk-intel">
<table>
<thead><tr><th>Tool</th><th>What it does</th><th>Stack</th></tr></thead>
<tbody>
<tr>
  <td><a href="https://github.com/rumaiiis/threat-intel-aggregator"><strong>threat-intel-aggregator</strong></a></td>
  <td>Pull IOCs from 4 feeds + 42 RSS sources, deduplicate, score, export as STIX 2.1 / Sentinel TI / CSV</td>
  <td><span class="mono">Python, SQLite, STIX</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/phish-analyzer"><strong>phish-analyzer</strong></a></td>
  <td>Phishing email triage -- header analysis, URL reputation, IOC extraction, campaign clustering</td>
  <td><span class="mono">Python</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/yara-forge"><strong>yara-forge</strong></a></td>
  <td>YARA rule development workbench -- generate, lint, test, scan, profile performance, auto-fix issues</td>
  <td><span class="mono">Python, YARA</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/malware-config-extractor"><strong>malware-config-extractor</strong></a></td>
  <td>Extract C2 configurations from malware samples with YARA classification and infrastructure mapping</td>
  <td><span class="mono">Python, YARA</span></td>
</tr>
</tbody>
</table>
</div>
</section>

<section class="section section--tight">
<header class="sec-head"><p class="sec-head__idx mono">$ cat forensics-ir.yml</p><h2>Forensics & IR</h2></header>
<div class="toolkit-table" data-group="tk-forensics">
<table>
<thead><tr><th>Tool</th><th>What it does</th><th>Stack</th></tr></thead>
<tbody>
<tr>
  <td><a href="https://github.com/rumaiiis/evtx-triage"><strong>evtx-triage</strong></a></td>
  <td>Windows EVTX triage -- detection mapping, process tree reconstruction, lateral movement analysis, IOC extraction</td>
  <td><span class="mono">Python</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/network-pcap-analyzer"><strong>network-pcap-analyzer</strong></a></td>
  <td>PCAP analysis with beacon detection, DNS tunneling identification, protocol anomaly scoring</td>
  <td><span class="mono">Python, Scapy</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/ir-playbook-runner"><strong>ir-playbook-runner</strong></a></td>
  <td>Incident response playbook automation with branching logic, evidence tracking, and post-incident review</td>
  <td><span class="mono">Python</span></td>
</tr>
</tbody>
</table>
</div>
</section>

<section class="section section--tight">
<header class="sec-head"><p class="sec-head__idx mono">$ cat cloud-infra.yml</p><h2>Cloud & Infrastructure</h2></header>
<div class="toolkit-table" data-group="tk-cloud">
<table>
<thead><tr><th>Tool</th><th>What it does</th><th>Stack</th></tr></thead>
<tbody>
<tr>
  <td><a href="https://github.com/rumaiiis/cloud-audit-toolkit"><strong>cloud-audit-toolkit</strong></a></td>
  <td>Cloud security auditing with CIS benchmark mapping, risk scoring, and remediation script generation</td>
  <td><span class="mono">Python</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/container-security-scanner"><strong>container-security-scanner</strong></a></td>
  <td>Scan Dockerfiles and Kubernetes manifests for misconfigurations, generate SBOM and fix suggestions</td>
  <td><span class="mono">Python</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/entra-posture-audit"><strong>entra-posture-audit</strong></a></td>
  <td>Microsoft Entra ID security posture checks -- conditional access gaps, PIM audit, risk scoring</td>
  <td><span class="mono">Python</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/log-source-monitor"><strong>log-source-monitor</strong></a></td>
  <td>SIEM log source health monitoring -- volume anomalies, ingestion gaps, SLA compliance tracking</td>
  <td><span class="mono">Python</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/ad-security-auditor"><strong>ad-security-auditor</strong></a></td>
  <td>Active Directory security auditor via LDAP -- 50+ checks for Kerberos, delegation, ACLs, AD CS, stale accounts. CIS Benchmark and ATT&CK mapping</td>
  <td><span class="mono">Python, LDAP</span></td>
</tr>
</tbody>
</table>
</div>
</section>

<section class="section section--tight">
<header class="sec-head"><p class="sec-head__idx mono">$ cat soc-ops.yml</p><h2>SOC Operations</h2></header>
<div class="toolkit-table" data-group="tk-ops">
<table>
<thead><tr><th>Tool</th><th>What it does</th><th>Stack</th></tr></thead>
<tbody>
<tr>
  <td><a href="https://github.com/rumaiiis/soc-metrics-tracker"><strong>soc-metrics-tracker</strong></a></td>
  <td>SOC performance metrics -- MTTD, MTTR, analyst benchmarks, shift coverage analysis, SLA tracking</td>
  <td><span class="mono">Python, SQLite</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/honeypot-logger"><strong>honeypot-logger</strong></a></td>
  <td>Lightweight honeypot with SSH, HTTP, SMB listeners, attacker fingerprinting, and session replay</td>
  <td><span class="mono">Python</span></td>
</tr>
</tbody>
</table>
</div>
</section>

<section class="section section--tight">
<header class="sec-head"><p class="sec-head__idx mono">$ cat purple-team.yml</p><h2>Purple Team</h2></header>
<div class="toolkit-table" data-group="tk-purple">
<table>
<thead><tr><th>Tool</th><th>What it does</th><th>Stack</th></tr></thead>
<tbody>
<tr>
  <td><a href="https://github.com/rumaiiis/attack-simulation-framework"><strong>attack-simulation-framework</strong></a></td>
  <td>Agent-based adversary emulation -- MITRE ATT&CK technique library, campaign playbooks, detection gap scoring</td>
  <td><span class="mono">Python, Flask</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/attack-path-mapper"><strong>attack-path-mapper</strong></a></td>
  <td>Map and score attack paths through Active Directory with risk analysis and what-if simulation</td>
  <td><span class="mono">Python</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/security-toolkit-demo"><strong>security-toolkit-demo</strong></a></td>
  <td>Integration demos chaining tools into full incident response, insider threat, and supply chain pipelines</td>
  <td><span class="mono">Python</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/security-platform"><strong>security-platform</strong></a></td>
  <td>Orchestration layer chaining 27 tools into automated workflows -- attack-to-detect, posture dashboards, incident pipelines</td>
  <td><span class="mono">Python</span></td>
</tr>
</tbody>
</table>
</div>
</section>

<section class="section section--tight">
<header class="sec-head"><p class="sec-head__idx mono">$ cat emerging-threats.yml</p><h2>Emerging Threats</h2></header>
<div class="toolkit-table" data-group="tk-emerging">
<table>
<thead><tr><th>Tool</th><th>What it does</th><th>Stack</th></tr></thead>
<tbody>
<tr>
  <td><a href="https://github.com/rumaiiis/ransomware-readiness-assessor"><strong>ransomware-readiness-assessor</strong></a></td>
  <td>Questionnaire-based ransomware readiness assessment -- 70 checks across 8 categories, NIST CSF and CIS Controls mapping, weighted scoring, HTML reports</td>
  <td><span class="mono">Python</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/llm-security-scanner"><strong>llm-security-scanner</strong></a></td>
  <td>Blue-team LLM/AI application security scanner -- 90+ tests for prompt injection, data leakage, PII exposure, jailbreak resistance, RAG poisoning. OWASP LLM Top 10 mapping</td>
  <td><span class="mono">Python</span></td>
</tr>
<tr>
  <td><a href="https://github.com/rumaiiis/supply-chain-analyzer"><strong>supply-chain-analyzer</strong></a></td>
  <td>Dependency security scanner -- typosquatting detection, maintainer compromise signals, abandoned packages, vulnerability checks, license risk analysis</td>
  <td><span class="mono">Python</span></td>
</tr>
</tbody>
</table>
</div>
</section>

<section class="section section--tight">
<header class="sec-head"><p class="sec-head__idx mono">$ echo "all tools MIT-licensed"</p><h2>Usage</h2></header>
<div class="stack">
  <div class="stack__row">
    <p>Every tool ships with a Dockerfile, Makefile, CI pipeline, and synthetic test data. Clone any repo and run <code>make install && make test</code> to get started. The top 6 repos have full <a href="https://github.com/rumaiiis?tab=repositories">MkDocs documentation sites</a>.</p>
  </div>
</div>
</section>
