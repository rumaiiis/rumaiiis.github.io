---
title: "PCAP Analysis: Automating Network Forensics"
date: 2026-12-07
layout: post
platform: "Blog"
writeup_type: "blog"
series: "DFIR"
event_day: "Network Forensics"
permalink: "/blog/pcap-analysis-automating-network-forensics/"
tags:
  - pcap
  - network-forensics
  - dfir
  - beaconing
  - ioc
---

# PCAP Analysis: Automating Network Forensics

Network packet captures are one of the richest evidence sources in incident response. They contain DNS queries that reveal C2 domains, HTTP requests that show data exfiltration, TLS handshakes that expose certificate anomalies, and timing patterns that identify beaconing implants.

The problem is volume. A 1GB PCAP from an hour of network traffic contains millions of packets. Manual analysis in Wireshark works for targeted investigation, but for triage -- answering "is there anything malicious in this capture?" -- you need automation.

I built [network-pcap-analyzer](https://github.com/rumaiiis/network-pcap-analyzer) to extract forensic artifacts from PCAPs automatically: DNS queries, HTTP transactions, TLS metadata, beaconing patterns, and data exfiltration indicators.

## Parsing strategy

PCAP analysis tools face a fundamental choice: parse at the packet level or reassemble at the session level.

Packet-level parsing is fast but misses context. You see individual DNS query and response packets but have to correlate them yourself. You see TCP segments but not the HTTP request they carry.

Session-level reassembly is slower but gives you complete application-layer objects. A full HTTP request with headers and body. A complete TLS handshake with certificate chain.

The analyzer uses a hybrid approach:

- **DNS** -- packet-level parsing is sufficient. Query and response are usually single packets.
- **HTTP** -- session reassembly required. Request headers and body can span multiple TCP segments.
- **TLS** -- packet-level for the ClientHello (which contains the SNI), session-level for certificate extraction.
- **Beaconing** -- flow-level timing analysis. Only needs connection timestamps and byte counts, not payload.

## DNS extraction

DNS queries are the first thing to check in any PCAP. Malware needs to resolve its C2 domain before it can communicate, and DNS queries are logged even when payload traffic is encrypted.

The extractor pulls:

- **Query name and type** -- A, AAAA, CNAME, TXT, MX records
- **Response data** -- resolved IP addresses, CNAME chains, TXT record values
- **Query source** -- which internal IP made the request
- **Timing** -- when the query happened (for timeline correlation)

Interesting patterns to flag:

```
# High entropy domain -- possible DGA (domain generation algorithm)
xk7f9a2bq.malware-c2.test  -->  198.51.100.44

# TXT record query -- possible DNS tunneling
_dmarc.legitimate.test      -->  TXT record (normal)
data.exfil-tunnel.test      -->  TXT record with base64 blob (suspicious)

# Unusually long subdomain -- possible DNS exfiltration
aGVsbG8gd29ybGQgdGhpcyBpcyBhIHRlc3Q.exfil.test  -->  NXDOMAIN
```

The tool calculates Shannon entropy for each queried domain. Domains with entropy above 3.5 and length above 20 characters get flagged as potential DGA or tunneling candidates.

## HTTP transaction extraction

For unencrypted HTTP traffic, the analyzer reassembles complete transactions:

- **Request** -- method, URL, headers (Host, User-Agent, Referer, Cookie)
- **Response** -- status code, headers (Content-Type, Content-Length, Set-Cookie)
- **Body hashing** -- SHA-256 of response bodies for IOC matching
- **File carving** -- extraction of downloaded files (PE executables, scripts, documents)

User-Agent analysis is surprisingly effective for triage. Legitimate browsers have specific, versioned User-Agent strings. Malware often uses generic strings like `Mozilla/5.0` without version details, or distinctive strings tied to specific frameworks:

```
# Normal browser
Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ...

# Suspicious -- generic without version detail
Mozilla/5.0

# Suspicious -- known framework default
python-requests/2.31.0
```

## TLS metadata extraction

Most modern C2 traffic is encrypted. You cannot read the payload, but TLS handshakes leak useful metadata:

- **Server Name Indication (SNI)** -- the domain the client requested, visible in the ClientHello
- **JA3/JA3S fingerprints** -- hashes of TLS client and server parameters that identify specific software
- **Certificate details** -- subject, issuer, validity period, SANs
- **Certificate anomalies** -- self-signed certs, expired certs, certs with IP addresses instead of domains

JA3 fingerprinting is particularly useful. Each TLS implementation generates a characteristic ClientHello based on its supported cipher suites, extensions, and elliptic curves. A Cobalt Strike beacon has a different JA3 hash than Chrome or Firefox, even though the traffic is encrypted.

```python
def compute_ja3(client_hello: bytes) -> str:
    version = extract_tls_version(client_hello)
    ciphers = extract_cipher_suites(client_hello)
    extensions = extract_extensions(client_hello)
    curves = extract_elliptic_curves(client_hello)
    points = extract_ec_point_formats(client_hello)
    
    ja3_string = f"{version},{ciphers},{extensions},{curves},{points}"
    return hashlib.md5(ja3_string.encode()).hexdigest()
```

## Beaconing detection

Beaconing is the most reliable network-level indicator of a compromised host. Implants check in with their C2 server at regular intervals, creating a distinctive timing pattern in network flows.

The detection algorithm:

1. **Group connections** by source IP and destination (IP + port)
2. **Calculate inter-arrival times** between consecutive connections in each group
3. **Compute timing statistics** -- mean, standard deviation, coefficient of variation
4. **Flag low-variance groups** -- a coefficient of variation below 0.3 with 10+ connections suggests automated beaconing

Real beacons add jitter to avoid detection. A beacon interval of 60 seconds with 10% jitter produces connections every 54-66 seconds. The coefficient of variation catches this because even with jitter, the timing is far more regular than human browsing.

```
# Human browsing pattern (high variance)
Connection intervals: 2s, 45s, 3s, 120s, 8s, 300s
Mean: 79.7s  StdDev: 112.3  CV: 1.41

# Beacon pattern (low variance)  
Connection intervals: 58s, 62s, 57s, 63s, 59s, 61s
Mean: 60.0s  StdDev: 2.4  CV: 0.04
```

The tool also checks for byte-count regularity. C2 check-ins with no tasking often transfer nearly identical amounts of data each time. If a flow shows both regular timing and regular byte counts, confidence in the beaconing verdict increases.

## Data exfiltration heuristics

Data exfiltration detection uses several heuristics:

- **Upload/download ratio** -- connections where outbound bytes significantly exceed inbound (reversed from normal browsing)
- **Large outbound transfers** -- single connections transferring more than a threshold (configurable, default 10MB) outbound
- **DNS tunneling indicators** -- high volume of TXT queries to a single domain, or queries with encoded subdomains
- **Unusual destination ports** -- outbound traffic on non-standard ports (not 80, 443, 53)

These heuristics produce false positives. Backup uploads, cloud sync, and video calls all trigger the upload ratio check. The tool scores each indicator and presents them as candidates for analyst review, not definitive alerts.

## IOC extraction pipeline

Every forensic artifact the analyzer finds feeds into an IOC extraction pipeline:

- **IP addresses** from DNS responses, HTTP connections, TLS handshakes
- **Domain names** from DNS queries, HTTP Host headers, TLS SNI, certificate SANs
- **URLs** from HTTP requests
- **File hashes** from carved files and HTTP response bodies
- **JA3 fingerprints** from TLS ClientHello messages

Output formats:

- **CSV** -- simple flat list for quick grep and spreadsheet analysis
- **JSON** -- structured output for SOAR platform ingestion
- **Timeline** -- chronological view of all extracted artifacts with timestamps

## Putting it together

A typical triage run:

```bash
# Full analysis with all extractors
pcap-analyzer analyze capture.pcap -o ./output

# Beaconing detection only
pcap-analyzer beacons capture.pcap --min-connections 10 --max-cv 0.3

# DNS extraction with entropy filtering
pcap-analyzer dns capture.pcap --min-entropy 3.5

# Generate timeline
pcap-analyzer timeline capture.pcap -o ./output/timeline.csv
```

The combined output gives an analyst a starting point: a list of suspicious domains, potential beaconing flows, anomalous HTTP user agents, and extracted IOCs. From there, targeted investigation in Wireshark can confirm or dismiss each finding.

Network forensics automation does not replace manual analysis. It narrows the search space from millions of packets to dozens of leads worth investigating.

Source: [network-pcap-analyzer](https://github.com/rumaiiis/network-pcap-analyzer)
