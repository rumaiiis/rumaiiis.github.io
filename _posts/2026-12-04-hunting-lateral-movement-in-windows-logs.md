---
title: "Hunting Lateral Movement in Windows Logs"
date: 2026-12-04
layout: post
platform: "Lab"
writeup_type: "seasonal"
series: "Investigation Walkthroughs"
event_day: "Case 4"
permalink: "/writeups/investigations/hunting-lateral-movement-windows-logs/"
tags:
  - dfir
  - windows
  - lateral-movement
  - event-logs
---

# Hunting Lateral Movement in Windows Logs

## Scenario

The SOC received a high-severity alert from the EDR: credential dumping activity detected on a domain controller. Initial triage confirmed LSASS memory access from a non-standard process. The question now is how far the attacker moved laterally across the Windows domain before the alert fired.

This walkthrough covers lateral movement hunting through Windows Security, System, and Sysmon event logs. The technique applies whether you are parsing raw EVTX files with a tool like [evtx-triage](https://github.com/rumaiiis/evtx-triage) or querying a SIEM like Sentinel.

## Environment

| Asset | Detail |
|-------|--------|
| Domain | `corp.example.test` |
| DC | `DC01.corp.example.test` (192.0.2.10) |
| Compromised workstation | `WS-FIN-07.corp.example.test` (192.0.2.87) |
| Attacker staging server | `198.51.100.44` |
| Alert timestamp | 2026-11-20 09:47 UTC |

## Identifying the Pivot Point

The EDR alert pointed to `WS-FIN-07` as the initial compromised host. We start by looking at network logons originating from that machine across all domain-joined hosts.

### Event ID 4624: Network Logons

Type 3 (network) logons from the compromised host tell us where the attacker connected.

```text
Event ID:    4624
Logon Type:  3
Source IP:   192.0.2.87
Target Host: DC01
Account:     CORP\svc-backup
Time:        2026-11-20 09:38:12 UTC
```

```text
Event ID:    4624
Logon Type:  3
Source IP:   192.0.2.87
Target Host: FS01
Account:     CORP\svc-backup
Time:        2026-11-20 09:39:45 UTC
```

```text
Event ID:    4624
Logon Type:  3
Source IP:   192.0.2.87
Target Host: SQL01
Account:     CORP\j.admin
Time:        2026-11-20 09:41:03 UTC
```

Three hosts received network logons from `WS-FIN-07` in the nine minutes before the EDR alert. The `svc-backup` account is a service account that should not originate interactive or network logons from a workstation.

### Event ID 4648: Explicit Credential Logons

4648 events show when a process authenticates with credentials different from the logged-on user. This is the clearest signal for pass-the-hash and pass-the-ticket.

```text
Event ID:    4648
Subject:     CORP\m.chen
Target:      CORP\svc-backup
Target Host: DC01 (192.0.2.10)
Process:     C:\Windows\System32\cmd.exe
Time:        2026-11-20 09:37:58 UTC
```

User `m.chen` on `WS-FIN-07` launched cmd.exe using `svc-backup` credentials. This is the pivot -- the attacker harvested the service account credential and used it to authenticate outbound.

## Detecting PsExec Activity

### Event ID 7045: Service Installation

PsExec works by copying an executable to the target and installing it as a service. Event ID 7045 in the System log records service creation.

```text
Event ID:     7045
Service Name: PSEXESVC
Image Path:   %SystemRoot%\PSEXESVC.exe
Account:      LocalSystem
Host:         DC01
Time:         2026-11-20 09:38:14 UTC
```

```text
Event ID:     7045
Service Name: PSEXESVC
Image Path:   %SystemRoot%\PSEXESVC.exe
Account:      LocalSystem
Host:         FS01
Time:         2026-11-20 09:39:47 UTC
```

Default PsExec service name `PSEXESVC` on both DC01 and FS01. Attackers sometimes rename this, but here they used defaults.

### Event ID 4688: Process Creation

On DC01, the process creation log shows what ran under the PsExec service:

```text
Event ID:        4688
New Process:     C:\Windows\System32\cmd.exe
Parent Process:  C:\Windows\PSEXESVC.exe
Account:         CORP\svc-backup
Command Line:    cmd.exe /c "whoami && ipconfig /all && net group \"Domain Admins\" /domain"
Time:            2026-11-20 09:38:22 UTC
```

Reconnaissance commands executed on the domain controller via PsExec. The attacker enumerated domain admin group membership.

```text
Event ID:        4688
New Process:     C:\Windows\System32\rundll32.exe
Parent Process:  C:\Windows\PSEXESVC.exe
Account:         CORP\svc-backup
Command Line:    rundll32.exe C:\Windows\Temp\comsvcs.dll, MiniDump 672 C:\Windows\Temp\lsass.dmp full
Time:            2026-11-20 09:46:55 UTC
```

This is the LSASS dump that triggered the EDR alert. The attacker used comsvcs.dll MiniDump technique to dump LSASS memory via PsExec.

## WMI-Based Lateral Movement

The SQL01 connection used a different technique. No PsExec service was installed, but Sysmon Event ID 1 on SQL01 shows:

```text
Sysmon Event ID: 1
Image:           C:\Windows\System32\wbem\WmiPrvSE.exe
Parent:          C:\Windows\System32\svchost.exe
Command Line:    C:\Windows\System32\wbem\WmiPrvSE.exe -secured -Embedding
User:            CORP\j.admin
Time:            2026-11-20 09:41:05 UTC
```

Followed by:

```text
Sysmon Event ID: 1
Image:           C:\Windows\System32\cmd.exe
Parent:          C:\Windows\System32\wbem\WmiPrvSE.exe
Command Line:    cmd.exe /Q /c "dir \\SQL01\C$\Users\ > C:\Windows\Temp\enum.txt 2>&1"
User:            CORP\j.admin
Time:            2026-11-20 09:41:12 UTC
```

WMI process call create -- cmd.exe spawned by WmiPrvSE.exe is the signature. The `j.admin` account was likely harvested from the LSASS dump on the first workstation.

## RDP Lateral Movement

After the PsExec activity, Event ID 4624 Type 10 (RemoteInteractive) appeared on FS01:

```text
Event ID:    4624
Logon Type:  10
Source IP:   192.0.2.10
Account:     CORP\administrator
Target Host: FS01
Time:        2026-11-20 09:52:31 UTC
```

The attacker RDP'd from DC01 to FS01 using the domain administrator account -- credentials likely extracted from the LSASS dump on DC01. Source IP 192.0.2.10 is the domain controller, confirming the hop chain.

## Attack Timeline

| Time (UTC) | Event | Host | Technique |
|------------|-------|------|-----------|
| 09:37:58 | Explicit credential use (svc-backup) | WS-FIN-07 | Credential abuse |
| 09:38:12 | Network logon to DC01 | DC01 | PsExec |
| 09:38:14 | PSEXESVC service installed | DC01 | PsExec |
| 09:38:22 | Recon commands via PsExec | DC01 | Discovery |
| 09:39:45 | Network logon to FS01 | FS01 | PsExec |
| 09:39:47 | PSEXESVC service installed | FS01 | PsExec |
| 09:41:03 | Network logon to SQL01 | SQL01 | WMI |
| 09:41:12 | WMI command execution | SQL01 | WMI |
| 09:46:55 | LSASS dump via comsvcs.dll | DC01 | Credential dumping |
| 09:47:00 | EDR alert fires | DC01 | Detection |
| 09:52:31 | RDP from DC01 to FS01 | FS01 | RDP lateral move |

The attacker reached three additional hosts in under 15 minutes. The EDR caught the LSASS dump but missed the initial PsExec and WMI activity.

## Detection Rules

These patterns map to Sigma rules in [detection-as-code](https://github.com/rumaiiis/detection-as-code) and KQL analytics in [sentinel-defender-lab](https://github.com/rumaiiis/sentinel-defender-lab):

**PsExec Service Installation:**
```yaml
detection:
  selection:
    EventID: 7045
    ServiceName|contains:
      - 'PSEXESVC'
      - 'PAExec'
  condition: selection
```

**LSASS Access via comsvcs.dll:**
```yaml
detection:
  selection:
    EventID: 4688
    CommandLine|contains|all:
      - 'comsvcs'
      - 'MiniDump'
  condition: selection
```

**WMI Remote Process Creation:**
```yaml
detection:
  selection:
    EventID: 1
    ParentImage|endswith: '\WmiPrvSE.exe'
    Image|endswith: '\cmd.exe'
  condition: selection
```

## Indicators of Compromise

```text
# Accounts
CORP\svc-backup   -- service account used for PsExec lateral movement
CORP\j.admin      -- admin account used for WMI lateral movement
CORP\administrator -- domain admin used for RDP hop

# Hosts touched
DC01 (192.0.2.10)   -- PsExec, LSASS dump
FS01 (192.0.2.15)   -- PsExec, RDP
SQL01 (192.0.2.20)  -- WMI

# Artifacts
C:\Windows\PSEXESVC.exe          -- PsExec service binary
C:\Windows\Temp\lsass.dmp        -- LSASS memory dump
C:\Windows\Temp\enum.txt         -- recon output
```

## Lessons

- PsExec with default service name is trivial to detect via Event ID 7045. Renamed variants need broader service creation monitoring.
- Event ID 4648 is underrated. It directly reveals credential misuse without needing to correlate source and destination logs.
- WMI lateral movement leaves lighter footprints than PsExec. Without Sysmon, the only signal is the 4624 Type 3 logon.
- The nine-minute gap between first lateral movement and EDR alert gave the attacker full domain admin access. Detecting service installation and explicit credential use would have cut response time significantly.
