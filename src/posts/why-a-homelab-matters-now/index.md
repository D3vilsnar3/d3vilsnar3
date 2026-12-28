---
title: My homelab is three machines I already owned
slug: why-a-homelab-matters-now
date: 2026-12-28
tags: homelab, self-hosting, hardware, tailscale
summary: Bits, Nightfall and Daybreak, joined by Tailscale, and why running your own hardware matters more as services and parts get pricier.
---

![A worn laptop glowing amber on a shelf, with thin lines of light running to a film reel, a photo frame and a padlock, while a pale data center looms outside the window](header.jpg)

My homelab is three machines I already owned, joined by Tailscale. Bits is an ASUS gaming laptop (Ryzen 7 3750H, 16 GB of RAM) that sits on a shelf and never sleeps. Nightfall is my main PC, with an RTX 4070 and 12 GB of VRAM. It runs CachyOS by default and boots into Windows when I need it. Daybreak is my Mac, the machine I actually sit at. I started wiring them together on 25 November 2026.

I didn't plan any of this as a comment on the economy. The economy turned up while I was working.

## Everything you rent got more expensive

Streaming is the easy example, because the numbers are public. Netflix's standard plan went from $17.99 to $19.99 in March. Disney+ launched at $6.99 and is now $21.49. Visual Capitalist priced out ten major services and got about $174 a month if you subscribe to all of them, close to $2,100 a year ([source](https://www.visualcapitalist.com/cost-of-streaming-services-2026/)). Nine of those ten raised prices in 2026 alone.

A homelab won't replace Netflix. It can't conjure shows you don't own. What it replaces is the part of your digital life that has no reason to be a subscription: your own media library, your photos, your files, your notes, your backups. Jellyfin on Bits plays the media I already have to any screen on my network. It costs nothing per month and nobody can reprice it.

## Hardware is the new scarce thing

The other half of the argument is the hardware itself. AI data centers are buying memory faster than the factories can make it, and consumers get what's left. TrendForce reported that conventional DRAM contract prices rose 93 to 98 percent in the first quarter of 2026 alone ([source](https://www.buysellram.com/blog/ram-and-ssd-prices-2026-outlook-2027/)). Gartner estimates combined DRAM and SSD prices up 130 percent by the end of the year, and PC prices up 17 percent compared with 2025 ([source](https://blackbird.ai/blog/ram-and-ssd-price-surge-fuels-narrative-attacks-against-technology-brands/)). On 3 December Micron said it would exit its Crucial consumer business, citing AI data center demand.

Prices are cooling a little, and some SSDs have gotten cheaper again, but nobody is forecasting a return to 2024 prices soon. Building a new server in this market means paying a premium for RAM and storage that you'd have paid half for two years ago.

So the best homelab hardware is whatever you already have, and the useful question is what each machine is good at.

## Giving each machine one job

**Bits is the always-on server.** A laptop idles at low power, rides out a short power cut on its battery and comes with a screen for debugging. It runs Jellyfin, the apps that feed it, and my AI agent. Right now it uses 8.8 GB of its 15 GB of RAM and 49 GB of its 468 GB drive, with a 1 TB USB drive for bulk storage.

**Nightfall is the heavy machine.** The 4070's 12 GB of VRAM is what makes local image generation and larger language models practical. I'd rather not leave a gaming PC running all day, so Bits holds the wake-on-LAN sender and a small `pc-power` script that switches Nightfall between Linux and Windows for a single boot.

**Daybreak is the window into everything.** The Mac reaches Bits and Nightfall over the tailnet as if they were on the same desk, from any network.

![Three machines on a desk joined by thin glowing lines: a tower PC with a green GPU glow, a laptop on a shelf and a laptop in front](network.jpg)

Splitting the work this way beats buying one big server. Each machine does what its hardware suits, and I paid nothing extra.

## What it actually taught me

The honest summary of the first month is that most of the work was fixing problems nobody warns you about.

The NVIDIA driver was broken, and I had to repair it before the GPU was usable at all. The Wi-Fi dropped SSH sessions, which turned out to be a DHCP problem, so I added a watchdog timer that repairs it. After I installed Tailscale, DNS lookups on the machine started failing until I fixed how the VPN and the resolver shared the job. The iCloud login I use to sync my notes expires about monthly on both Bits and Nightfall and needs re-entering. Docker needs sudo on Bits. I kept a note for each of these, and each one cost more time than the parts of the project I was excited about.

That time is the real price of a homelab, and it's a fair one to weigh. If you want to run a service tomorrow and never think about it, pay for the service. A homelab makes sense when you want the thing to exist on your terms, and you're willing to be the person who fixes it.

What you get for that time is understanding. I now know why a container binds to a Tailscale address instead of localhost, and what a DNS resolver does when a VPN takes it over. None of that came from reading about it.

## Putting it behind Tailscale

The single decision I'd recommend to anyone starting is to keep every service private from day one. The services on Bits listen only on its Tailscale address, so nothing is exposed to the open internet. Any device on my tailnet can reach Jellyfin, with no port forwarding and no reverse proxy to patch. For a home setup, that removes most of the security work you'd otherwise owe.

## Where this leaves me

A homelab in 2026 is less about saving money and more about owning a few things outright while everything else gets rented back to you at a rising price. It runs on hardware you probably already have, and splitting jobs across old machines works better than you'd expect.

Start with one machine and one service you'd miss if it disappeared. Put it behind Tailscale and write down every problem you fix. When a second machine has something the first lacks, like a GPU, join them.
