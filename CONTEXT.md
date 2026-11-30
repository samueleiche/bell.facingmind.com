# OM

A mindfulness-bell timer: the app rings a bowl sound at a user-chosen interval to prompt a brief pause. This file is the canonical language for the timer domain — code, tests, and discussions use these terms.

## Language

**Session**:
One timer run: a countdown, then repeating cycles until stopped.
_Avoid_: timer (ambiguous — the device? the run?), run

**Interval**:
The user-chosen duration between bells (the lotus-menu setting), captured immutably when a session starts.
_Avoid_: duration, repeat time

**Cycle**:
One repetition of the interval within a session, on a fixed grid of interval multiples from the session's running epoch.
_Avoid_: lap, loop, round

**Bell**:
The bowl sound — a start bell (optional, at countdown end) or an interval bell (at each grid mark). Marks crossed while the app was suspended stay silent.
_Avoid_: alarm, chime, notification (that's the OS-level message)

**Countdown**:
The 3-2-1 pre-roll before the first cycle, cancellable after a short lock window.
_Avoid_: pre-timer, delay

## Relationships

- A **Session** contains one **Countdown** followed by repeating **Cycles**
- A **Session** captures exactly one **Interval** at start; changing the setting affects only the next session
- Each **Cycle** ends at a grid mark, where an interval **Bell** rings (unless the mark was crossed during suspension)
- The start **Bell** rings when the **Countdown** ends, at the session's running epoch

## Example dialogue

> **Dev:** "If the user changes the **Interval** while a **Session** is running, does the current **Cycle** stretch?"
> **Domain expert:** "No — the **Session** captured its **Interval** at start. The new setting applies the next time they start a session."
>
> **Dev:** "And if the phone sleeps through two grid marks?"
> **Domain expert:** "Those **Bells** are silently skipped. The next bell rings at the next grid mark — the schedule is fixed, it never re-anchors."

## Flagged ambiguities

- "timer" was used for both the whole feature and a single run — resolved: a run is a **Session**; "timer" is only the feature/view name.
- "interval" was used for both the setting and a repetition — resolved: the setting is the **Interval**, one repetition is a **Cycle**. (Conflating them is what allowed the reactive mid-session interval bug.)
