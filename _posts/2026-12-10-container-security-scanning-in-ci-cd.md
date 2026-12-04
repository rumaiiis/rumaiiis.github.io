---
title: "Container Security Scanning in CI/CD"
date: 2026-12-10
layout: post
platform: "Blog"
writeup_type: "blog"
series: "Cloud Security"
event_day: "Containers"
permalink: "/blog/container-security-scanning-ci-cd/"
tags:
  - container-security
  - docker
  - kubernetes
  - ci-cd
  - devsecops
---

# Container Security Scanning in CI/CD

A production Kubernetes cluster I audited last year had 14 pods running as root with `privileged: true`. Not because anyone made a conscious decision to run them that way -- the base images defaulted to root, and nobody configured security contexts in the manifests. The workloads had been running that way for 8 months.

This is the standard container security failure mode: not malice, not ignorance, just default configurations that nobody reviewed. The fix is catching these before they ship, not in a quarterly audit.

## What actually goes wrong

Container security misconfigurations fall into predictable categories. After scanning several hundred Dockerfiles and Kubernetes manifests across different organizations, the same issues keep appearing:

**Running as root.** The majority of Docker Hub base images default to running as the root user. If the container gets compromised, the attacker has root inside the container -- and depending on the runtime configuration, potentially on the host.

**Privileged containers.** `privileged: true` in a Kubernetes security context gives the container full access to the host's devices. It's a container escape waiting to happen. Developers add it to fix a permissions error during development and forget to remove it.

**Missing resource limits.** A container without CPU and memory limits can consume all available resources on the node. This isn't just a stability issue -- it's a denial of service vector. A crypto miner in a compromised container with no limits will eat the entire node.

**Dangerous capabilities.** Kubernetes defaults include capabilities like `NET_RAW` (allows crafting raw packets -- useful for ARP spoofing) and `SYS_PTRACE` (can inspect other processes). Most workloads don't need either.

**Latest tags.** Using `image: nginx:latest` means your deployment can change behavior without any code change, just because someone pushed a new image. It also makes incident response harder because you can't tell which exact image was running when something went wrong.

## Scanning Dockerfiles

A Dockerfile scanner doesn't need to be complicated. The highest-value checks are pattern matching:

```python
def check_user_directive(dockerfile_lines):
    """Flag Dockerfiles that never switch away from root."""
    has_user = False
    for line in dockerfile_lines:
        stripped = line.strip().upper()
        if stripped.startswith("USER") and "ROOT" not in stripped:
            has_user = True
    if not has_user:
        return Finding(
            severity="HIGH",
            rule="no-non-root-user",
            message="No USER directive found. Container runs as root.",
            remediation="Add 'USER nonroot' after installing packages.",
        )
```

Other checks worth implementing:

- `ADD` with remote URLs (use `COPY` + explicit download for auditability)
- `apt-get install` without `--no-install-recommends` (bloats attack surface)
- Missing `HEALTHCHECK` (K8s uses its own probes, but standalone Docker benefits from it)
- Secrets in `ENV` directives (API keys hardcoded in the image layer)
- Missing `.dockerignore` (risk of copying `.git`, `.env`, or credentials into the image)

## Scanning Kubernetes manifests

Kubernetes manifest scanning checks security contexts, resource configuration, and RBAC:

```yaml
# What you don't want to see:
apiVersion: v1
kind: Pod
spec:
  containers:
    - name: app
      image: myapp:latest
      securityContext:
        privileged: true
        runAsUser: 0
      # No resource limits
      # No readOnlyRootFilesystem
```

The scanner flags each issue with severity, the specific field path, and a remediation suggestion:

```
CRITICAL  spec.containers[0].securityContext.privileged = true
          Remediation: Set privileged to false. If the container
          needs specific access, use capabilities instead.

HIGH      spec.containers[0].securityContext.runAsUser = 0
          Remediation: Set runAsNonRoot to true and specify a
          non-root runAsUser (e.g., 1000).

MEDIUM    spec.containers[0].resources.limits not set
          Remediation: Set CPU and memory limits to prevent
          resource exhaustion.
```

## Putting it in CI/CD

The scanner runs as a GitHub Actions step on every pull request that touches Dockerfiles or manifests:

```yaml
- name: Container security scan
  run: |
    python -m container_scanner scan \
      --dockerfiles ./docker/ \
      --manifests ./k8s/ \
      --format json \
      --fail-on high
```

`--fail-on high` makes the pipeline fail if any HIGH or CRITICAL findings appear. MEDIUM and LOW issues show up as warnings in the PR but don't block the merge. This balance matters -- if you block on every minor issue, developers will start adding exemptions everywhere, and then the exemption list becomes the security policy.

The JSON output integrates with GitHub's code scanning alerts, so findings appear as inline annotations on the PR diff. A reviewer sees the security issue right next to the line that causes it.

## Generating fix suggestions

Flagging problems is half the job. The other half is telling people how to fix them. For each finding, the scanner outputs a corrected snippet:

```
Finding: Container runs as root (no USER directive)
File: docker/api/Dockerfile

Suggested fix -- add before the final CMD:
  RUN addgroup --system --gid 1001 appgroup && \
      adduser --system --uid 1001 --ingroup appgroup appuser
  USER appuser
```

For Kubernetes manifests, it can generate OPA/Gatekeeper constraint templates that enforce the same checks at admission time. This catches issues even when someone bypasses the CI pipeline by applying manifests directly:

```yaml
apiVersion: constraints.gatekeeper.sh/v1beta1
kind: K8sContainerPrivileged
metadata:
  name: deny-privileged-containers
spec:
  match:
    kinds:
      - apiGroups: [""]
        kinds: ["Pod"]
  parameters:
    allowPrivileged: false
```

## Layer analysis

A less obvious scanning target is image layers. Each Dockerfile instruction creates a layer, and secrets or unnecessary packages in early layers persist in the final image even if later layers "remove" them.

```
Layer 1: FROM ubuntu:22.04              (77 MB)
Layer 2: COPY . /app                    (12 MB) << contains .env
Layer 3: RUN rm /app/.env               (0 MB)  << file still in Layer 2
Layer 4: RUN apt-get install -y curl    (15 MB)
```

The `.env` file is gone from the filesystem in the final container, but it's still in the image. Anyone with `docker save` can extract it. The scanner flags `COPY` or `ADD` instructions that bring in sensitive files, even if they're deleted later.

## What I've seen work in practice

**Start with blocking only CRITICAL findings.** Privileged containers and running as root with host networking. These are exploitable container escapes. Everything else starts as a warning and graduates to blocking after teams have time to fix existing workloads.

**Scan base images separately.** If your organization maintains internal base images, scan those in their own pipeline. A vulnerability in a base image affects every service built on it. Finding it once at the source is better than flagging it in 30 downstream Dockerfiles.

**Track findings over time.** A single scan tells you today's state. Trending tells you whether security is improving or degrading. After 3 months of CI scanning, you should see the total finding count decreasing. If it's not, the scanner isn't changing behavior -- people are just clicking past the warnings.

The scanner and K8s manifest checker are at [container-security-scanner](https://github.com/rumaiiis/container-security-scanner).

---

*Rumais PP -- Detection Engineer*
