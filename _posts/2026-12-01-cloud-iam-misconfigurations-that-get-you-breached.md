---
title: "Cloud IAM Misconfigurations That Get You Breached"
date: 2026-12-01
layout: post
platform: "Blog"
writeup_type: "blog"
series: "Cloud Security"
event_day: "IAM Audit"
permalink: "/blog/cloud-iam-misconfigurations/"
tags:
  - cloud-security
  - iam
  - aws
  - azure
  - gcp
  - hardening
---

# Cloud IAM Misconfigurations That Get You Breached

Identity is the new perimeter. Every cloud breach report from the past three years tells the same story: the initial access vector was not a zero-day or a misconfigured firewall. It was an overprivileged identity, a stale credential, or a trust relationship nobody remembered existed.

This post covers the IAM misconfigurations I keep finding across AWS, Azure, and GCP environments, and the checks I built into [cloud-audit-toolkit](https://github.com/rumaiiis/cloud-audit-toolkit) to catch them systematically.

## 1. Overprivileged service accounts

The most common finding. A service account created for one task accumulates permissions over months because adding a policy is easier than scoping one correctly.

**AWS example -- S3 reader that became admin:**

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "s3:*",
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": "iam:*",
      "Resource": "*"
    }
  ]
}
```

This service account on `app-server-01.corp.test` was originally scoped to read from a single S3 bucket. Six months later it has full S3 and IAM wildcard permissions. If an attacker compromises the application, they inherit the ability to create new IAM users, attach admin policies, and exfiltrate any bucket in the account.

**What the audit checks:**
- Service accounts with more than 15 unique actions across 3+ services
- Any identity with `iam:*`, `sts:AssumeRole` on `*`, or `*:*` actions
- Last-used timestamps older than 90 days on high-privilege roles

**Remediation:** Use AWS Access Analyzer or Azure AD access reviews to identify unused permissions. Scope policies to specific resources. For the example above:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::app-data-bucket-prod.test",
        "arn:aws:s3:::app-data-bucket-prod.test/*"
      ]
    }
  ]
}
```

## 2. Missing MFA on admin roles

This one should be extinct by now. It is not. I still find global admin roles, root accounts, and owner-level principals with no MFA enforcement.

**Azure example -- Conditional Access gap:**

An Azure AD tenant at `contoso-lab.test` has Conditional Access policies requiring MFA for "All Users." Looks good on paper. But the policy excludes break-glass accounts, service principals, and a "Legacy Apps" group that someone added 18 months ago. That legacy group now contains 12 users, three of whom have Global Administrator role assignments.

**GCP example -- Organization Admin without 2FA:**

```
gcloud organizations get-iam-policy 123456789012 \
  --filter="bindings.role:roles/resourcemanager.organizationAdmin"
```

Returns principals with `organizationAdmin` who have basic password authentication. One compromised password away from full organization takeover.

**What the audit checks:**
- Admin role holders (AWS root, Azure Global Admin, GCP Org Admin) without MFA
- Conditional Access / SCP exclusion groups that contain privileged users
- Break-glass accounts without monitoring or alerting on use

**Remediation:** Enforce MFA on all admin roles with zero exclusions for human identities. Break-glass accounts should have MFA too, with the recovery keys stored physically. Monitor break-glass sign-ins with real-time alerts.

## 3. Wildcard resource policies

Wildcards in the Action field are bad. Wildcards in the Resource field are worse because they extend permissions across every resource of that type, including ones that do not exist yet.

**AWS example:**

```json
{
  "Effect": "Allow",
  "Action": "lambda:InvokeFunction",
  "Resource": "arn:aws:lambda:us-east-1:111122223333:function:*"
}
```

This grants invoke access to every Lambda function in the account, including future functions. An attacker who can create a new Lambda function (via a separate overprivileged role) can then invoke it using this identity -- effectively chaining two medium-severity findings into a critical one.

**GCP example -- BigQuery wildcard:**

```yaml
# Terraform on project analytics-prod.test
resource "google_project_iam_member" "bq_reader" {
  project = "analytics-prod"
  role    = "roles/bigquery.dataViewer"
  member  = "serviceAccount:etl-pipeline@analytics-prod.test.iam.gserviceaccount.com"
}
```

`roles/bigquery.dataViewer` at the project level means every dataset in the project, including PII tables that the ETL pipeline never touches.

**What the audit checks:**
- Policies with `Resource: "*"` or project/account-level role bindings
- Cross-service wildcard chains (e.g., `s3:*` + `lambda:*` on the same principal)
- Role bindings at organization or folder level that should be project-scoped

## 4. Stale credentials and unused keys

Credentials that nobody uses are credentials nobody monitors. They sit in parameter stores, CI/CD pipelines, and developer laptops until an attacker finds them.

**AWS findings from a recent audit run:**

```
Credential Age Report (synthetic)
-------------------------------------------------
Access Key          User              Age (days)   Last Used
AKIA44EXAMPLE0001  deploy-bot        412          Never
AKIA44EXAMPLE0002  monitoring-svc    287          2026-03-15
AKIA44EXAMPLE0003  backup-runner     195          2026-08-22
AKIA44EXAMPLE0004  dev-test-user     156          2026-07-01
```

Four access keys older than 150 days. One never used at all. Each is a potential initial access vector sitting in an environment variable, a CI secret, or a config file on a decommissioned server at `198.51.100.42`.

**What the audit checks:**
- Access keys older than 90 days
- Access keys never used since creation
- Service account keys in GCP older than the project's rotation policy
- Azure AD app registrations with expired or soon-to-expire client secrets

**Remediation:** Automate key rotation. Set organizational policies that prevent key creation for humans (use SSO/federation instead). Alert on access key usage for keys marked for decommission.

## 5. Cross-account and cross-project trust chains

Trust relationships between cloud accounts create lateral movement paths that are invisible in a single-account view.

**AWS example -- overly permissive trust policy:**

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "AWS": "arn:aws:iam::111122223333:root"
      },
      "Action": "sts:AssumeRole"
    }
  ]
}
```

This trust policy on a role in account `444455556666` allows any principal in account `111122223333` to assume it. Not a specific role or user -- the entire account. If an attacker compromises any identity in `111122223333`, they can pivot to `444455556666` with whatever permissions the trusted role carries.

**GCP example -- cross-project service account impersonation:**

A service account in `project-dev.test` has `iam.serviceAccountTokenCreator` on a service account in `project-prod.test`. Compromise of the dev service account grants token minting for prod. The dev-to-prod boundary exists in name only.

**What the audit checks:**
- Trust policies with account-level principals (`:root` in AWS)
- Cross-project IAM bindings in GCP involving token creation or impersonation roles
- Azure AD multi-tenant app registrations with broad API permissions
- Transitive trust chains (A trusts B, B trusts C, so A can reach C)

**Remediation:** Restrict trust policies to specific roles, not account roots. Use external ID conditions for cross-account access. Map trust relationships as a graph and review quarterly. The toolkit's `trust-map` command visualizes these chains.

## Running the checks

[cloud-audit-toolkit](https://github.com/rumaiiis/cloud-audit-toolkit) runs these checks across AWS, Azure, and GCP with a single command:

```bash
cloud-audit scan --provider aws --checks iam
cloud-audit scan --provider azure --checks iam
cloud-audit scan --provider gcp --checks iam
```

Each finding maps to a CIS benchmark control and includes severity, affected resource, and a remediation reference. The HTML report groups findings by severity so you can prioritize.

## Key takeaways

**Audit IAM before anything else.** Network security findings get the headlines, but IAM misconfigurations provide the access that makes exploitation possible.

**Graph your trust relationships.** A single-account view misses the lateral movement paths that cross-account trusts create. Map them, review them, and prune them.

**Automate credential lifecycle.** Human-managed key rotation does not work at scale. Automate rotation, alert on stale keys, and prefer federated identities over long-lived credentials.

**Least privilege is a process, not a checkbox.** Permissions accumulate. Build quarterly reviews into your security operations workflow, not just your compliance calendar.

The [cloud-audit-toolkit](https://github.com/rumaiiis/cloud-audit-toolkit) repo has the full check library with documentation and synthetic test data for each finding type.
