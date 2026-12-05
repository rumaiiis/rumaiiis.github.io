---
layout: post
title: "Supply Chain Security Beyond CVEs"
date: 2026-12-10
categories: [security, supply-chain]
tags: [supply-chain, typosquatting, dependencies, npm, pypi]
---

When people talk about dependency security, they usually mean CVE scanning. Tools like `pip audit` and `npm audit` check your lockfile against known vulnerability databases and flag anything with a published advisory. That's table stakes -- but it misses entire categories of supply chain risk.

## The risks CVE scanners don't catch

**Typosquatting.** An attacker publishes `reqeusts` on PyPI and waits for someone to mistype `requests` in their requirements file. The package installs fine, runs the legitimate library's code, and also phones home with environment variables. No CVE will ever be filed for this because the malicious package isn't a vulnerability in a legitimate dependency -- it's a wholly separate package designed to be confused with one.

**Maintainer compromise.** A popular package's sole maintainer goes quiet for a year. Someone contacts them, offers to "help maintain" the project, and gets commit access. The next release includes a postinstall script that exfiltrates SSH keys. By the time anyone notices, 50,000 projects have pulled the update. This has happened repeatedly -- `event-stream`, `ua-parser-js`, `colors.js`.

**Abandoned packages.** A dependency you rely on hasn't been updated in two years, has 200 open issues, and the CI badges show failing builds. It probably works fine today, but if a vulnerability is found in it, nobody is going to patch it. You're carrying a risk that grows over time.

**License risk.** That utility library you pulled in for one function? It's AGPL-licensed, which means your proprietary application now has copyleft obligations. License scanning often gets skipped in security-focused reviews, but legal exposure is real exposure.

## Checking for these

I built [supply-chain-analyzer](https://github.com/rumaiiis/supply-chain-analyzer) to cover these blind spots:

```bash
# Scan a requirements.txt
supply-chain scan --file requirements.txt -o report.html

# Scan an entire project directory
supply-chain scan --dir ./myproject -o report.html

# Quick check a single package
supply-chain check some-package-name

# Demo mode with synthetic data
supply-chain demo -o demo_report.html
```

The typosquatting detector checks every dependency name against the top 500 popular packages on PyPI and npm using Levenshtein distance and keyboard proximity analysis. If your `requirements.txt` includes something within edit distance 1-2 of `requests`, `flask`, `django`, or `numpy`, it flags it.

For maintainer analysis, it looks at ownership change patterns, account age of new maintainers, and whether recent releases came from different accounts than historical ones. For abandonment, it checks last release date, open issue ratio, and CI status.

## What the report shows

The HTML report generates a dependency risk matrix -- each package gets a composite risk score based on typosquatting similarity, maintainer signals, freshness, known vulnerabilities, and license compatibility. High-risk dependencies surface at the top with specific reasons and recommended actions.

## Fitting it into your workflow

The practical approach is to run this alongside your existing CVE scanner, not instead of it. `pip audit` tells you about known vulnerabilities. `supply-chain scan` tells you about packages that look suspicious for other reasons. Together they cover a much wider surface than either one alone.

For CI integration, run it on pull requests that modify dependency files. A new dependency that's one character off from a popular package deserves a human review before it gets merged.
