---
title: "Reconstructing Process Trees from Sysmon Logs"
date: 2026-11-26
layout: post
platform: "Blog"
writeup_type: "blog"
series: "DFIR"
event_day: "Sysmon Analysis"
permalink: "/blog/reconstructing-process-trees-from-sysmon-logs/"
tags:
  - sysmon
  - dfir
  - evtx
  - process-tree
  - incident-response
---

# Reconstructing Process Trees from Sysmon Logs

When you're triaging a compromised Windows host, one of the first questions is "what ran, and what spawned it?" A flat list of process creation events tells you something, but a tree tells you the story. You can see that `cmd.exe` was spawned by `outlook.exe` (macro execution), which then launched `powershell.exe` (download cradle), which dropped and ran `svc.exe` (payload).

I built process tree reconstruction into [evtx-triage](https://github.com/rumaiiis/evtx-triage) after getting tired of manually tracing parent PIDs through thousands of Event ID 1 records.

## What you need

Sysmon Event ID 1 (Process Create) gives you everything:

```
EventID: 1
UtcTime: 2026-11-15 14:23:17.442
ProcessGuid: {abc12345-1234-6789-0000-000000001234}
ProcessId: 4892
Image: C:\Windows\System32\cmd.exe
CommandLine: cmd.exe /c whoami
ParentProcessGuid: {abc12345-1234-6789-0000-000000001100}
ParentProcessId: 7120
ParentImage: C:\Program Files\Microsoft Office\root\Office16\OUTLOOK.EXE
ParentCommandLine: "C:\Program Files\Microsoft Office\root\Office16\OUTLOOK.EXE"
User: YOURORG\jdoe
IntegrityLevel: Medium
```

The key fields are `ProcessGuid`, `ParentProcessGuid`, `Image`, and `CommandLine`. GUIDs are more reliable than PIDs for linking parent-child relationships because PIDs get reused.

## Building the tree

The algorithm is simple:

1. Parse all Event ID 1 records into a dictionary keyed by ProcessGuid
2. For each process, look up its ParentProcessGuid in the dictionary
3. Build a tree where each node's children are processes whose parent GUID matches

```python
from collections import defaultdict
from dataclasses import dataclass, field
from typing import Optional

@dataclass
class ProcessNode:
    guid: str
    pid: int
    image: str
    commandline: str
    user: str
    timestamp: str
    parent_guid: str
    children: list["ProcessNode"] = field(default_factory=list)

def build_tree(events: list[dict]) -> list[ProcessNode]:
    nodes: dict[str, ProcessNode] = {}
    for ev in events:
        if ev.get("EventID") != 1:
            continue
        node = ProcessNode(
            guid=ev["ProcessGuid"],
            pid=int(ev["ProcessId"]),
            image=ev["Image"],
            commandline=ev.get("CommandLine", ""),
            user=ev.get("User", ""),
            timestamp=ev.get("UtcTime", ""),
            parent_guid=ev.get("ParentProcessGuid", ""),
        )
        nodes[node.guid] = node

    roots = []
    for node in nodes.values():
        parent = nodes.get(node.parent_guid)
        if parent:
            parent.children.append(node)
        else:
            roots.append(node)

    return roots
```

Processes whose parent GUID isn't in the dataset become root nodes. This happens when the parent started before Sysmon logging began, or when you're working with a partial log export.

## What the output looks like

```
$ evtx-triage analyze --process-tree evidence/compromised-host.evtx

Process Tree (14 processes, 3 roots):
─────────────────────────────────────

OUTLOOK.EXE (PID 7120) YOURORG\jdoe  14:23:12
├── cmd.exe (PID 4892) "cmd.exe /c whoami"  14:23:17
├── powershell.exe (PID 5104) "powershell -enc SQBFAFg..."  14:23:19
│   ├── svc.exe (PID 6200) "C:\Users\jdoe\AppData\Local\Temp\svc.exe"  14:23:24
│   │   ├── net.exe (PID 6312) "net user /domain"  14:23:31
│   │   ├── nltest.exe (PID 6440) "nltest /dclist:"  14:23:33
│   │   └── cmd.exe (PID 6588) "cmd.exe /c reg add HKCU\..."  14:24:01
│   └── certutil.exe (PID 5280) "certutil -urlcache -f http://..."  14:23:22
└── cmd.exe (PID 5500) "cmd.exe /c dir \\198.51.100.20\c$"  14:25:44

svchost.exe (PID 1024) NT AUTHORITY\SYSTEM  14:20:00
└── wmiprvse.exe (PID 3456) "wmiprvse.exe -secured"  14:25:50
    └── cmd.exe (PID 7800) "cmd.exe /c schtasks /create ..."  14:25:52
```

That tree immediately tells you the attack flow: Outlook spawned a command shell and PowerShell (macro), PowerShell downloaded a payload with certutil and ran it, the payload did discovery (net, nltest) and added persistence (registry). There's also a separate WMI execution chain suggesting lateral movement.

## Suspicious patterns to flag

Not every process tree is malicious. The useful part is knowing which shapes to look for:

**Office spawning shells** -- `WINWORD.EXE` or `OUTLOOK.EXE` as parent of `cmd.exe`, `powershell.exe`, `wscript.exe`, or `mshta.exe`. This is almost always a macro or exploit.

**Encoded PowerShell** -- any `powershell.exe` with `-enc`, `-encodedcommand`, or base64-looking arguments. Legitimate scripts rarely encode their commands.

**Living-off-the-land chains** -- `certutil.exe`, `bitsadmin.exe`, `mshta.exe`, or `rundll32.exe` downloading or executing from temp paths. The binary is legitimate; the usage isn't.

**Deep nesting** -- a tree 5+ levels deep starting from a user process usually means multi-stage execution. Normal user activity rarely goes beyond 2-3 levels.

```python
SUSPICIOUS_PARENTS = {
    "winword.exe", "excel.exe", "outlook.exe",
    "powerpnt.exe", "mshta.exe",
}
SUSPICIOUS_CHILDREN = {
    "cmd.exe", "powershell.exe", "wscript.exe",
    "cscript.exe", "mshta.exe", "rundll32.exe",
}

def flag_suspicious(node: ProcessNode) -> list[str]:
    findings = []
    parent_name = node.image.rsplit("\\", 1)[-1].lower()
    for child in node.children:
        child_name = child.image.rsplit("\\", 1)[-1].lower()
        if parent_name in SUSPICIOUS_PARENTS and child_name in SUSPICIOUS_CHILDREN:
            findings.append(
                f"Office app {parent_name} spawned {child_name} "
                f"(PID {child.pid}) at {child.timestamp}"
            )
    return findings
```

## Combining with other event types

Process trees get more useful when you correlate them with other Sysmon events:

- **Event ID 3 (Network Connection)** -- which processes made outbound connections? Map the ProcessGuid back to your tree to see if the payload phoned home.
- **Event ID 11 (File Create)** -- what files did each process drop? Useful for finding the payload path.
- **Event ID 13 (Registry Value Set)** -- persistence mechanisms. Match the ProcessGuid to see which stage of the attack added the run key.

```bash
# full triage with process tree and lateral movement detection
evtx-triage analyze evidence/compromised-host.evtx \
    --process-tree \
    --lateral-movement \
    --ioc-extract \
    -o ./output
```

The HTML report renders the tree visually with color-coded severity -- red for high-confidence malicious chains, yellow for suspicious patterns that need manual review, and grey for benign system processes.

## Limitations

Process trees from Sysmon logs have gaps:

- If Sysmon wasn't running when a process started, you won't have its creation event. The parent link breaks and you get orphaned subtrees.
- PID reuse can cause false parent-child links if you're matching on PIDs instead of GUIDs. Always prefer GUIDs.
- Heavily packed malware might inject into existing processes (Event ID 8, CreateRemoteThread) rather than spawning new ones. The tree won't show this -- you need to correlate with injection events separately.
- Short-lived processes that start and stop between Sysmon polling intervals might not generate events at all.

Despite these gaps, process trees are one of the fastest ways to understand what happened on a compromised host. Five minutes with a tree beats an hour scrolling through raw events.

The full implementation is in [evtx-triage](https://github.com/rumaiiis/evtx-triage), including SVG tree export and ATT&CK technique mapping for flagged patterns.

---

*Rumais PP -- Detection Engineer -- [rumaiiis.github.io](https://rumaiiis.github.io)*
