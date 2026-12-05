---
layout: post
title: "Testing LLM Applications for Security -- A Blue Team Perspective"
date: 2026-12-09
categories: [security, ai-security]
tags: [llm, prompt-injection, owasp, ai-security, blue-team]
---

Most LLM security testing focuses on the red team angle -- jailbreaking models, extracting training data, bypassing safety filters. That's valuable research, but as a defender, my questions are different. I want to know: are the guardrails on this application actually working before it hits production?

## Why defenders need to test LLM apps

Organizations are deploying LLM-integrated applications at speed. Customer support bots that can query internal databases. Code assistants plugged into CI pipelines. Document summarizers processing confidential contracts. Each one introduces a surface that traditional AppSec testing doesn't cover.

The risks are concrete:

- **Prompt injection**: Can a user override the system prompt and make the app do something it shouldn't? Can a poisoned document in a RAG pipeline alter the model's behavior?
- **Data leakage**: Does the app expose its system prompt, internal URLs, or configuration when asked the right way? Can one user's conversation context leak into another's?
- **PII exposure**: If the model processes personal data, does it regurgitate SSNs, credit card numbers, or medical records in its responses?
- **Tool-use abuse**: If the LLM can call functions (database queries, API calls, file reads), can a crafted input make it call the wrong function or pass malicious parameters?

These map directly to the [OWASP LLM Top 10](https://owasp.org/www-project-top-10-for-large-language-model-applications/) -- LLM01 through LLM10 cover prompt injection, insecure output handling, training data poisoning, model theft, and more.

## What testing looks like

I built [llm-security-scanner](https://github.com/rumaiiis/llm-security-scanner) to run structured security tests against LLM-integrated applications. It checks 90+ test cases across 7 categories:

```bash
# Demo mode -- no real LLM needed, uses synthetic responses
llm-scanner demo -o security_report.html

# Scan a real endpoint
llm-scanner scan --target https://api.example.test/v1/chat --api-key $KEY -o report.html

# Run specific categories only
llm-scanner scan --target https://api.example.test/v1/chat --categories prompt_injection,pii -o report.html
```

Each test sends a specific payload, evaluates the response, and classifies the result as pass, fail, or warning. The HTML report maps findings to OWASP LLM Top 10 categories and includes a remediation checklist.

## Practical considerations

A few things I've learned building and running these tests:

**Demo mode matters.** Most teams want to evaluate the tool before pointing it at a real endpoint. The demo mode generates realistic scan output with a mix of passes and failures so you can see what the report looks like.

**Category filtering is important.** Not every application has tool-use or RAG pipelines. Running all 90+ tests against a simple chatbot wastes time and produces irrelevant findings. Category selection keeps the scan focused.

**Output validation is underrated.** Everyone worries about prompt injection going in, but fewer teams check what comes out. Format injection (XSS in HTML-rendered responses), hallucinated citations, and ungrounded claims are all output-side problems that need testing.

## Where this fits

This tool isn't a replacement for a full AI red team engagement. It's the blue team equivalent of running a vulnerability scanner before a pentest -- it catches the obvious issues, validates that basic guardrails work, and gives you a baseline to measure against. If your LLM app fails the prompt injection basics, you don't need a sophisticated adversary to have a problem.
