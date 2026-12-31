---
title: "Is Your AI Getting Worse? Why a Green Dashboard Can Lie"
date: 2026-12-31
draft: false
format: "blog"        # blog | tutorial | thought
description: "A small, repeatable project that records every AI request, tests answer quality on a schedule, stores both in one place, and alerts when quality or cost drifts. It shows how a dashboard can stay green while the answers get worse, and how to trace the cause to one step."
tags: ["AI ENGINEERING", "LLMObservability", "LLMOps", "OpenTelemetry", "Grafana", "ClickHouse", "MLOps", "Python"]
image: ""             # optional cover, e.g. "/images/concept-green-board-red-quality.png"
toc: true
---

AI ENGINEERING, IN PLAIN WORDS

One fake AI app, one free cloud machine, one dashboard I would want on my first night on call

> Most AI dashboards tell you how fast the answers arrive and how often they fail. They say nothing about whether the answers are any good.
> Here we build a small setup that watches both, break it on purpose, and trace the damage to one step.

## Why this matters

Imagine you run a small restaurant kitchen, and a new cook (the LLM) makes the food. Customers can't see inside the kitchen. 
How do you know all is well? We watch for two things:
- How fast do plates come out (Latency), and how often does the cook drop one? (*break it* | Errors)
- Is the food actually good? That's quality.

![GREEN BOARD - RED QUALITY](/images/llm-obvs/concept-green-board-red-quality.png "Same app, same traffic. Only the prompt changed.")

Most dashboards only watch the first one. Log it and ship. 
The trap is that a cook can send plates out quickly, without dropping any, while serving poor meals. 
Everything looks green and the customers are unhappy. 

So, we rebuild the entire thing and initiate the breaks ourselves.
A support assistant @ a small payments app. Someone tweaks its instructions (*the prompt*).
... Replies still arrive in the same time, and nothing errors out - surely *no issue*, then 
the answers start to sour, slowly become vague and nobody notices until customers complain.

Leaving us with the question, and justification of this project:
> how would you know, before they do?

## We run four jobs

{{< cards cols="2" >}}
<div class="phase-card" style="--accent: #38d9a9;">

### 1. Tracing

Records what happens on every request, step by step.

</div>

<div class="phase-card" style="--accent: #4dabf7;">

### 2. Evals

Tests answer quality on a schedule, like a small exam.

</div>

<div class="phase-card" style="--accent: #a78bfa;">

### 3. Storage and the board

Keeps traces and exam scores in one place and draws a dashboard.

</div>

<div class="phase-card" style="--accent: #ffa94d;">

### 4. Alerts

Tells someone when quality or cost drifts.

</div>
{{< /cards >}}

![How the pieces connect](/images/llm-obvs/diagram-architecture.png "The app, the Collector, ClickHouse, Grafana and Phoenix.")


This is such an exciting project for me, and it stays within the scope of a **successful** and **lean** proof of concept. It runs on a free cloud machine with a fake model and made-up traffic, so it costs nothing in model fees. Let's go into the details.

> Using our cooking analogy. Here is who does what:

| Piece | Think of it as | Job                                                                                             |
| :--- | :--- |:------------------------------------------------------------------------------------------------|
| The app | The cook | A small fake question-answering app: *retrieve* / look up documents, *rank* them, ask the model |
| OpenTelemetry | The note-taking standard | A common way of writing down what each step did                                                 |
| The Collector | The mail room | Takes the notes from the app and forwards copies                                                |
| ClickHouse | The filing cabinet | Stores every trace and every exam score                                                         |
| Grafana | The wall display and the alarm | Draws the board and runs the alert rules                                                        |
| Phoenix | A magnifying glass | Lets you open one single request and look inside                                                |
| The eval harness | The exam | 19 fixed questions with known answers                                                           |

## How one AI request is recorded

So, when someone asks the app a question, it takes notes on each step. One timed step with some labels is a **span**. All the spans from one request, linked together by a shared ID, make a **trace**. Think of a trace as the receipt for one request.

![One request as a tree of spans](/images/llm-obvs/diagram-trace-tree.png "Each span points to its parent, which is how the tree is rebuilt.")

When the exam asks the app a question, five spans are recorded:

1. `eval.task`, the exam wrapper
2. `rag.request`, the app handling the question
3. `rag.retrieve`, looking up documents
4. `rag.rerank`, ranking them
5. `chat fake-small`, the model call

Real customer traffic has the same shape without the first wrapper, so four spans.

OpenTelemetry has agreed names for the labels on a model call, called the **GenAI conventions**. 
They are still marked as in development, so names may change. 
Here is one real row, straight from the database:

![One raw row from ClickHouse](/images/llm-obvs/terminal-footprint-and-clickhouse-rows.png "The model name, token counts and our own labels, all on one span.")

On the `chat fake-small` span you can read the operation (`chat`), the provider, the model, the input and output tokens, 
and the finish reason. 
On top of those I added _cost_ labels with an `app.` prefix: _tenant_, _feature_, _prompt version_, _cost_ and _answer size_. 
Those are what let the board answer "cost per customer and feature" and "which prompt produced this".

## Quality is an exam

A **trace** tells you what happened. It does not tell you if the answer was right. 
For that there is a small exam: 19 questions with known answers, run through the same app.

- 16 are everyday questions the good prompt should get right.
- 3 are unanswerable on purpose. A perfect score would look suspicious, and these keep the baseline honest.

A good run scores **16 out of 19, an average of 0.842**. 
Each result is stored with the ID of the trace that produced it. That link is the whole trick of this project.

![Eval score across seven days](/images/llm-obvs/eval-panel-7d.png "One point per run. The two dips are the times I broke the prompt on purpose.")

## The board, panel by panel

![The healthy board](/images/llm-obvs/board-healthy.png "All six panels, healthy.")

| Panel | What it answers |
| :--- | :--- |
| Latency p50 and p95 | How long do model calls take? Half of them, and the slowest 1 in 20 |
| Error rate | How often do calls fail? (The fake model times out now and then, on purpose) |
| Tokens per interval | How much text goes in and out? |
| Cost per tenant and feature | Which customer and which feature is spending the money? |
| Eval score, one point per run | Is the food actually good? |
| Failing eval tasks with trace evidence | Which questions failed, and which trace to open |

Every panel is plain SQL over one ClickHouse table. That is the part I would defend: traces and exam scores sit in the same store, so the board can join them.

![The SQL behind a panel](/images/llm-obvs/panel-sql.png "A panel is just a query.")

## Break it on purpose

A monitoring setup you have never seen fail is a setup you do not yet trust. So I changed the prompt to a deliberately vague one, called `v2_bad`, and watched.

![The demo, step by step](/images/llm-obvs/diagram-break-it-sequence.png "Break the prompt, watch the score, get the alert, find the step.")

{{< cards >}}
<div class="phase-card" style="--accent: #38d9a9;">

### 1. Healthy

Good prompt. Exam score 16 of 19. Board quiet. Alerts quiet.

</div>

<div class="phase-card" style="--accent: #ff6b6b;">

### 2. Broken

Vague prompt. Exam score 0 of 19. Speed and errors look normal. The eval alert fires.

</div>

<div class="phase-card" style="--accent: #4dabf7;">

### 3. Found and fixed

The table points to the failing traces. Restore the prompt. The alert resolves.

</div>
{{< /cards >}}

The exam, before, during and after:

![16 of 19, then 0 of 19, then 16 of 19](/images/llm-obvs/eval-cli-good-vs-bad.png "Same questions. Only the prompt changed.")

And the board after the change:

![The board after the bad prompt](/images/llm-obvs/board-broken.png "The eval line drops to zero. The bottom table fills with the same vague answer.")

Speed and error rate barely moved. The eval line fell to zero, and every failing row in the bottom table shows the same reply: "I think it depends. Please check the docs."

## The alert fires

Within a minute or two of the break, the alert rule tripped:

![The alert rule in Firing state](/images/llm-obvs/alert-firing-eval.png "Eval score dropped: firing.")

The rule itself is short enough to read at a glance: take the latest exam run, average the scores, and fire when it is below 0.6.

![The rule's query and threshold](/images/llm-obvs/alert-rule-detail.png "One query, one threshold.")

A small container I wrote stands in for Slack or a pager. It received the message:

![The alert sink log](/images/llm-obvs/alert-sink-log.png "FIRING and RESOLVED lines for both alerts.")

## Which step broke?

A score tells you that something broke. It does not tell you where. Each failing row on the board carries a trace ID. I copied one into Phoenix:

![A failing row and its trace ID](/images/llm-obvs/evidence-table-trace-id.png "The highlighted ID is the one I looked up.")

![The same trace in Phoenix](/images/llm-obvs/phoenix-trace-lookup.png "Filtering by trace_id shows the five spans of that exact request.")

From a failing exam question I landed on the exact request, with its lookup, ranking and model steps. Opening the model span shows the labels, including `app.prompt_version`:

![The model span's attributes](/images/llm-obvs/phoenix-span-attrs.png "The model, tokens, prompt version and tenant, all on one span.")

That is the on-call story in one line: **the board says something broke, the trace says where.**

## Failed calls show up too

The fake model sometimes times out on purpose. In Phoenix a failed call looks like this:

![A trace with a timeout](/images/llm-obvs/phoenix-error-trace.png "The model span is marked as an error, and the failure carries up to its parent.")

The `error.type` label (`TimeoutError`) is what makes an error-rate panel possible without reading error messages.

## The fix

I restored the good prompt and re-ran the exam. The score came back, and a minute or so later the alert resolved.

![The board after recovery](/images/llm-obvs/board-recovered-24h.png "The eval line is back up.")

![The alert back to Normal](/images/llm-obvs/alert-resolved-eval.png "Eval score dropped: normal again.")

The rule's history keeps the whole cycle, so there is a record of when it broke and when it recovered:

![Alert state history](/images/llm-obvs/alert-history-eval.png "Normal, alerting, normal, alerting.")

## A second alert, and a false alarm

I also added a cost alert: fire when spending in the last 15 minutes is more than twice the 24-hour baseline.

![The cost alert firing](/images/llm-obvs/alert-firing-cost.png "Cost drifted above baseline.")

![Cost alert history](/images/llm-obvs/alert-history-cost.png "It fired and recovered several times.")

It works, and it taught me a flaw. My free cloud machine (_Codespace_) sleeps when idle. 
When it wakes, the traffic generator sends a burst against a thin baseline, and the alert fires with no real incident. 
A real setup needs a minimum baseline before the rule is allowed to fire. 
I would rather show you the false alarm than hide it.

## Two tools, two jobs

The same traces went to two places. They answer different questions.

| | Grafana with ClickHouse | Phoenix |
| :--- | :--- | :--- |
| Best at | "What is wrong, across customers and time?" | "What happened inside this one call?" |
| Cost per customer and feature | One SQL query, already a panel | Shows $0, because it has no price for my fake model |
| Alerts | Both rules fired | Not tested |
| Model spans | Raw labels | Recognised as LLM calls, with tokens and model |
| Other spans | Raw labels | Shown as "unknown" kind, because my app does not set that label |
| Answer text | A short opt-in preview column | Not shown, since I log no message content by default |
| Find why the score dropped | The evidence table gives the trace ID | One filter on that ID |

![Phoenix's trace list](/images/llm-obvs/phoenix-trace-list.png "Volume, latency and errors across all traces.")

They are complements, not rivals. 
On an actual call I would want both, and the _trace ID_ is the link between them. 
I only tested Phoenix for the trace view. _I did not run Langfuse_.

## What it costs to run

![Containers and their memory](/images/llm-obvs/terminal-footprint-and-clickhouse-rows.png "docker stats on the demo machine.")

Idle memory in my run:

| Service | Memory |
| :--- | :--- |
| Phoenix | about 580 MiB (684 MiB in a second reading) |
| ClickHouse | about 230 MiB |
| Grafana | about 222 MiB |
| The Collector | about 27 MiB |

Grafana, ClickHouse and the Collector together come to about 479 MiB, which is less than Phoenix alone. ClickHouse held 7,002 spans in 211 KiB on disk. These figures are from one small demo with made-up traffic, so treat them as a rough guide.

## What we found, and what we cannot claim

{{< cards cols="2" >}}
<div class="phase-card" style="--accent: #38d9a9;">

### What the evidence supports

* Speed and error charts stayed normal while the exam score fell from 16 of 19 to 0 of 19.
* An eval-score alert caught it, and resolved when the prompt was fixed.
* Storing traces and exam scores together lets a failing score lead straight to the trace behind it.
* The monitoring side (Grafana, ClickHouse, the Collector) is light: about 479 MiB together at idle.

</div>

<div class="phase-card" style="--accent: #ffa94d;">

### What we will not claim

* That this proves quality on a real model. The model is fake and the traffic is made up.
* That 19 questions is enough. A real exam needs many more.
* That the cost alert is production-ready. It gave a false alarm after the machine woke up.
* Anything about Langfuse. I did not test it.

</div>
{{< /cards >}}

## Who benefits, and how

Anyone putting an AI assistant in front of customers gains from watching quality, not just speed.

| Who | Typical question | What this setup gives them |
| :--- | :--- | :--- |
| A small business with a support chatbot | "Did last week's tweak make the replies worse?" | A score that moves when the answers change, and an alert |
| A bank or fintech | "Can we watch cost per customer and per feature?" | One query that already answers it |
| A team on call | "The score dropped. Where do we look?" | A trace ID on every failing row |
| A learner or small team | "We have no budget for a big observability tool." | A free-tier setup that fits in a few hundred megabytes |

- **Fewer surprises.** A quality drop shows up on a board and in an alert, not in a customer complaint.
- **Faster diagnosis.** Going from "score dropped" to "this exact request" takes one copy and one filter.
- **Honest conversations.** Ask any vendor, "Show me quality over time, not just speed." One who cannot has told you something.

The setup does not decide for you. It gives you the evidence.

## Run it yourself

The whole thing starts from one command and fits in a free-tier GitHub Codespace.

```bash
docker compose -f docker-compose.yml -f docker-compose.phoenix.yml up -d
# the board is on port 3000, Phoenix on 6006
bash scripts/break_it.sh        # switch to the vague prompt and run the exam
python -m evals.runner          # restore the good prompt: the alert resolves
```

The [README](https://github.com/AkanimohOD19A/llmobvs#) in the repository has the full sequence, including seeding the board so it is not empty on first load. Keep the forwarded ports private. The passwords in the demo are throwaway ones.

## Limits, and what comes next

These results come from a fake model, made-up traffic and one small machine. Treat them as a worked example of the method, not as numbers to rely on elsewhere. Still to do:

- Swap the fake model for a real one, with real prices.
- Add many more exam questions.
- Give the cost alert a minimum baseline, so it stops firing after a wake-up.
- Set the missing span kinds, so Phoenix shows the lookup and ranking steps properly.
- Try Langfuse with the same traces, and compare.

## Glossary

| Term | Plain meaning |
| --- | --- |
| LLM | The AI language model that writes the answers |
| Observability | Being able to see what a system is doing from the outside |
| OpenTelemetry (OTel) | A common standard for recording what an app does |
| Span | One timed step, with labels |
| Trace | All the spans from one request, linked by a shared ID |
| Eval | A fixed exam used to score answer quality |
| Prompt | The instructions given to the model |
| Tenant | One customer of the app |
| p50 and p95 | The middle value, and the value that 95% of requests beat |
| Collector | The program that receives traces and forwards them |
| ClickHouse | A fast database that stores the traces and scores |
| Grafana | The tool that draws the board and runs alerts |
| Phoenix | A tool for opening and inspecting single traces |
| Alert rule | A query plus a threshold that sends a message when crossed |

## Repository
[GitHub: LLM observability and eval dashboard](https://github.com/AkanimohOD19A/llmobvs)
