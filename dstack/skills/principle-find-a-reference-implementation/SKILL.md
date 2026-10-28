---
name: principle-find-a-reference-implementation
description: "Apply when something you are building does not work and two attempts have failed the same gate, or before hand-rolling a mechanism a shipped product already contains. Go get the fact from outside — a working app on the machine, a teardown already in the repo, the API's source, the vendor docs, a search — then change the approach. Never spend a third trial on the same premise."
license: MIT
---
# Find a Reference Implementation

When your own attempt will not work, the next fact has to come from outside. Read something that already works — a reference app, the API's source or headers, the vendor documentation, a teardown, a search — and then change the approach.

**Why:** A failed trial tells you only that your premise is wrong. It does not tell you the right one. The working implementation already contains the answer: the call sequence, the timing, the ordering, the retry, the private API, the flag nobody documents. Reading it costs minutes; tuning by trial costs hours and can end in nothing. Trials feel like progress because each one produces output — what they do not produce is new information.

## The loop

1. Build the smallest probe that shows the real behaviour.
2. If it does not do what you want, **stop tuning that knob**. Change the class of action: search the exact symptom, read the reference app or the API's implementation, open the vendor docs.
3. Bring back one external fact, then change the code or the probe *because of it*.

Two attempts failing the same gate is the trigger. A third attempt on the same premise is waste, however cheap it looks.

## Where the reference lives

- **A working product on the machine**, above all a paid one whose entire value is the feature in question. Run it and watch what changes: trace the value, diff the result, time the transitions.
- **A teardown, benchmark, postmortem, or note already in the repo.** Read it before rediscovering its conclusion the hard way.
- **The API's own source, headers, or release notes**; the platform documentation; the ecosystem's standard implementation.
- **A search**, once the symptom can be named: an error string, an attribute that is silently ignored, a call that returns success and does nothing.

## What this looks like when it is skipped

A mechanism is hand-rolled against a guess, a probe is pointed at a cooperative case, and the probe is green — so the guess hardens into a "verified" design. Every later probe that fails gets answered with another parameter tweak instead of a different fact, and the session burns on repetition with a green checkmark next to a broken feature.

Distinct from [Exhaust the Design Space](../principle-exhaust-the-design-space/SKILL.md), which chooses among designs already in hand; this is about going to fetch the design you cannot see yet. Distinct from [Prove It Works](../principle-prove-it-works/SKILL.md), which gates delivery — this gates the next attempt.
