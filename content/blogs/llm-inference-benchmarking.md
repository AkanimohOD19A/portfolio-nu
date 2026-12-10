---
title: "Is Your AI Fast Enough? Why the Usual Speed Test Lies"
date: 2026-12-10
draft: false
format: "blog"        # blog | tutorial | thought
description: "This project measures how fast and how cheaply a small AI model can serve many users, across different software engines, hardware and levels of model shrinking (quantization), and it shows that the usual speed test misreports what people actually feel."
tags: ["AI ENGINEERING", "LLMInference", "LLMOps", "ModelServing", "vLLM", "llamacpp","MLOps", "Python"]
image: ""             # optional cover, e.g. "/images/cover.jpg"
toc: true
---

AI ENGINEERING, IN PLAIN WORDS

[//]: # (# Is your AI fast enough? Why the usual speed test lies)

One small model, one ordinary PC, one free cloud GPU

> Most AI chatbot speed tests report numbers customers never feel. A setup can pass every check and still ship an assistant that creeps under real use. 
> Here we explore why, how to measure the right things, and what to do once you have.

## Why this matters

Picture a small lending app in Lagos that adds an AI assistant for customer questions. The developer says, "We tested it. Average response time is fine." Then the complaints start. It hangs. It freezes when several people use it at once. The cloud bill is far higher than planned.

Three questions sit behind every AI project, and most teams guess at all three:

- Will it feel fast to real people, not just on a test report?
- How many people can it serve at once before it falls apart?
- What is the cheapest setup that still gives a good experience?

This project is a small, free, repeatable test bench that answers them with evidence. We ran it on an ordinary Windows PC with no graphics card, then repeated it on a free cloud GPU.

## How an AI answer actually arrives

An AI reply does not arrive like a web page. It comes in two phases, and customers judge each one differently. First there is a pause while the AI reads your question and gets ready. Then the words stream out one after another, the way ChatGPT types.

![TTFT to TPOT](/images/One_reply-two_phases.png "One reply, two phases")

A long pause makes people think the app is broken. A slow pace makes reading tiring. Both must be good, so a test has to watch each one separately.

## Why the usual speed test lies

The usual load test was designed for web pages, where the reply lands all at once. Point it at a streaming AI and it gets confused. With four users, it reported a first response in about 0.19 seconds. The real pause before the first word was about 0.77 seconds, four times longer.

Think of timing a restaurant with a stopwatch that starts when the waiter says "coming right up" and stops when the last plate lands. You get one number for the whole meal. It says nothing about how long you sat at an empty table, which is the part you felt.

![CPU TEST](/images/CPU-test.png "Our CPU test, 4 users.")

Two things went wrong in our demo:

- **The early signal is a handshake.** The server says "I'm here" almost instantly, long before any word exists. A naive test records that as the response.
- **The big number is mostly answer length.** Total time per request averaged about 20 seconds and reached 44 seconds for the slowest 1 in 20. It tracked the answer's length almost perfectly (correlation 0.99). Long answers look slow even when the system is healthy, so the number says little about service quality.

> Under the strict standard we set for the demo, none of the real conversations passed. The naive test never showed it.

The standard was words at least every 0.1 seconds on average, and a first word within 1 second.

## A better scoreboard: good experiences per second

The fair measure is **goodput**: requests per second that were served well, not merely served. A busy kitchen sends out 100 plates an hour, but half arrive cold. Its throughput is 100. Its goodput is 50.

To count a request as "served well" you first define it. We called it good when the first word showed up within 2 seconds and later words kept a pace of at most 0.2 seconds each. A setup then passes when at least 95% of requests meet that bar. This agreement, made before testing, is called an **SLO** (service level objective). Without one, "fast enough" is an opinion.

Then we add users gradually and watch three stages:

{{< cards >}}
<div class="phase-card" style="--accent: #38d9a9;">

### 1. Few users

Everyone is served quickly. Goodput climbs as users are added.

</div>

<div class="phase-card" style="--accent: #4dabf7;">

### 2. The knee

The machine is full. One more user starts to make everyone wait.

</div>

<div class="phase-card" style="--accent: #ffa94d;">

### 3. Collapse

Requests queue up, the pause grows, and goodput can fall even though the machine is flat out.

</div>
{{< /cards >}}

The *knee* is the number a business actually needs: the most users one machine can serve well. Past it, you add machines or accept unhappy customers. On our CPU the smallest model version held the standard up to 4 users, the middle one up to 3, the largest only at 1. At 6 users all three collapsed, with only about 15% to 23% of requests served well.

## Quantization: what is it, and why it matters

We are not comparing different AI models. We take one model and shrink it three ways, then measure how fast and how good each version is. Later, the same test can compare different engines, meaning the software that runs the model.

### Let's break it down

A model is billions of stored numbers of what we call weights. At full precision each uses 16 bits, a very fine ruler. 
**Quantization** stores each number with fewer bits, rounded to the nearest of a smaller set of allowed values. 
So a "quantizer" is simply the tool that does the rounding. 

#### A *Naira-Kobo* analogy:

| Price list rounded to... | Example price | Detail kept | Compares to |
| :--- | :--- | :--- | :--- |
| The kobo | ₦1,247.38 | Everything | Full precision (16-bit) |
| Nearest naira | ₦1,247 | Almost all | Q8 |
| Nearest ₦50 | ₦1,250 | Enough to shop by | Q4 |

Each step makes the list shorter and loses a little more detail. Q5 sits between Q8 and Q4.

So the choice is a thick, precise book against a thin, fast one. The test asks how thin you can go before customers notice. It matters for three practical reasons:

- **Smaller**. A 1.5-billion-number model at 16 bits is roughly 3 GB (1.5 billion numbers at 2 bytes each). At about 4 bits it shrinks to roughly a quarter of that, plus some overhead. That is the gap between needing a big machine and fitting on an ordinary laptop.
- **Faster**. A processor reads the whole model for every word it writes. Less to read means quicker words and room for more users.
- **Slightly less accurate**. Rounding adds small errors. The real question is how far you can shrink before answers get worse.

In the names Q4_K_M, Q5_K_M and Q8_0, the number is roughly the bits kept. 
**"K_M"** is a recipe from the llama.cpp project that keeps the most sensitive parts at higher precision. For learning, we also wrote a small quantizer of our own and measured the error it adds. The real measurements use llama.cpp's.

## Shrinking the model: what you gain and what you give up

> Think of it like packing a suitcase. 

You can fold clothes neatly (precise, bulky) or vacuum-seal them (compact, slightly creased). Q8 is the roomy suitcase and Q4 the vacuum-sealed one. 
Smaller models need less memory and do less work per word, so more users fit on the same machine. We tested all three on the same small model (Qwen2.5-1.5B-Instruct) and the same ordinary CPU.

![USER-SERVER Distribution](/images/user-server.png "Users served well at once, on one CPU.")

### The scoreboard

| Version | Users served well | Share served well | Perplexity (lower is better) | Quiz (50 questions) |
| :--- | :--- | :--- | :--- | :--- |
| Q4 | 4 | 100% | 10.12 (+4.6% vs Q8) | 96% |
| Q5 | 3 | 95% | 9.79 (+1.3% vs Q8) | 96% |
| Q8 | 1 | 100% (missed at 2, 3 and 4 users) | 9.67 (best) | 96% |

Perplexity measured on 160 chunks of WikiText-2. Quiz: 48 of 50 correct for every version.

Two plain readings follow. First, the biggest version bought a small quality gain, about 5% on perplexity over the smallest, but it served a quarter as many people on this machine. Second, the smallest version lost about 5% on the sensitive quality measure, yet a 50-question quiz could not see any difference. That gap sits well inside the noise of such a small quiz.

Perplexity is a standard "how surprised is the model by normal text" score. It is far more sensitive than a quiz, which is why we use both.

## Adding a GPU
We then repeated the test on a free cloud GPU (an NVIDIA T4) using vLLM, an engine built to serve many users at once. 
The model, the questions and the "served well" standard were identical.

![Good requests per second](/images/good-requests-per-second.png "Good requests per second.")

### The numbers behind it

| Setup | Time per word, 1 user | Good req/s at best load | Cost per million good words (notional) | Quiz |
| :--- | :--- | :--- | :--- | :--- |
| CPU, Q4 | 67 ms | 0.57 (4 users) | $0.35 | 96% |
| GPU, 16-bit | 18 ms | 38.7 (128 users) | $0.06 | 96% |
| GPU, 8-bit | 10 ms | 36.3 (128 users) | $0.06 | 96% |
| GPU, 4-bit | 8 ms | 39.3 (128 users) | $0.06 | 90% |

Three things stand out.

- **Capacity**. At its best load the GPU served 36 to 39 good requests per second, against 0.57 for the CPU at its best. That is about 60 to 70 times more, for roughly 9 times the notional hourly price (`$0.35` against `$0.04`). Per million good words it works out to about `$0.058` against `$0.345`.
- **Where it slows down**. Every GPU version held the standard up to 128 users. At 256 users only 38% to 57% of requests were served well. The GPU kept finishing about 37 to 42 requests per second, but the queue pushed the wait for the first word past 2 seconds. So the knee lies somewhere between 128 and 256 users. We did not test in between.
- **Shrinking helps most when the machine is quiet**. With one user, the 4-bit version produced words in 8 ms against 18 ms at full precision, more than twice as fast. At 64 users its lead was about 14% more good requests per second, and at 128 users about 2%. When the GPU is full, all three cost nearly the same per good word. We have not tested why.

![Share of requests served well at 256 users](/images/requests-shared.png "Request shared @ 256 users.")

On quality, the 4-bit version got 45 of 50 quiz questions right against 48 for the others. With only 50 questions that gap is within noise, because the 95% ranges overlap, so it is not evidence that 4-bit is worse. We did not measure perplexity on the GPU.

One caution: the engine and the hardware changed together, so this run cannot say how much of the speed-up comes from vLLM and how much from the GPU.

## What we found, and what we cannot claim

{{< cards cols="2" >}}
<div class="phase-card" style="--accent: #38d9a9;">

### What the evidence supports

* A conventional load test misreports streamed AI latency: 0.19 s reported against a 0.77 s real pause.
* On a small CPU, quality costs capacity: Q8 served 1 user well, Q5 served 3, Q4 served 4. Per good word, Q4 cost about half of Q5 in notional dollars, and that held across five rounds and a repeat run.
* Q4 loses about 5% on perplexity relative to Q8, and a 50-question quiz cannot detect it.
* A free GPU served about 60 to 70 times more good requests per second than the CPU, though engine and hardware changed together.

</div>

<div class="phase-card" style="--accent: #ffa94d;">

### What we will not claim

* That Q4 peaks at 4 users. We tested 1, 2, 3, 4 and 6, so its true peak may lie between 4 and 6.
* Real dollar costs. The $0.04 an hour is notional, for comparing setups with each other.
* That any of this holds for other models or computers. We tested one model on one machine.
* That vLLM alone explains the GPU speed-up.

</div>
{{< /cards >}}

The overnight repeat settled one puzzle and left another. 
The earlier Q4 dip at two users did not come back, and a rerun of Q4 matched the first within about 6% at every load up to four users, so the machine did not drift. But Q8 collapsed at three users (about 5% served well) in all five rounds, then recovered to 90% at four. 
It repeated, so it is not random noise. We do not yet know why.

## How the experiment ran

The whole experiment runs from one command, so anyone can repeat it and get a report without understanding the plumbing. 
A short settings file says which model, how many pretend customers, and what counts as "served well". The tool sends realistic questions at the AI engine, writes down the arrival time of every single word, and turns those timings into the scoreboard and a cost estimate.

![One benchmark run](/images/benchmark-run.png "One benchmark run.")

## Who benefits, and how
Anyone planning to put an AI assistant in front of customers gains from testing it the way customers experience it, before launch and before the bill arrives.

| Who | Typical question | What this test gives them |
| :--- | :--- | :--- |
| Small business with a support chatbot | "Can one cheap computer handle our busiest hour?" | The number of simultaneous chats a machine serves well, so you buy the right size instead of guessing |
| Bank or fintech | "Can we keep customer data in-house and still be fast?" | Evidence that a small model on your own hardware meets your response standard |
| School or training centre | "Will it work for a whole class at once?" | A clear limit such as "about four students at a time per machine" |
| NGO or public service | "We have no cloud budget." | A free, repeatable way to pick the smallest model that still gives acceptable answers |


- **Fewer surprises**. Problems show up in a test report, not in front of customers.
- **Lower cost**. You pay for the capacity you need. On the same machine the smallest version served four users where the largest served one.
- **Honest vendor conversations**. Ask any supplier, "Show me the pause and the pace under load, not an average." One who cannot answer has told you something.

The tool does not decide for you. It gives you the evidence to make the call.

## Limits, and what comes next
These results come from one small model on one ordinary PC and one free GPU. Treat them as a worked example of the method, not a ranking to rely on elsewhere. Still to come:

- A closer look at the Q8 collapse at three users, and a test at five users to find where Q4's peak really lies.
- Loads between 128 and 256 users on the GPU, a check on whether the GPU or the load generator is the limit, a quality score for the GPU versions, and the same engine on both kinds of hardware.
- Real prices in place of the notional $0.04 an hour.

## Glossary
| Term | Plain meaning |
| --- | --- |
| Token | A word or word-piece; the unit an AI writes in |
| TTFT | Time to first token: the pause before the first word |
| TPOT | Time per output token: the pace of words after that |
| Goodput | Requests per second that were served well, not just served |
| SLO | Your agreed standard for "served well" |
| Concurrency | How many people use the system at the same moment |
| Knee | The load beyond which waiting starts to climb |
| Quantization | Storing the model's numbers with less precision to make it smaller and faster |
| Q4, Q5, Q8 | Roughly 4, 5 or 8 bits kept per number: smaller to larger |
| Perplexity | A sensitive score of how well a model predicts normal text; lower is better |
| llama.cpp | A free program that runs AI models on ordinary computers |

## Repository
[GitHub: LLM inference benchmark lab](https://github.com/AkanimohOD19A/llmbench)