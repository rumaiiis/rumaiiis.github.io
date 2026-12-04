---
title: "Cloud Incident Response: AWS Access Key Compromise"
date: 2026-12-07
layout: post
platform: "Lab"
writeup_type: "seasonal"
series: "Investigation Walkthroughs"
event_day: "Case 7"
permalink: "/writeups/investigations/cloud-ir-aws-access-key-compromise/"
tags:
  - cloud
  - aws
  - incident-response
  - cloudtrail
---

# Cloud Incident Response: AWS Access Key Compromise

## Scenario

A developer committed an AWS access key to a public GitHub repository. Within 90 minutes, automated scanners found the key and used it for unauthorized access. GuardDuty fired an alert for `UnauthorizedAccess:IAMUser/InstanceCredentialExfiltration.OutsideAWS`, but the SOC needs to determine what the attacker accessed and how to contain the blast radius.

This walkthrough covers CloudTrail-based investigation for compromised IAM credentials. The audit methodology aligns with checks in [cloud-audit-toolkit](https://github.com/rumaiiis/cloud-audit-toolkit).

## Environment

| Item | Detail |
|------|--------|
| AWS Account | 111122223333 (synthetic) |
| Compromised User | `dev-deploy-ci` |
| Access Key ID | `AKIA4EXAMPLE1SYNTH01` (synthetic) |
| Region | us-east-1 |
| Key exposed at | 2026-11-18 14:05 UTC |
| GuardDuty alert | 2026-11-18 15:33 UTC |

## Step 1: Confirm Key Usage Timeline

First, establish when the compromised key was used and from which IP addresses.

```bash
aws cloudtrail lookup-events \
  --lookup-attributes AttributeKey=AccessKeyId,AttributeValue=AKIA4EXAMPLE1SYNTH01 \
  --start-time 2026-11-18T14:00:00Z \
  --end-time 2026-11-18T18:00:00Z \
  --query 'Events[].{Time:EventTime,Name:EventName,Source:sourceIPAddress}' \
  --output table
```

```text
|         Time              |          Name                  |    Source         |
|---------------------------|--------------------------------|------------------|
| 2026-11-18T14:12:03Z     | GetCallerIdentity              | 203.0.113.44     |
| 2026-11-18T14:12:05Z     | ListBuckets                    | 203.0.113.44     |
| 2026-11-18T14:12:07Z     | ListUsers                      | 203.0.113.44     |
| 2026-11-18T14:12:08Z     | ListRoles                      | 203.0.113.44     |
| 2026-11-18T14:12:09Z     | ListAccessKeys                 | 203.0.113.44     |
| 2026-11-18T14:12:11Z     | GetAccountAuthorizationDetails | 203.0.113.44     |
| 2026-11-18T14:13:22Z     | ListObjects                    | 203.0.113.44     |
| 2026-11-18T14:13:25Z     | GetObject                      | 203.0.113.44     |
| 2026-11-18T14:13:26Z     | GetObject                      | 203.0.113.44     |
| 2026-11-18T14:13:28Z     | GetObject                      | 203.0.113.44     |
| 2026-11-18T14:14:01Z     | CreateAccessKey                | 203.0.113.44     |
| 2026-11-18T14:14:33Z     | CreateUser                     | 203.0.113.44     |
| 2026-11-18T14:14:35Z     | AttachUserPolicy               | 203.0.113.44     |
| 2026-11-18T14:14:37Z     | CreateAccessKey                | 203.0.113.44     |
```

All activity from `203.0.113.44` -- not a known corporate IP. The pattern is textbook: enumerate, exfiltrate, persist.

## Step 2: Enumeration Analysis

The attacker's first actions were discovery:

```json
{
  "eventName": "GetCallerIdentity",
  "sourceIPAddress": "203.0.113.44",
  "userAgent": "aws-cli/2.15.0 Python/3.11.6 Linux/5.15.0",
  "responseElements": null,
  "requestParameters": null
}
```

```json
{
  "eventName": "GetAccountAuthorizationDetails",
  "sourceIPAddress": "203.0.113.44",
  "responseElements": null
}
```

`GetAccountAuthorizationDetails` is a high-value recon call. It returns every IAM user, role, group, and policy in the account in a single API call. The attacker now has a complete map of the account's permission structure.

## Step 3: Data Exfiltration

The `ListObjects` and `GetObject` calls targeted a specific bucket:

```json
{
  "eventName": "ListObjects",
  "requestParameters": {
    "bucketName": "corp-data-exports-example",
    "prefix": "reports/financial/"
  },
  "sourceIPAddress": "203.0.113.44"
}
```

```json
{
  "eventName": "GetObject",
  "requestParameters": {
    "bucketName": "corp-data-exports-example",
    "key": "reports/financial/q3-revenue-summary.xlsx"
  },
  "responseElements": null,
  "sourceIPAddress": "203.0.113.44"
}
```

Three objects downloaded from the financial reports prefix. Checking S3 server access logs for the full download list:

```text
203.0.113.44 - AKIA4EXAMPLE1SYNTH01 [18/Nov/2026:14:13:25] GET /reports/financial/q3-revenue-summary.xlsx 200 245760
203.0.113.44 - AKIA4EXAMPLE1SYNTH01 [18/Nov/2026:14:13:26] GET /reports/financial/vendor-payments-oct.csv 200 89421
203.0.113.44 - AKIA4EXAMPLE1SYNTH01 [18/Nov/2026:14:13:28] GET /reports/financial/employee-compensation.xlsx 200 312445
```

Three files totaling approximately 630 KB. The compensation file is the most sensitive.

## Step 4: Persistence Mechanisms

The attacker created a backdoor IAM user:

```json
{
  "eventName": "CreateUser",
  "requestParameters": {
    "userName": "cloudwatch-metrics-reader"
  },
  "responseElements": {
    "user": {
      "userName": "cloudwatch-metrics-reader",
      "userId": "AIDA4EXAMPLESYNTH0002",
      "arn": "arn:aws:iam::111122223333:user/cloudwatch-metrics-reader"
    }
  }
}
```

```json
{
  "eventName": "AttachUserPolicy",
  "requestParameters": {
    "userName": "cloudwatch-metrics-reader",
    "policyArn": "arn:aws:iam::aws:policy/AdministratorAccess"
  }
}
```

The user name `cloudwatch-metrics-reader` looks like a legitimate monitoring account. But it has `AdministratorAccess` attached -- full account control. This is a common persistence technique: blend in with naming conventions, escalate privileges.

The attacker also created a second access key on the original compromised user:

```json
{
  "eventName": "CreateAccessKey",
  "requestParameters": {
    "userName": "dev-deploy-ci"
  },
  "responseElements": {
    "accessKey": {
      "accessKeyId": "AKIA4EXAMPLE2SYNTH02",
      "status": "Active"
    }
  }
}
```

Two persistence paths: a new user with admin, and a second key on the original user.

## Step 5: Containment

Immediate actions in order of priority:

```bash
# 1. Disable the compromised access key
aws iam update-access-key \
  --user-name dev-deploy-ci \
  --access-key-id AKIA4EXAMPLE1SYNTH01 \
  --status Inactive

# 2. Delete the second key the attacker created
aws iam delete-access-key \
  --user-name dev-deploy-ci \
  --access-key-id AKIA4EXAMPLE2SYNTH02

# 3. Delete the backdoor user
aws iam detach-user-policy \
  --user-name cloudwatch-metrics-reader \
  --policy-arn arn:aws:iam::aws:policy/AdministratorAccess

aws iam delete-access-key \
  --user-name cloudwatch-metrics-reader \
  --access-key-id AKIA4EXAMPLESYNTH0003

aws iam delete-user \
  --user-name cloudwatch-metrics-reader

# 4. Revoke all active sessions for the compromised user
aws iam put-user-policy \
  --user-name dev-deploy-ci \
  --policy-name DenyAllPolicy \
  --policy-document '{
    "Version": "2012-10-17",
    "Statement": [{
      "Effect": "Deny",
      "Action": "*",
      "Resource": "*"
    }]
  }'
```

Order matters. Disable the original key first to stop active access. Then clean up persistence. The inline deny policy ensures any cached credentials or session tokens are blocked.

## Step 6: Scope Verification

Check if the attacker accessed other services:

```bash
aws cloudtrail lookup-events \
  --lookup-attributes AttributeKey=AccessKeyId,AttributeValue=AKIA4EXAMPLE1SYNTH01 \
  --start-time 2026-11-18T14:00:00Z \
  --end-time 2026-11-18T18:00:00Z \
  --query 'Events[].EventName' --output text | tr '\t' '\n' | sort | uniq -c | sort -rn
```

```text
      3 GetObject
      1 ListObjects
      1 ListUsers
      1 ListRoles
      1 ListBuckets
      1 ListAccessKeys
      1 GetCallerIdentity
      1 GetAccountAuthorizationDetails
      1 CreateUser
      1 CreateAccessKey
      1 CreateAccessKey
      1 AttachUserPolicy
```

No EC2, Lambda, or other service access. The attack was focused: enumerate, steal data, persist. No compute resources were launched (a common cost-attack vector).

## Attack Timeline

| Time (UTC) | Event | Category |
|------------|-------|----------|
| 14:05 | Key committed to public GitHub repo | Exposure |
| 14:12:03 | GetCallerIdentity from 203.0.113.44 | Recon |
| 14:12:05-11 | IAM and S3 enumeration | Discovery |
| 14:13:22-28 | 3 files downloaded from S3 | Exfiltration |
| 14:14:01 | Second access key created on dev-deploy-ci | Persistence |
| 14:14:33-37 | Backdoor user created with admin policy | Persistence |
| 15:33 | GuardDuty alert fires | Detection |
| 15:48 | SOC begins investigation | Response |
| 16:02 | Compromised key disabled | Containment |
| 16:05 | Backdoor user and keys deleted | Eradication |

Seven minutes from key exposure to first unauthorized API call. Automated scanners find exposed credentials fast.

## Indicators of Compromise

```text
# Network
203.0.113.44         -- attacker source IP

# IAM
AKIA4EXAMPLE1SYNTH01 -- compromised access key (original)
AKIA4EXAMPLE2SYNTH02 -- attacker-created second key
cloudwatch-metrics-reader -- backdoor IAM user

# S3 objects accessed
s3://corp-data-exports-example/reports/financial/q3-revenue-summary.xlsx
s3://corp-data-exports-example/reports/financial/vendor-payments-oct.csv
s3://corp-data-exports-example/reports/financial/employee-compensation.xlsx
```

## Lessons

- Exposed credentials are found within minutes. GitHub secret scanning helps but automated attackers move faster. Pre-commit hooks like git-secrets or trufflehog are the first line of defense.
- `GetAccountAuthorizationDetails` is a recon red flag. Legitimate users rarely call it. A CloudWatch alarm on this event is cheap and effective.
- Naming is a persistence technique. `cloudwatch-metrics-reader` with `AdministratorAccess` looks wrong in an audit but blends into casual inspection.
- The compromised user `dev-deploy-ci` had access to financial data in S3. CI/CD service accounts should follow least privilege -- a deploy pipeline rarely needs access to financial reports.
- GuardDuty detected the activity but 81 minutes after the first API call. By then the attacker had full persistence. Supplementing GuardDuty with real-time CloudTrail alerts on `CreateUser` and `CreateAccessKey` would cut detection time.
