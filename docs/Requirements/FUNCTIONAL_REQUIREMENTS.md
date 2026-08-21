# Functional Requirements

## 1. Purpose

This document defines the functional requirements for the habit-tracking web application.

The application allows users to create recurring habits, manually record whether they completed them, organize habits under goals, monitor streaks, and analyze historical consistency through charts and statistics.

The application is intentionally direct and non-gamified. Its primary purpose is fast, accurate habit tracking and transparent visualization of the user's behavior.

This document defines functional behavior only. Non-functional requirements such as scalability, security hardening, performance targets, deployment architecture, availability, and observability are outside the scope of this document.

---

## 2. Product Scope

The initial application shall provide:

- User authentication.
- Habit creation, editing, and deletion.
- Recurring habit scheduling.
- Daily habit tracking.
- Weekly habit tracking.
- Manual completion and undo.
- Manual skipping.
- Automatic transition of expired incomplete occurrences to skipped.
- Individual habit streaks.
- Goal-level streaks.
- Contribution charts.
- Habit-specific analytics.
- Goal-specific analytics.
- Global analytics.
- Weekly and monthly analytics.
- Habit consistency measurements.
- Goal consistency measurements.
- A global contribution chart.
- A yearly contribution heatmap.
- Light and dark themes.
- Responsive web UI.

The application shall not require gamification, XP, points, virtual currencies, leaderboards, achievements, or similar mechanics.

---

# 3. Core Domain Concepts

## 3.1 User

A user owns all habits, goals, schedules, completion records, and personal settings associated with their account.

A user's data shall be isolated from all other users.

## 3.2 Habit

A habit represents a recurring behavior that the user intends to perform.

A habit shall have, at minimum:

- Name.
- Optional description.
- Schedule.
- Optional goal association.
- Creation timestamp.
- Update timestamp.
- Active/inactive state.

A habit is not inherently a daily task. Its schedule determines when an occurrence is expected.

Examples:

- Read 10 pages — daily.
- Gym — three times per week.
- Hiking — once per week.
- Clean room — once per week.

## 3.3 Goal

A goal groups related habits.

A goal may contain zero or more habits.

Examples:

```text
Fitness
├── Gym
├── Hiking
└── Running

Programming
├── LeetCode
├── Read technical papers
└── Build project
```

Goals shall not require a filesystem-style storage model. The hierarchy is a logical relationship represented by the application's data model.

A habit may exist without belonging to a goal.

A goal may have its own:

- Contribution chart.
- Consistency statistics.
- Weekly analytics.
- Monthly analytics.
- Streak.

## 3.4 Habit Occurrence

A habit occurrence represents one expected opportunity to complete a habit according to its schedule.

An occurrence shall have a lifecycle.

Possible states:

```text
pending
completed
skipped
```

The application shall derive statistics and streaks from occurrences rather than simply storing a mutable streak counter as the source of truth.

Historical occurrence records shall remain associated with the schedule that produced them so that changing a habit's future schedule does not rewrite historical behavior.

---

# 4. Habit Scheduling

## 4.1 General Requirements

The scheduler shall determine when a habit is expected to be performed.

Schedules shall be recurring rather than tied to a specific calendar date.

The initial scheduling model shall support:

1. Daily schedules.
2. Weekly schedules.

The design shall permit additional schedule types to be introduced later without invalidating historical data.

## 4.2 Daily Schedule

A daily habit produces one expected occurrence for every calendar day during which the habit is active.

Example:

```text
Read 10 pages
Schedule: Daily
```

Expected occurrences:

```text
Monday    → 1 occurrence
Tuesday   → 1 occurrence
Wednesday → 1 occurrence
...
```

## 4.3 Weekly Schedule

A weekly habit specifies the required number of completions within each calendar week.

Examples:

```text
Hiking
Schedule: 1 time per week
```

or:

```text
Gym
Schedule: 3 times per week
```

A weekly schedule does not require a specific weekday.

For example, if Hiking is configured for once per week, completing it on Sunday, Wednesday, or Saturday satisfies that week's requirement.

The system shall not mark the habit as missed merely because it was not completed on a particular day within the week.

## 4.4 Multiple Completions for Weekly Habits

If a habit is scheduled for one completion per week and the user completes it multiple times during that week, only the required number of completions shall count toward schedule fulfillment.

Example:

```text
Hiking
Required: 1/week

Sunday     ✓
Wednesday  ✓
```

The week is considered fulfilled after the first valid completion.

Additional completions shall not artificially increase schedule fulfillment, streak length, or consistency above 100%.

The system may retain additional completion events in historical activity data if useful for future analytics.

For a habit requiring three completions per week:

```text
Gym
Required: 3/week

Monday     ✓
Wednesday  ✓
Saturday   ✓
```

The weekly requirement is fulfilled.

A fourth completion does not increase the weekly completion ratio beyond 100%.

## 4.5 Week Boundary

The default first day of the week shall be Sunday.

The user shall be able to change the first day of the week through settings in a future settings implementation.

Changing the preferred first day of the week shall affect future schedule interpretation and analytics according to the new setting. Historical records shall not be rewritten.

---

# 5. Occurrence Lifecycle

## 5.1 Pending

A scheduled occurrence shall initially be `pending`.

A pending occurrence represents an expected habit that has not yet been completed or skipped.

The current day's occurrences shall remain pending until the day expires.

## 5.2 Completed

A user shall be able to mark a pending occurrence as completed with a single primary interaction.

The application shall provide an undo action so the user can revert a completion while the occurrence remains editable.

For weekly schedules, a completion shall satisfy one required occurrence within the applicable week.

## 5.3 Manually Skipped

A user shall be able to explicitly mark an occurrence as skipped.

A skipped occurrence shall negatively affect relevant statistics and shall not be treated as if it never existed.

The user shall be able to undo or modify a skip before the occurrence becomes finalized.

## 5.4 Automatic Skipping

If a required occurrence remains incomplete when its applicable time period expires, the system shall automatically transition it to `skipped`.

For a daily habit:

```text
August 18
23:59 → pending

August 19
00:00 → skipped
```

The occurrence shall not become skipped before the day ends.

Once the occurrence has passed its editable boundary, the user shall not be able to change its state.

For weekly schedules, an unmet weekly requirement shall be finalized as skipped when the applicable week ends.

---

# 6. Completion and Consistency

## 6.1 General Principle

The application shall represent actual behavior rather than hide failures.

Skipped occurrences shall affect calculations.

The system shall not silently exclude skipped occurrences from consistency metrics.

## 6.2 Daily Completion Percentage

For a given day, completion percentage shall represent the proportion of scheduled required work completed for that day.

The current day shall be calculated using its current state, including pending occurrences.

Example:

```text
8 required occurrences
5 completed
3 pending

Daily completion = 5 / 8 = 62.5%
```

At the end of the day, if the three pending occurrences become skipped:

```text
5 completed
3 skipped

Daily completion remains 5 / 8 = 62.5%
```

Skipped occurrences therefore permanently affect the historical result.

## 6.3 Weekly Habit Completion

For a weekly habit, the completion ratio shall be based on the required number of completions.

Example:

```text
Required: 3/week
Completed: 2
Skipped/unfulfilled: 1

Completion = 2 / 3 = 66.7%
```

Additional completions beyond the configured requirement shall not push the percentage above 100%.

## 6.4 Habit Consistency

Each habit shall have an individual consistency metric based on its scheduled requirements and actual outcomes.

The application shall provide at least:

- Current period consistency.
- Weekly consistency.
- Monthly consistency.
- Overall/all-time consistency.

The exact presentation may evolve, but the underlying calculation shall include skipped requirements.

---

# 7. Streak Engine

## 7.1 Fundamental Requirement

The streak engine shall be a fundamental domain component.

Streaks shall be calculated from scheduled occurrences and their outcomes rather than maintained solely as manually updated counters.

The engine shall support:

- Habit streaks.
- Goal streaks.

A single global "perfect adherence" streak shall not be required.

## 7.2 Habit Streak

Every habit shall inherently participate in its own streak.

There shall be no separate `must`, `core`, or `streak relevant` flag.

A habit's schedule determines its streak opportunities.

Examples:

```text
Daily habit
→ consecutive completed days.

Once-per-week habit
→ consecutive weeks in which the requirement was fulfilled.

Three-times-per-week habit
→ consecutive weeks in which all three required completions were fulfilled.
```

## 7.3 Streak Break

A habit streak shall break when the required scheduled occurrence or requirement for the applicable period is not fulfilled.

For example:

```text
Hiking
Required: 1/week

Week 1 → completed
Week 2 → completed
Week 3 → skipped
Week 4 → completed
```

Results:

```text
Current streak: 1 week
Longest streak: 2 weeks
```

A skipped occurrence shall therefore affect the streak.

## 7.4 Current and Longest Streak

Each habit shall expose:

- Current streak.
- Longest streak.

The streak unit shall correspond to the schedule.

Examples:

```text
Daily habit:
Current streak = 12 days

Weekly habit:
Current streak = 7 weeks
```

## 7.5 Goal Streak

Goals shall have their own streak derived from the streaks of their associated habits.

The goal streak shall be based on the goal's scheduled habit requirements.

A goal shall not be considered successful merely because one habit inside it was completed.

The exact aggregation rule shall ensure that all required habit occurrences belonging to the goal for the applicable period are fulfilled.

Example:

```text
Fitness

Gym       3/week
Running   2/week
Hiking    1/week
```

A goal period is fulfilled only when all applicable requirements are fulfilled.

The goal shall expose:

- Current streak.
- Longest streak.

## 7.6 Global Level

The application shall not use a single global streak that requires every habit in the entire account to be completed.

Global activity shall instead be represented through aggregate consistency, completion statistics, and contribution visualization.

This prevents adding more habits from making a universal streak increasingly punitive and meaningless.

---

# 8. Goals and Habit Grouping

## 8.1 Goal Creation

Users shall be able to create goals.

A goal shall have:

- Name.
- Optional description.
- Creation timestamp.
- Update timestamp.
- Active/inactive state.

## 8.2 Assigning Habits

A habit may optionally belong to one goal.

Users shall be able to:

- Assign a habit to a goal.
- Move a habit between goals.
- Remove a habit from a goal.

Moving a habit shall not rewrite historical completion records.

Historical records shall remain attributable to the habit.

## 8.3 Goal Aggregation

A goal shall aggregate the activity of its child habits.

The goal shall provide:

- Completion percentage.
- Consistency.
- Contribution heatmap.
- Weekly analytics.
- Monthly analytics.
- Current streak.
- Longest streak.

---

# 9. Contribution Visualization

## 9.1 Global Contribution Chart

The application shall provide a GitHub-style yearly contribution heatmap.

Each cell represents the user's completion percentage for the applicable date.

The intensity shall increase as the percentage of required work completed increases.

Conceptually:

```text
0%       → empty
low      → low intensity
medium   → medium intensity
high     → high intensity
100%     → maximum intensity
```

The exact visual scale is a UI concern and may change.

## 9.2 Current Day

The current day's contribution cell shall be live.

Pending occurrences shall remain part of the denominator.

Example:

```text
10 required
7 completed
3 pending

Current day = 70%
```

The cell may visually indicate that the day is still in progress.

## 9.3 No Scheduled Activity

A day with no scheduled required activity shall not be treated as a failed day.

It shall be represented separately from a 0% completion day.

This distinction is required to prevent intentional rest days or inactive periods from appearing as failures.

## 9.4 Habit Contribution Chart

Every habit shall have its own contribution history.

The habit detail view shall provide a calendar/heatmap representing that habit's historical scheduled completion.

The visualization shall respect the habit's schedule.

For example, a weekly Hiking habit shall not display unscheduled weekdays as failed occurrences.

## 9.5 Goal Contribution Chart

Every goal shall have its own contribution chart aggregated from the habits belonging to that goal.

The goal chart shall represent the completion percentage of its applicable scheduled requirements.

---

# 10. Habit Detail View

Each habit shall have a dedicated detail view.

The view shall provide:

- Habit name.
- Description, if present.
- Schedule.
- Goal, if assigned.
- Current streak.
- Longest streak.
- Current consistency.
- Weekly consistency.
- Monthly consistency.
- Overall consistency.
- Contribution heatmap.
- Completion history.
- Skipped history.
- Weekly analytics.
- Monthly analytics.

The user shall be able to access the habit's edit controls from this view.

---

# 11. Goal Detail View

Each goal shall have a dedicated detail view.

The view shall provide:

- Goal name.
- Description, if present.
- Associated habits.
- Goal consistency.
- Current streak.
- Longest streak.
- Contribution heatmap.
- Weekly analytics.
- Monthly analytics.
- Breakdown of individual habit performance.

The user shall be able to add, remove, and reorganize associated habits.

---

# 12. Dashboard / Today's View

The primary application view shall provide the user's current scheduled activity.

It shall show:

- Today's scheduled habits.
- Completion state for each habit.
- Pending state.
- Skipped state where applicable.
- One-tap completion.
- Undo completion.
- Manual skip.
- Daily completion percentage.
- Relevant current streak information.
- Access to goals and habit details.

The current view shall prioritize fast interaction over detailed analytics.

The user should be able to open the application and record a habit with minimal interaction.

---

# 13. Weekly Analytics

The application shall provide weekly analytics at the appropriate levels:

- Global.
- Goal.
- Habit.

Weekly analytics shall include, at minimum:

- Completion percentage.
- Number of completed requirements.
- Number of skipped requirements.
- Number of scheduled requirements.
- Trend relative to previous weeks where applicable.

For weekly-scheduled habits, analytics shall respect the configured weekly requirement rather than counting arbitrary extra completions as additional required work.

---

# 14. Monthly Analytics

The application shall provide monthly analytics at the appropriate levels:

- Global.
- Goal.
- Habit.

Monthly analytics shall include, at minimum:

- Completion percentage.
- Completed requirements.
- Skipped requirements.
- Scheduled requirements.
- Historical trend.

The system shall preserve the distinction between:

- Completed.
- Skipped.
- Pending/current.

Historical pending occurrences shall not exist after their applicable period has expired.

---

# 15. Habit Strength

The application shall expose longer-term habit consistency information.

The initial implementation shall avoid presenting an opaque or pseudo-scientific "habit strength" score.

Instead, habit strength shall be represented through understandable measurements such as:

- 30-day consistency.
- 90-day consistency.
- All-time consistency.
- Current streak.
- Longest streak.

A more sophisticated habit-strength calculation may be introduced later without changing the underlying occurrence history.

---

# 16. Habit Lifecycle

Users shall be able to:

- Create a habit.
- Edit a habit.
- Delete or deactivate a habit.
- Change its schedule.
- Assign or remove a goal.
- Complete an occurrence.
- Undo a completion while editable.
- Skip an occurrence.
- Undo a skip while editable.

## 16.1 Schedule Changes

Changing a habit's schedule shall affect future occurrences only.

Historical occurrences shall remain unchanged.

Example:

```text
January–June
Daily

July onward
3 times/week
```

The application shall preserve the historical daily schedule data and calculate future requirements using the new schedule.

This prevents historical analytics and streaks from changing retroactively when the user modifies a habit.

---

# 17. Authentication

The application shall support:

- User registration.
- User login.
- User logout.
- Session management.
- Password recovery.

Authentication is required before accessing private habit and goal data.

A user's habits, goals, schedules, and completion history shall be isolated from other users.

---

# 18. User Preferences

The application shall support:

- Light theme.
- Dark theme.
- User timezone.
- Week-start preference.

The default week start shall be Sunday.

The application shall use the user's configured timezone when determining calendar days, week boundaries, occurrence expiration, and midnight transitions.

---

# 19. Data Integrity Rules

The following rules are fundamental:

1. Historical completion behavior shall not be rewritten because a habit's current configuration changes.
2. Skipped requirements shall remain visible in historical analytics.
3. Unscheduled days shall not count as failures.
4. Weekly habits shall be evaluated against their weekly requirement rather than specific weekdays.
5. Additional completions shall not inflate a schedule above 100% fulfillment.
6. Current-day data shall remain editable until the applicable expiration boundary.
7. Expired incomplete requirements shall become skipped.
8. Streaks shall be derived from schedule requirements and occurrence outcomes.
9. Deleting/deactivating a habit shall not silently erase its historical activity.
10. Goal aggregation shall be derived from the habits associated with the goal.
11. Changing a goal association shall not rewrite historical habit completion data.
12. All calculations shall distinguish completed, skipped, pending, and unscheduled states where applicable.

---

# 20. Functional Requirements Summary

The minimum functional V1 shall therefore support the following:

| Area | Requirement | Priority |
|---|---|---|
| Authentication | Register/login/logout/session | Must |
| Habits | Create/edit/delete/deactivate | Must |
| Scheduling | Daily recurring habits | Must |
| Scheduling | Weekly recurring requirements | Must |
| Tracking | One-tap completion | Must |
| Tracking | Undo completion | Must |
| Tracking | Manual skip | Must |
| Tracking | Automatic expiry to skipped | Must |
| Tracking | Pending current-day state | Must |
| Streaks | Individual habit streak | Must |
| Streaks | Goal streak | Must |
| Analytics | Daily completion percentage | Must |
| Analytics | Weekly analytics | Must |
| Analytics | Monthly analytics | Must |
| Analytics | Habit analytics | Must |
| Analytics | Goal analytics | Must |
| Visualization | Global yearly heatmap | Must |
| Visualization | Habit heatmap | Must |
| Visualization | Goal heatmap | Must |
| Goals | Create/edit/delete goals | Must |
| Goals | Associate habits with goals | Must |
| Goals | Goal aggregation | Must |
| Preferences | Light/dark theme | Must |
| Preferences | Timezone | Must |
| Preferences | Week-start setting | Should |
| Preferences | Other scheduling types | Future |
| Analytics | Advanced habit-strength model | Future |
| Integrations | External activity sources | Future |
| Offline | Offline-first synchronization | Future |
| Mobile | Native mobile application | Future |

---

# 21. Explicitly Out of Scope for V1

The following are intentionally excluded from the functional V1:

- Gamification.
- XP or levels.
- Virtual currencies.
- Achievements.
- Leaderboards.
- Social feeds.
- Public profiles.
- AI-generated insights.
- Machine-learning recommendations.
- Automatic habit verification.
- Wearable integrations.
- Health platform integrations.
- GitHub integrations.
- Native Android application.
- Native iOS application.
- Complex recurring calendar rules.
- Arbitrary date-specific scheduling.
- Multi-level goal hierarchies.
- Offline synchronization.

These may be considered after the core tracking model has been implemented and validated.
