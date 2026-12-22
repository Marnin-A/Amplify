> **Provenance Note:** This PRD (v1.1) is preserved from the initial product discovery and gamification design session. Its architecture, data-rights, scoring, and payment assumptions are superseded where noted by [BLUEPRINT.md](./BLUEPRINT.md) and active launch choices are tracked in [DECISIONS.md](./DECISIONS.md).

---

# UG MARKET PRD — v1.1 (Gamification Update)

## 1. Problem Statement (updated)

Underground Nigerian (ALTE) artists lack access to funding and cannot prove their market value to labels using data. Fans who discover artists early have no structured way to track, prove, or be rewarded for that instinct — the "I found them first" claim lives in group chats and Twitter replies, not in verifiable data. Existing tools are fragmented: Spotify for Artists is gated, Patreon is donation-based with no growth graph, and no platform combines fan funding, verified growth metrics, and a status system for early discovery.

## 2. Goals & Metrics (updated)

| Goal | Success Metric |
|------|----------------|
| Artist gets funded | 10 artists raise ₦500,000+ each in first 3 months |
| Fan buys stock | 500 fans complete at least one purchase |
| Data trust | 80% of artist profiles have at least one non-self-reported data point |
| Platform revenue | Commission collected on 100% of primary sales |
| **Fan engagement** | **D7 retention ≥ 25%** |
| **Gamification adoption** | **40% of fans earn ≥1 badge in first 30 days** |
| **Status loop** | **20% of fans share an achievement card at least once** |
| **Repeat behavior** | **35% of first-time buyers make a second purchase within 60 days** |

## 3. Non-Goals (updated)

All previous non-goals remain. Added for gamification:

- We are **not** offering cash prizes, lotteries, or loot boxes for MVP.
- We are **not** selling XP, badges, or leaderboard position for money (no pay-to-win).
- We are **not** building NFT badges or blockchain trophies for MVP.
- We are **not** rewarding fans for spending more — rewards track *timing and accuracy of discovery*, not volume.
- We are **not** building social feeds, DMs, or community features beyond achievement sharing for MVP.

## 4. Personas (updated)

**Chioma, the Fan** (21, Abuja) — updated
Discovered Tunde three months ago. Buys a small amount of "stock" to prove she was early. She wants a visible record of her taste: a **Talent Instinct Score**, badges like **First Believer**, and a spot on the **Top Scouts leaderboard**. She shares her achievement cards on X and Instagram. She is motivated by status, not dividends.

**Tunde, the ALTE Artist** — unchanged.  
**Aisha, the Label Scout** — unchanged, but now also uses aggregate fan-commitment data (holder count, retention, supporter quality) as a signal.

## 5. Gamification System Design

**Core loop:** Discover → Support → Earn XP/badges → Climb leaderboard → Unlock status → Discover more.

### 5.1 XP (Experience Points)
Earned for verifiable actions, with diminishing returns on spending so it doesn't become pay-to-win:

| Action | XP |
|--------|-----|
| Buy stock in a new artist (first time) | 50 |
| Buy additional stock in an artist | 10 per ₦1,000, capped at 100/week |
| Buy within 7 days of listing (early bonus) | +100 |
| Refer a friend who signs up | 50 (capped 5/month) |
| Daily check-in | 5 |
| Verify show attendance (photo/receipt) | 25 |
| Share an achievement card | 10 (once per badge) |
| Complete a weekly quest | 100–250 |

### 5.2 Fan Levels
| Level | Title | XP Required |
|-------|-------|-------------|
| 1 | Listener | 0 |
| 2 | Digger | 250 |
| 3 | Scout | 750 |
| 4 | Curator | 1,500 |
| 5 | Tastemaker | 3,000 |
| 6 | Kingmaker | 6,000 |

### 5.3 Badges
| Badge | Criteria |
|-------|----------|
| First Believer | Bought within 7 days of an artist's listing |
| Early Ear | Bought an artist before they hit 1,000 monthly listeners |
| Diamond Hands | Held an artist position for 90+ days |
| Tastemaker | 3 artists you backed hit a verifiable milestone after your purchase |
| Connector | 5 successful referrals |
| Front Row | Attended a verified live show |
| Graph Watcher | 30-day activity streak |
| Kingmaker | Backed an artist who later signed a label deal [ASSUMPTION: artist reports signing] |

### 5.4 Talent Instinct Score
A 0–100 score tracking the accuracy of a fan's early picks. Formula:

`score = (% of backed artists that grew ≥50% in listeners within 90 days of purchase) × 70 + (early-purchase ratio) × 30`

[ASSUMPTION: Formula will be published publicly and recalibrated after MVP data.]

### 5.5 Quests & Streaks
- **Weekly quests:** "Back 2 new artists", "Share 1 achievement card", "Verify 1 show", "Check your portfolio 3 days this week."
- **Streaks:** daily check-ins tracked; breaks reset the streak but not XP.
- **Leaderboards:** weekly, monthly, all-time — Top Scouts (Instinct Score), Top Supporters (amount), Top Referrers. XP cannot be purchased, so leaderboards reward genuine behavior.

### 5.6 Rewards
- **Virtual (MVP):** profile frames, badge display, early access to new artist listings (24-hour head start), artist shoutout on their profile.
- **Tangible (P2):** merch discounts, ticket presales, artist meet-and-greets. [ASSUMPTION: requires artist partnerships.]

## 6. User Stories & Acceptance Criteria (added)

### US5: Fan earns XP and levels up
**As a fan, I earn XP for supporting artists and can see my level rise.**
- AC: XP awarded instantly on qualifying action.
- AC: Level-up triggers a visible animation and a toast.
- AC: XP history is visible in fan profile.

### US6: Fan earns badges for early discovery
**As a fan, I earn badges that prove I found an artist early.**
- AC: Badge awarded automatically when criteria are met.
- AC: Badge appears on fan profile and is shareable.
- AC: Badge has an earned date and the artist it references.

### US7: Fan tracks Talent Instinct Score
**As a fan, I can see a score that reflects how good I am at spotting talent.**
- AC: Score updates within 24 hours of relevant data change.
- AC: Score explanation page shows the formula and my contributing picks.

### US8: Fan climbs the leaderboard
**As a fan, I can see my rank among other scouts.**
- AC: Leaderboards show weekly, monthly, all-time tabs.
- AC: Top 100 visible to all; my rank always visible to me.
- AC: Leaderboard excludes self-dealing / flagged accounts.

### US9: Fan shares achievement card
**As a fan, I can generate and share a card showing a badge or milestone.**
- AC: Card is generated as an image with artist name, badge, and date.
- AC: One-tap share to X / Instagram / WhatsApp (web share API).
- AC: Card includes UG MARKET branding and a referral link.

### US10: Fan completes quests and keeps a streak
**As a fan, I can complete weekly quests and maintain a daily streak.**
- AC: Quest progress updates automatically.
- AC: Streak counter visible on profile; resets at midnight local time if inactive.
- AC: Completing a quest awards XP and a notification.

## 7. Prioritized Features (updated)

### P0 — MVP
All previous P0 features, plus:
11. Fan profile with XP, level, and badge display
12. XP engine (action → points ledger)
13. Badge engine: First Believer, Early Ear, Diamond Hands
14. Talent Instinct Score (v1 formula)
15. Achievement card generator + share button
16. Daily check-in + streak counter

### P1 — Post-MVP
17. Weekly quests system
18. Leaderboards (weekly / monthly / all-time)
19. More badges (Tastemaker, Connector, Front Row, Graph Watcher)
20. Referral tracking and rewards
21. Profile frames and cosmetic unlocks
22. Artist shoutout to top supporters

### P2 — Later
23. Tangible rewards (merch, tickets, meet-and-greets)
24. Seasonal competitions and limited-edition badges
25. Guilds/crews (team-based leaderboards)
26. NFT badges (only if legal and strategically justified)
27. Prediction mini-games ("will this artist hit 50k listeners?") without cash stakes

### Non-goals for gamification
- No cash prizes (MVP).
- No loot boxes or randomized paid rewards.
- No purchasing XP or rank.
- No reward tied purely to spending volume.

## 8. User Flows (added)

**Flow C: Fan gamification loop**
1. Fan signs up and completes first purchase → earns 50 XP + "First Believer" badge if within 7 days.
2. Fan sees level-up animation and badge toast.
3. Fan taps "Share" → achievement card generated → shares to X/Instagram.
4. Fan returns next day → daily check-in → streak = 1, +5 XP.
5. Fan checks leaderboard → sees rank → backs another new artist to climb.
6. Weekly quest "Back 2 new artists" completes → +150 XP.
7. Fan's Talent Instinct Score updates as backed artists grow.

## 9. Data & Integrations (updated)

New tables (added to existing schema):

```sql
fan_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id),
  xp INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  talent_score NUMERIC(5,2) DEFAULT 0,
  streak_count INTEGER DEFAULT 0,
  last_checkin DATE,
  created_at TIMESTAMP
);

xp_events (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  action_type TEXT,
  points INTEGER,
  reference_id UUID NULL,
  created_at TIMESTAMP
);

badges (
  id UUID PRIMARY KEY,
  name TEXT,
  description TEXT,
  icon_url TEXT,
  criteria JSONB
);

user_badges (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  badge_id UUID REFERENCES badges(id),
  artist_id UUID NULL REFERENCES artists(id),
  earned_at TIMESTAMP
);

quests (
  id UUID PRIMARY KEY,
  title TEXT,
  description TEXT,
  criteria JSONB,
  xp_reward INTEGER,
  active_from DATE,
  active_to DATE
);

user_quests (
  user_id UUID REFERENCES users(id),
  quest_id UUID REFERENCES quests(id),
  progress JSONB,
  completed_at TIMESTAMP NULL,
  PRIMARY KEY (user_id, quest_id)
);

achievement_cards (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  badge_id UUID NULL REFERENCES badges(id),
  image_url TEXT,
  shared_at TIMESTAMP NULL,
  created_at TIMESTAMP
);

leaderboard_snapshots (
  id UUID PRIMARY KEY,
  period TEXT, -- weekly | monthly | all_time
  user_id UUID REFERENCES users(id),
  score NUMERIC,
  rank INTEGER,
  snapshot_at TIMESTAMP
);
```

No new external integrations required for MVP. Achievement cards generated server-side (e.g., with a headless browser or image library) and stored in object storage.

## 10. Non-Functional Requirements (updated)

- **XP/badge updates:** must feel instant — under 2 seconds from action to visible reward.
- **Leaderboard refresh:** every 15 minutes; cached for performance.
- **Anti-abuse:** rate limits on XP events; deduplication of actions; manual review for suspicious referral patterns.
- **Data integrity:** XP ledger is append-only; balances computed from events, not mutable counters.
- **Performance:** achievement card generation < 5 seconds.
- **Accessibility:** reduced-motion mode disables level-up animations and cursor effects.

## 11. Risks & Open Questions (updated)

**New risks**
- **Gamification encourages impulsive spending.** Mitigation: no XP rewards proportional to spend volume beyond a weekly cap; spending warnings; cool-down after large purchases.
- **Leaderboard gaming / wash trading.** Mitigation: only net-new purchases count; self-dealing detection; flagged accounts excluded.
- **Badge criteria pressure on artists.** "Early Ear" could push artists to suppress growth reporting. Mitigation: badges rely on platform-verified snapshots, not artist input.
- **Legal exposure from rewards.** Even non-cash rewards can trigger gambling or sweepstakes rules in some jurisdictions. Mitigation: no randomized rewards; founder to confirm.
- **Retention mechanics feel exploitative.** Mitigation: streaks reward *checking in*, not spending; no dark patterns or artificial urgency.

**New open questions**
- Should Talent Instinct Score be public by default or opt-in?
- Do badges expire? [ASSUMPTION: no expiry for MVP.]
- How do we verify show attendance without enabling fraud?
- Which XP events should be capped to avoid grinding?

---

## What changed vs. v1.0

| Section | Change |
|---------|--------|
| Problem | Added fan status/recognition gap |
| Goals | Added retention, badge adoption, sharing, repeat purchase |
| Non-goals | Explicit anti-pay-to-win, no cash prizes, no loot boxes |
| Personas | Chioma now status-driven |
| Features | 6 new P0 gamification features, 6 P1, 5 P2 |
| Flows | Added Flow C (gamification loop) |
| Data | 8 new tables |
| NFRs | Instant rewards, leaderboard caching, anti-abuse |
| Risks | Added spending, gaming, artist pressure, legal, ethics |

---

**Next step options:**
1. I can update the **UG MARKET demo homepage** to show XP, badges, a streak counter, and a leaderboard preview.
2. I can draft the **badge artwork system** (icon set + achievement card layout).
3. I can write the **XP/badge rules spec** as a separate engineering-ready document.
