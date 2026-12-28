# Orbit launch drafts

Replace [link] with the published journal URL before sharing.

## Twitter

I gave my coding agent one prompt. It made 11 model requests, ran 49 tool calls and processed 198,074 tokens. It still couldn't finish counting the files.

I wrote about building Orbit from scratch, with the diagrams, benchmark traces and failures. [link]

## Twitter thread

1/ I built Orbit to understand what happens between model calls. One prompt about my repository used 198,074 tokens on a 32,000-token working budget. How does that add up?

2/ My first agent could list a folder and read a file. I asked it to trace its own read tool. Three times, it read two root documents and concluded the implementation was missing.

3/ Another question asked for a lockfile entry at offset 66,978. The reader could show only the first 12,000 characters. No amount of asking the model to look harder was going to fix that.

4/ I added a repository map, ranked paths, literal search and offset reads. On six live attempts across two configurations, Orbit independently searched for the package and read 400 characters around the right entry.

5/ On eight questions repeated three times, V1 scored 16/24. V2 Retrieval scored 21/24 and Full scored 22/24. Full also used 62.7% more tokens than V1. The V1 run was four days earlier.

6/ The 198,074-token session was a separate test. Each request could carry earlier history again. The terminal showed 89% occupancy for the last call while the token counters added up all eleven.

7/ Orbit reported missing file contents and said it would read them again. I didn't save enough telemetry to count the rereads. That's the next thing I want to measure. The journal includes the diagrams and all 72 scored traces. [link]

## LinkedIn

I asked Orbit, a coding agent I built from scratch, to count my repository's files, explain their responsibilities and find three unresolved bugs. After 49 tool calls, it still couldn't give me a complete count.

The interesting part was the accounting. My terminal showed 89% context usage while the session had processed almost 200,000 tokens. The first number described the last request. The second counted repeated history across eleven calls.

To understand how I got there, I went back through the Git history and the benchmark traces. On the same eight questions repeated three times, the first harness scored 16/24. Adding retrieval brought that to 21/24. The full context configuration reached 22/24 and consumed 62.7% more tokens than the original.

I can't credit memory for the extra answer. Neither notes tool ran in the controlled comparison. The broader repository task also exposed a gap in my logging. I could see the model discussing missing evidence but couldn't measure the exact cost of retrieving it again.

I put the original diagrams, interactive budget examples and all 72 scored attempts into a developer journal. I'd especially like feedback on how to test evidence retention across longer tasks.

[link]

## Friends

I wrote up how I built Orbit, including the time it spent almost 200k tokens and still couldn't count my files. Try the token simulator in chapter 9. Let me know where the explanation gets confusing! [link]
