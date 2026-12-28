---
title: Rust refused to build my homelab health checker
slug: rust-refused-to-build-my-health-checker
date: 2026-12-28
tags: rust, software-engineering, homelab
summary: A 60-line health checker for my homelab never compiled the way I first wrote it. What the compiler caught, where Rust earns its keep, and where I would still reach for Python.
---


![Six threads from a home server pass through a brass gate while a tangled knot is held back](header.jpg)

I run a small homelab: Jellyfin, qBittorrent, Seerr, Radarr, Sonarr and Prowlarr. I wanted one script that checks all six and exits non-zero if any are down. A job like that usually ends up as Python or shell, so I wrote it in Rust to see what the extra effort buys.

The first version I wrote never built, and that taught me more about Rust than a benchmark would have.

## The error

The script checks the six services in parallel, one thread each. The obvious way is to give every thread access to one shared list and let each push its result onto it. That's what I wrote.

```
error[E0382]: use of moved value: `results`
  value moved into closure here, in previous iteration of loop
```

Most languages would let that compile. Several threads would write to the same list, and some day a result would go missing and I'd have no idea why. Rust wouldn't build it. The fix was to have each thread send its result back over a channel while the main thread collects them. That version compiled and reported on all six services.

![A Rust borrow-checker example that fails at compile time, where the equivalent C++ would fail at runtime](code.jpg)

## Why that matters

Rust enforces one rule at compile time: data can be shared or changed, never both at once, and every value has exactly one owner. There's no garbage collector, so nothing cleans up behind your back at runtime. The compiler does the checking before the program exists.

Memory bugs and data races hurt the most in systems code because they're intermittent. The program works until the one run where it doesn't. I'd rather see that failure as a red error in my terminal than as a mystery at 3am in production.

## What Rust is being used for

I'm not the first to notice. Linux 7.4 added more than 17,000 lines of new Rust ([Phoronix](https://www.phoronix.com/news/Linux-7.4-Rust)) to a kernel that has been C for decades. GitHub says it moved the Copilot agent runtime to 832,378 lines of production Rust ([GitHub](https://blog.github.com/ai-and-ml/generative-ai/migrating-the-github-copilot-runtime-to-rust-using-copilot/)). The Register reports Rust is now a canonical internal language at Microsoft, used in over 100 repositories ([The Register](https://www.theregister.com/devops/2026/09/11/microsoft-anoints-rust-as-a-tier-1-internal-language/5295732)).

The concurrency rule keeps getting extended. Rust 1.101 added a `SyncView` wrapper, and the release notes say "no runtime cost is required to ensure that the messages are received from only one thread, because the compiler proves this at compile time" ([Rust blog](https://blog.rust-lang.org/2026/12/24/Rust-1.101.0)).

## When I'd reach for it

I'd use Rust for code that parses untrusted input, for services that run for months and fail under load, and for anything that can't afford a garbage collector, like embedded work. A tool I want to ship as a single file is a good fit as well. Linux and GitHub both moved one piece at a time, and I'd do the same.

## When I wouldn't

For a one-off script I'd still pick Python or shell. The health checker is about 60 lines, and a quick script like that gains little from the extra strictness. I'd also skip Rust for a prototype whose requirements keep changing, because the compiler gets in the way while you're still working out what you're building. The borrow checker takes time to learn, and sometimes you're sure the code is fine and have to work out why it disagrees. GitHub's write-up lists dozens of regressions from its port, all fixed by mid-September, so rewriting working code is its own project.

Rust won't help with a wrong requirement or a bad algorithm either. It only stops memory errors and data races.

## What I took from it

After one 60-line script, I'd use Rust where a memory bug would be a security hole or a concurrency bug would be miserable to track down, and keep Python or shell for the rest.
