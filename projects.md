---
layout: page
title: Projects
nav_title: projects
permalink: /projects/
description: Security utilities and professional work from Rumais.
---
<section class="page-hero panel">
  <p class="eyebrow">root@rumais:~# ls -la /projects/</p>
  <h1>Projects &amp; Selected Work</h1>
  <p>Eleven work summaries drawn from my documented roles, plus one independent utility. The workflows show how I approach each kind of work; client material and private code are not reproduced here.</p>
</section>
<div class="project-toolbar" aria-label="Filter projects">
  <button type="button" class="project-filter is-active" data-filter="all" aria-pressed="true">all <span>12</span></button>
  <button type="button" class="project-filter" data-filter="utility" aria-pressed="false">utility <span>01</span></button>
  <button type="button" class="project-filter" data-filter="case-study" aria-pressed="false">work summaries <span>11</span></button>
  <span id="project-count" role="status">12 entries</span>
</div>
<div class="project-catalog">
  <article class="project-case" id="csrf-generator" data-category="utility">
    <div class="case-top"><span>01 / UTILITY</span><span>WEB SECURITY</span></div>
    <h2>CSRF PoC Generator</h2>
    <p>A static helper for turning a supplied HTTP request into a browser-ready CSRF proof-of-concept form.</p>
    <p class="case-source">Independent utility</p>
    <div class="case-tags"><span>HTML</span><span>REQUEST CRAFTING</span><span>WEB TESTING</span></div>
    <details class="case-workflow"><summary>Explore workflow <span aria-hidden="true">+</span></summary>
      <div class="case-detail"><p class="workflow-caption">UTILITY WORKFLOW</p><ol class="workflow-steps"><li><span>01</span><div><strong>Start with a request</strong><p>Use the captured method, URL, and body as the input to the helper.</p></div></li><li><span>02</span><div><strong>Identify form fields</strong><p>Separate parameters that can be represented by browser form controls.</p></div></li><li><span>03</span><div><strong>Build the PoC form</strong><p>Generate a small HTML page with the target action and matching inputs.</p></div></li><li><span>04</span><div><strong>Inspect the output</strong><p>Review the generated markup before using it in a test.</p></div></li><li><span>05</span><div><strong>Repeat the check</strong><p>Reuse the form as a reproducible starting point for CSRF validation.</p></div></li></ol>
      <p class="workflow-context">Independent utility described on this site.</p>
      <a href="{{ '/experience/' | relative_url }}">About my background →</a></div></details>
  </article>
  <article class="project-case" id="detection-rules" data-category="case-study">
    <div class="case-top"><span>02 / CASE STUDY</span><span>DETECTION ENGINEERING</span></div>
    <h2>Detection Rule Development</h2>
    <p>Translate attacker behavior and investigation findings into Sigma detection logic for available telemetry.</p>
    <p class="case-source">DTS Solution · Cyber Threat Detection Engineer</p>
    <div class="case-tags"><span>SIGMA</span><span>TELEMETRY</span><span>DETECTION</span></div>
    <details class="case-workflow"><summary>Explore workflow <span aria-hidden="true">+</span></summary>
      <div class="case-detail"><p class="workflow-caption">WORKFLOW / BASED ON DOCUMENTED EXPERIENCE</p><ol class="workflow-steps"><li><span>01</span><div><strong>Review the behavior</strong><p>Start from investigation findings or a specific attacker technique.</p></div></li><li><span>02</span><div><strong>Locate telemetry</strong><p>Check which events and fields defenders can actually collect.</p></div></li><li><span>03</span><div><strong>Write Sigma logic</strong><p>Express the behavior as readable conditions and useful selections.</p></div></li><li><span>04</span><div><strong>Check signal quality</strong><p>Review matches and adjust conditions that create avoidable noise.</p></div></li><li><span>05</span><div><strong>Hand off the detection</strong><p>Document the intent so analysts can triage the signal.</p></div></li></ol>
      <p class="workflow-context">Based on the responsibilities listed in my experience timeline. This is a process illustration, not a live client system.</p>
      <a href="{{ '/experience/' | relative_url }}">See related experience →</a></div></details>
  </article>
  <article class="project-case" id="malware-analysis" data-category="case-study">
    <div class="case-top"><span>03 / CASE STUDY</span><span>MALWARE ANALYSIS</span></div>
    <h2>Malware Analysis &amp; YARA</h2>
    <p>Analyze samples with Ghidra, extract useful indicators, and express relevant patterns in YARA.</p>
    <p class="case-source">DTS Solution · Cyber Threat Detection Engineer</p>
    <div class="case-tags"><span>GHIDRA</span><span>YARA</span><span>IOC</span></div>
    <details class="case-workflow"><summary>Explore workflow <span aria-hidden="true">+</span></summary>
      <div class="case-detail"><p class="workflow-caption">WORKFLOW / BASED ON DOCUMENTED EXPERIENCE</p><ol class="workflow-steps"><li><span>01</span><div><strong>Inspect the sample</strong><p>Use static analysis and Ghidra to understand relevant behavior.</p></div></li><li><span>02</span><div><strong>Extract indicators</strong><p>Record useful strings, artifacts, and behavior from the analysis.</p></div></li><li><span>03</span><div><strong>Choose stable patterns</strong><p>Avoid indicators that are too generic for a useful rule.</p></div></li><li><span>04</span><div><strong>Write YARA logic</strong><p>Turn selected patterns into a reusable detection rule.</p></div></li><li><span>05</span><div><strong>Review the finding</strong><p>Connect the rule and indicators to investigation context.</p></div></li></ol>
      <p class="workflow-context">Based on the responsibilities listed in my experience timeline. This is a process illustration, not a live client system.</p>
      <a href="{{ '/experience/' | relative_url }}">See related experience →</a></div></details>
  </article>
  <article class="project-case" id="purple-team" data-category="case-study">
    <div class="case-top"><span>04 / CASE STUDY</span><span>SECURITY VALIDATION</span></div>
    <h2>Purple Team Validation</h2>
    <p>Map adversary behavior to ATT&amp;CK and use emulation to test defensive visibility.</p>
    <p class="case-source">DTS Solution · Cyber Threat Detection Engineer</p>
    <div class="case-tags"><span>ATT&amp;CK</span><span>ATOMIC RED TEAM</span><span>VECTR</span></div>
    <details class="case-workflow"><summary>Explore workflow <span aria-hidden="true">+</span></summary>
      <div class="case-detail"><p class="workflow-caption">WORKFLOW / BASED ON DOCUMENTED EXPERIENCE</p><ol class="workflow-steps"><li><span>01</span><div><strong>Select behavior</strong><p>Choose adversary techniques relevant to the environment.</p></div></li><li><span>02</span><div><strong>Map to ATT&amp;CK</strong><p>Give each test a shared reference for offensive and defensive teams.</p></div></li><li><span>03</span><div><strong>Run controlled tests</strong><p>Use emulation tools to exercise the selected behavior.</p></div></li><li><span>04</span><div><strong>Inspect visibility</strong><p>Compare the test activity with the available detections and logs.</p></div></li><li><span>05</span><div><strong>Record gaps</strong><p>Capture where coverage needs tuning or new telemetry.</p></div></li></ol>
      <p class="workflow-context">Based on the responsibilities listed in my experience timeline. This is a process illustration, not a live client system.</p>
      <a href="{{ '/experience/' | relative_url }}">See related experience →</a></div></details>
  </article>
  <article class="project-case" id="ransomware-simulation" data-category="case-study">
    <div class="case-top"><span>05 / CASE STUDY</span><span>RESPONSE READINESS</span></div>
    <h2>Ransomware Simulation</h2>
    <p>Exercise ransomware-related attack paths to expose gaps in detection and response coverage.</p>
    <p class="case-source">DTS Solution · Cyber Threat Detection Engineer</p>
    <div class="case-tags"><span>ADVERSARY EMULATION</span><span>VALIDATION</span><span>RESPONSE</span></div>
    <details class="case-workflow"><summary>Explore workflow <span aria-hidden="true">+</span></summary>
      <div class="case-detail"><p class="workflow-caption">WORKFLOW / BASED ON DOCUMENTED EXPERIENCE</p><ol class="workflow-steps"><li><span>01</span><div><strong>Define a safe scope</strong><p>Choose controlled ransomware-related behaviors and attack paths.</p></div></li><li><span>02</span><div><strong>Prepare observations</strong><p>Identify the security controls and signals to watch.</p></div></li><li><span>03</span><div><strong>Exercise the path</strong><p>Run the planned simulation without touching production data.</p></div></li><li><span>04</span><div><strong>Compare signals</strong><p>Check whether the activity appeared in the expected workflow.</p></div></li><li><span>05</span><div><strong>Summarize gaps</strong><p>Translate missed or weak signals into defensive improvements.</p></div></li></ol>
      <p class="workflow-context">Based on the responsibilities listed in my experience timeline. This is a process illustration, not a live client system.</p>
      <a href="{{ '/experience/' | relative_url }}">See related experience →</a></div></details>
  </article>
  <article class="project-case" id="siem-integration" data-category="case-study">
    <div class="case-top"><span>06 / CASE STUDY</span><span>SECURITY OPERATIONS</span></div>
    <h2>SIEM Implementation &amp; Integration</h2>
    <p>Bring security telemetry and platform signals into a monitoring workflow analysts can use.</p>
    <p class="case-source">DTS Solution · Cyber Threat Detection Engineer</p>
    <div class="case-tags"><span>SIEM</span><span>WAZUH</span><span>INTEGRATION</span></div>
    <details class="case-workflow"><summary>Explore workflow <span aria-hidden="true">+</span></summary>
      <div class="case-detail"><p class="workflow-caption">WORKFLOW / BASED ON DOCUMENTED EXPERIENCE</p><ol class="workflow-steps"><li><span>01</span><div><strong>Identify sources</strong><p>Select platforms and log streams useful to SOC monitoring.</p></div></li><li><span>02</span><div><strong>Connect telemetry</strong><p>Bring the signals into the SIEM workflow.</p></div></li><li><span>03</span><div><strong>Check field quality</strong><p>Review parsing, context, and consistency across sources.</p></div></li><li><span>04</span><div><strong>Build visibility</strong><p>Organize the signals so analysts can investigate an alert.</p></div></li><li><span>05</span><div><strong>Review operations</strong><p>Adjust the integration around real triage needs.</p></div></li></ol>
      <p class="workflow-context">Based on the responsibilities listed in my experience timeline. This is a process illustration, not a live client system.</p>
      <a href="{{ '/experience/' | relative_url }}">See related experience →</a></div></details>
  </article>
  <article class="project-case" id="xdr-operations" data-category="case-study">
    <div class="case-top"><span>07 / CASE STUDY</span><span>MANAGED DEFENSE</span></div>
    <h2>HawkEye CSOC &amp; XDR Operations</h2>
    <p>Deliver managed CSOC and XDR coverage as part of the HawkEye team, with a focus on triage and response.</p>
    <p class="case-source">DTS Solution · Cyber Threat Detection Engineer</p>
    <div class="case-tags"><span>CSOC</span><span>XDR</span><span>TRIAGE</span></div>
    <details class="case-workflow"><summary>Explore workflow <span aria-hidden="true">+</span></summary>
      <div class="case-detail"><p class="workflow-caption">WORKFLOW / BASED ON DOCUMENTED EXPERIENCE</p><ol class="workflow-steps"><li><span>01</span><div><strong>Receive the signal</strong><p>Start from activity surfaced by managed CSOC or XDR coverage.</p></div></li><li><span>02</span><div><strong>Check context</strong><p>Review the endpoint, timeline, and related observations.</p></div></li><li><span>03</span><div><strong>Triage the event</strong><p>Separate expected activity from suspicious behavior.</p></div></li><li><span>04</span><div><strong>Escalate findings</strong><p>Route relevant investigation context into response.</p></div></li><li><span>05</span><div><strong>Improve coverage</strong><p>Feed recurring patterns back into detection engineering.</p></div></li></ol>
      <p class="workflow-context">Based on the responsibilities listed in my experience timeline. This is a process illustration, not a live client system.</p>
      <a href="{{ '/experience/' | relative_url }}">See related experience →</a></div></details>
  </article>
  <article class="project-case" id="crowdstrike-evaluation" data-category="case-study">
    <div class="case-top"><span>08 / CASE STUDY</span><span>CONTROL EVALUATION</span></div>
    <h2>CrowdStrike PowerShell Evaluation</h2>
    <p>Use a PowerShell-driven evaluation to surface detection gaps and feed findings into stronger defensive logic.</p>
    <p class="case-source">DTS Solution · Cyber Threat Detection Engineer</p>
    <div class="case-tags"><span>CROWDSTRIKE</span><span>POWERSHELL</span><span>DETECTION</span></div>
    <details class="case-workflow"><summary>Explore workflow <span aria-hidden="true">+</span></summary>
      <div class="case-detail"><p class="workflow-caption">WORKFLOW / BASED ON DOCUMENTED EXPERIENCE</p><ol class="workflow-steps"><li><span>01</span><div><strong>Plan PowerShell tests</strong><p>Choose controlled behaviors for the platform evaluation.</p></div></li><li><span>02</span><div><strong>Execute the tests</strong><p>Run the evaluation and capture what the platform reports.</p></div></li><li><span>03</span><div><strong>Inspect detections</strong><p>Compare observed alerts with the activity exercised.</p></div></li><li><span>04</span><div><strong>Identify gaps</strong><p>Note behavior that needs better visibility or logic.</p></div></li><li><span>05</span><div><strong>Strengthen detection</strong><p>Use the findings to guide defensive rule changes.</p></div></li></ol>
      <p class="workflow-context">Based on the responsibilities listed in my experience timeline. This is a process illustration, not a live client system.</p>
      <a href="{{ '/experience/' | relative_url }}">See related experience →</a></div></details>
  </article>
  <article class="project-case" id="security-pocs" data-category="case-study">
    <div class="case-top"><span>09 / CASE STUDY</span><span>SECURITY RESEARCH</span></div>
    <h2>Sandboxing &amp; Phishing POCs</h2>
    <p>Evaluate malware sandboxing and phishing analysis approaches through practical proof-of-concept work.</p>
    <p class="case-source">DTS Solution · Cyber Threat Detection Engineer</p>
    <div class="case-tags"><span>SANDBOX</span><span>PHISHING</span><span>POC</span></div>
    <details class="case-workflow"><summary>Explore workflow <span aria-hidden="true">+</span></summary>
      <div class="case-detail"><p class="workflow-caption">WORKFLOW / BASED ON DOCUMENTED EXPERIENCE</p><ol class="workflow-steps"><li><span>01</span><div><strong>Set evaluation goals</strong><p>Define what sandboxing or phishing analysis should answer.</p></div></li><li><span>02</span><div><strong>Prepare test material</strong><p>Use suitable samples and messages for the proof of concept.</p></div></li><li><span>03</span><div><strong>Run the workflow</strong><p>Observe the analysis steps and generated evidence.</p></div></li><li><span>04</span><div><strong>Assess usefulness</strong><p>Check whether the output helps a defender investigate.</p></div></li><li><span>05</span><div><strong>Report the fit</strong><p>Summarize strengths, limits, and operational considerations.</p></div></li></ol>
      <p class="workflow-context">Based on the responsibilities listed in my experience timeline. This is a process illustration, not a live client system.</p>
      <a href="{{ '/experience/' | relative_url }}">See related experience →</a></div></details>
  </article>
  <article class="project-case" id="erp-assessment" data-category="case-study">
    <div class="case-top"><span>10 / CASE STUDY</span><span>APPLICATION SECURITY</span></div>
    <h2>ERP Application Assessment</h2>
    <p>Test ERP application modules through vulnerability assessment and penetration testing.</p>
    <p class="case-source">Thomson Info care LLP · Cyber Security Engineer</p>
    <div class="case-tags"><span>ERP</span><span>VAPT</span><span>WEB SECURITY</span></div>
    <details class="case-workflow"><summary>Explore workflow <span aria-hidden="true">+</span></summary>
      <div class="case-detail"><p class="workflow-caption">WORKFLOW / BASED ON DOCUMENTED EXPERIENCE</p><ol class="workflow-steps"><li><span>01</span><div><strong>Map the modules</strong><p>Identify ERP functions and entry points within the assessment scope.</p></div></li><li><span>02</span><div><strong>Review attack surface</strong><p>Look at authentication, inputs, and application behavior.</p></div></li><li><span>03</span><div><strong>Validate issues</strong><p>Test candidate findings rather than relying on a single indication.</p></div></li><li><span>04</span><div><strong>Document evidence</strong><p>Record reproduction steps and affected functionality.</p></div></li><li><span>05</span><div><strong>Report remediation</strong><p>Present actionable findings for the application team.</p></div></li></ol>
      <p class="workflow-context">Based on the responsibilities listed in my experience timeline. This is a process illustration, not a live client system.</p>
      <a href="{{ '/experience/' | relative_url }}">See related experience →</a></div></details>
  </article>
  <article class="project-case" id="osint-research" data-category="case-study">
    <div class="case-top"><span>11 / CASE STUDY</span><span>THREAT INTELLIGENCE</span></div>
    <h2>OSINT Collection &amp; Reporting</h2>
    <p>Collect open-source intelligence for client engagements and turn it into actionable reports.</p>
    <p class="case-source">Thomson Info care LLP · Cyber Security Engineer</p>
    <div class="case-tags"><span>OSINT</span><span>RESEARCH</span><span>REPORTING</span></div>
    <details class="case-workflow"><summary>Explore workflow <span aria-hidden="true">+</span></summary>
      <div class="case-detail"><p class="workflow-caption">WORKFLOW / BASED ON DOCUMENTED EXPERIENCE</p><ol class="workflow-steps"><li><span>01</span><div><strong>Define the question</strong><p>Set the intelligence objective for the client engagement.</p></div></li><li><span>02</span><div><strong>Collect public data</strong><p>Review relevant open sources within the agreed scope.</p></div></li><li><span>03</span><div><strong>Correlate findings</strong><p>Connect useful observations and discard weak leads.</p></div></li><li><span>04</span><div><strong>Assess relevance</strong><p>Explain why the finding matters to the engagement.</p></div></li><li><span>05</span><div><strong>Deliver a report</strong><p>Turn the research into an actionable intelligence summary.</p></div></li></ol>
      <p class="workflow-context">Based on the responsibilities listed in my experience timeline. This is a process illustration, not a live client system.</p>
      <a href="{{ '/experience/' | relative_url }}">See related experience →</a></div></details>
  </article>
  <article class="project-case" id="log4j-research" data-category="case-study">
    <div class="case-top"><span>12 / CASE STUDY</span><span>VULNERABILITY RESEARCH</span></div>
    <h2>Log4j Research &amp; PoC</h2>
    <p>Author technical research on Log4j and create proof-of-concept material around the vulnerability.</p>
    <p class="case-source">Thomson Info care LLP · Cyber Security Engineer</p>
    <div class="case-tags"><span>LOG4J</span><span>RESEARCH</span><span>POC</span></div>
    <details class="case-workflow"><summary>Explore workflow <span aria-hidden="true">+</span></summary>
      <div class="case-detail"><p class="workflow-caption">WORKFLOW / BASED ON DOCUMENTED EXPERIENCE</p><ol class="workflow-steps"><li><span>01</span><div><strong>Study the issue</strong><p>Review the vulnerability mechanics and affected behavior.</p></div></li><li><span>02</span><div><strong>Build PoC material</strong><p>Create technical material that demonstrates the concept.</p></div></li><li><span>03</span><div><strong>Observe the result</strong><p>Record what the proof of concept shows and its limits.</p></div></li><li><span>04</span><div><strong>Write the research</strong><p>Explain the issue clearly for a technical audience.</p></div></li><li><span>05</span><div><strong>Connect to defense</strong><p>Describe the practical security implications.</p></div></li></ol>
      <p class="workflow-context">Based on the responsibilities listed in my experience timeline. This is a process illustration, not a live client system.</p>
      <a href="{{ '/experience/' | relative_url }}">See related experience →</a></div></details>
  </article>
</div>
