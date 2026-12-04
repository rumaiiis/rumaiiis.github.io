---
title: "YARA Rule Performance: Finding and Fixing Slow Rules"
date: 2026-11-27
layout: post
platform: "Blog"
writeup_type: "blog"
series: "Detection"
event_day: "YARA Performance"
permalink: "/blog/yara-rule-performance-finding-and-fixing-slow-rules/"
tags:
  - yara
  - detection
  - malware
  - performance
  - tuning
---

# YARA Rule Performance: Finding and Fixing Slow Rules

YARA rules are deceptively easy to write and surprisingly easy to write badly. A rule that works fine against 10 test samples can grind to a halt when you run it against a 500GB file share during an incident. I've seen a single poorly written rule add 40 minutes to a scan that should have taken 5.

After running into this enough times, I added a performance profiler to [yara-forge](https://github.com/rumaiiis/yara-forge). Here's what I've learned about what makes rules slow and how to fix them.

## Why rules get slow

YARA scans files by searching for string patterns and evaluating conditions. The scanning engine is fast, but it's not magic. Three things kill performance:

**1. Regex without anchors**

```
rule bad_example {
    strings:
        $s1 = /[a-zA-Z]{3,50}\.exe/
    condition:
        $s1
}
```

This regex matches any 3-50 letter string followed by `.exe`. YARA has to test this pattern at every byte offset in the file. On a 100MB binary, that's 100 million potential match positions.

The fix is to add a literal anchor that YARA's atom extraction can use:

```
rule better_example {
    strings:
        $s1 = /[a-zA-Z]{3,50}\.exe\x00/
    condition:
        $s1
}
```

Adding `\x00` (null terminator) gives YARA a fixed byte to search for first. It finds the null bytes, then checks the regex backward. Much faster.

**2. Too many short strings**

```
rule bad_strings {
    strings:
        $a = "cmd"
        $b = "exe"
        $c = "tmp"
        $d = "run"
    condition:
        3 of them
}
```

Three-character strings match everywhere. The word "example" contains "exe". The word "trumpet" contains "tmp". YARA spends most of its time evaluating false positives from short atom matches.

Minimum string length should be 4 bytes, ideally 6+:

```
rule better_strings {
    strings:
        $a = "cmd.exe /c" nocase
        $b = "\\Temp\\" nocase
        $c = "rundll32" nocase
        $d = "powershell -" nocase
    condition:
        3 of them
}
```

**3. Expensive conditions**

```
rule expensive_condition {
    strings:
        $mz = "MZ"
    condition:
        $mz at 0 and
        for any i in (0..filesize) : (
            uint8(i) == 0xCC
        )
}
```

That `for any i in (0..filesize)` loop iterates over every byte. On large files this takes seconds per file. If you need to scan for a byte pattern, use a string match instead of a loop.

## Profiling your rules

The profiler in yara-forge times each rule against a sample set:

```bash
$ yara-forge profile --rules rules/ --samples samples/ --iterations 3

Rule Performance Report (avg of 3 runs):
───────────────────────────────────────────────────────
Rule                              Avg (ms)   Status
───────────────────────────────────────────────────────
ransomware_note_patterns            1.2      OK
cobalt_strike_beacon_config         2.8      OK
mimikatz_strings                    3.1      OK
generic_webshell_detector          48.7      SLOW
obfuscated_powershell_regex       312.4      CRITICAL
───────────────────────────────────────────────────────

2 rules above threshold (10ms). See report for details.
```

Anything above 10ms per file is worth investigating. Above 100ms and it's actively hurting your scan times.

The profiler breaks down where time is spent:

```
obfuscated_powershell_regex:
  String matching:  289.1ms (92.5%)
  Condition eval:    23.3ms (7.5%)
  
  Slow strings:
    $b64 = /[A-Za-z0-9+\/]{100,}/     <- no fixed atoms
    $enc = /\-[Ee][Nn][Cc][Oo][Dd]/   <- short alternation
```

## Common fixes

**Replace broad regex with hex patterns**

Before:
```
$shellcode = /(\x90){10,}/
```

After:
```
$shellcode = { 90 90 90 90 90 90 90 90 90 90 }
```

Hex strings are faster because YARA can extract fixed byte sequences for initial matching.

**Add `fullword` to short strings**

```
$s1 = "cmd" fullword
```

The `fullword` modifier requires word boundaries around the match, eliminating false hits inside longer strings. Doesn't work for all cases but significantly reduces match noise.

**Use `filesize` guards**

```
condition:
    filesize < 5MB and
    $mz at 0 and
    4 of ($s*)
```

Adding `filesize < 5MB` lets YARA skip large files entirely. If you're looking for a 200KB dropper, there's no reason to scan a 2GB database dump.

**Limit loop ranges**

Before:
```
for any i in (0..filesize) : ( uint16(i) == 0x5A4D )
```

After:
```
for any i in (0..1024) : ( uint16(i) == 0x5A4D )
```

If you know the pattern should appear in the first KB, don't scan the whole file.

## Auto-fixing common issues

The `autofix` command in yara-forge handles the mechanical fixes:

```bash
$ yara-forge autofix --rules rules/

Fixed 7 issues in 4 rules:
  generic_webshell_detector.yar:
    [+] Added missing 'author' metadata
    [+] Added missing 'date' metadata
    [+] Renamed duplicate string $s1 -> $s1_path
  obfuscated_powershell_regex.yar:
    [+] Added missing 'description' metadata
  packed_binary_detector.yar:
    [+] Added filesize guard (< 10MB)
    [+] Added missing 'severity' metadata
  credential_harvester.yar:
    [+] Renamed duplicate string $a -> $a_registry
```

It won't rewrite your regex patterns -- that requires understanding what you're detecting. But it handles metadata gaps, duplicate string names, and missing filesize guards.

## A testing workflow

Here's the workflow I follow before deploying any new rule:

1. **Write the rule** against known samples
2. **Profile it** against a mixed sample set (clean files + malware)
3. **Check for false positives** by running against a directory of clean system files
4. **Auto-fix** metadata and naming issues
5. **Review the dependency graph** to see if strings overlap with existing rules

```bash
# full workflow
yara-forge generate --input samples/new_family/ --output rules/new_family.yar
yara-forge score rules/new_family.yar
yara-forge profile --rules rules/new_family.yar --samples samples/mixed/
yara-forge scan --rules rules/new_family.yar --target /path/to/clean/files
yara-forge autofix --rules rules/new_family.yar
yara-forge depgraph --rules rules/ --output deps.svg
```

The score command grades rules A through F based on string quality, condition complexity, and metadata completeness. Anything below a C should get a second look before it goes into production.

## Results

After profiling and fixing the rules in one of my deployments:

- Total scan time for a 50GB share dropped from 47 minutes to 11 minutes
- Two rules were responsible for 73% of total scan time
- One rule was dropped entirely -- it had a broad regex that was functionally equivalent to a simpler hex pattern
- Zero detection loss from the changes

Performance isn't a nice-to-have for YARA rules. During an active incident, the difference between an 11-minute scan and a 47-minute scan is the difference between containing the threat before it spreads and watching it propagate while you wait.

All of this -- profiling, auto-fix, dependency graphs, quality scoring -- is in the [yara-forge](https://github.com/rumaiiis/yara-forge) repo.

---

*Rumais PP -- Detection Engineer -- [rumaiiis.github.io](https://rumaiiis.github.io)*
