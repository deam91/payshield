# PetAge - Senior Pet Care App Design Spec

## Context

PetAge is a mobile app for owners of aging pets (dogs 7+, cats 10+). It
addresses a completely unserved niche: no mobile app exists for longitudinal
quality-of-life tracking, end-of-life decision support, or pet grief support.
Ranked #2 in our market intelligence analysis (composite score 84/100) with zero
direct competitors.

**Target users:** Pet owners facing their pet's declining health - watching
mobility decrease, managing multiple medications, agonizing over end-of-life
decisions, and grieving after loss.

**Market:** $90.5M pet hospice market (6.45% CAGR), $868M pet care apps market
(US), $350B+ global pet industry. 94M US pet-owning households.

**Positioning:** "The compassionate companion for the hardest chapter of pet
ownership."

---

## Tech Stack

| Layer            | Technology                                  | Why                                                                 |
| ---------------- | ------------------------------------------- | ------------------------------------------------------------------- |
| Frontend         | Flutter (Dart)                              | Cross-platform iOS + Android, single codebase, excellent UI toolkit |
| Backend          | Supabase (Postgres + Auth + Edge Functions) | SQL-based, real-time sync, generous free tier, good Flutter SDK     |
| State Management | Riverpod                                    | Flutter community standard, works well with async Supabase calls    |
| Navigation       | GoRouter                                    | Declarative, type-safe routing                                      |
| Charts           | fl_chart                                    | Best Flutter charting library for QoL trend visualization           |
| Notifications    | flutter_local_notifications + FCM           | Local medication reminders + cloud push notifications               |
| Subscriptions    | RevenueCat                                  | Cross-platform subscription management with Flutter SDK             |
| Audio            | just_audio                                  | Grief support audio content (guided meditations)                    |
| Image Storage    | Supabase Storage                            | Pet photos, memorial media                                          |

---

## Architecture

Modular feature-per-screen architecture. Each feature is a self-contained module
with its own screens, providers, and Supabase queries. Shared components live in
a `shared/` layer.

```
lib/
├── main.dart
├── app.dart                    # MaterialApp, theme, GoRouter
├── features/
│   ├── auth/                   # Supabase auth, onboarding flow
│   │   ├── screens/
│   │   ├── providers/
│   │   └── widgets/
│   ├── pet_profile/            # Pet CRUD, breed selection, conditions
│   │   ├── screens/
│   │   ├── providers/
│   │   ├── models/
│   │   └── widgets/
│   ├── qol_assessment/         # HHHHHMM scale, scoring, trends
│   │   ├── screens/
│   │   ├── providers/
│   │   ├── models/
│   │   └── widgets/
│   ├── medications/            # Reminders, dosage, efficacy logging
│   │   ├── screens/
│   │   ├── providers/
│   │   ├── models/
│   │   └── widgets/
│   ├── journal/                # Pain, mobility, daily notes
│   │   ├── screens/
│   │   ├── providers/
│   │   ├── models/
│   │   └── widgets/
│   ├── vet_reports/            # Shareable QoL summaries
│   │   ├── screens/
│   │   ├── providers/
│   │   └── widgets/
│   ├── eol_planning/           # End-of-life resources, decision framework
│   │   ├── screens/
│   │   └── widgets/
│   ├── memorial/               # Memorial pages, sharing, tributes
│   │   ├── screens/
│   │   ├── providers/
│   │   ├── models/
│   │   └── widgets/
│   └── grief_support/          # Community forum, resources
│       ├── screens/
│       ├── providers/
│       ├── models/
│       └── widgets/
├── shared/
│   ├── components/             # UI primitives, pet avatar, score badges
│   ├── providers/              # Supabase client, auth state, subscription state
│   ├── models/                 # Shared data models
│   ├── theme/                  # Colors, typography, design tokens
│   ├── utils/                  # Date formatting, score calculations
│   └── navigation/             # GoRouter config, route definitions
└── generated/                  # Auto-generated code (freezed, etc.)
```

---

## Database Schema (Supabase/Postgres)

```sql
-- Extends Supabase auth.users
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  display_name TEXT,
  avatar_url TEXT,
  subscription_tier TEXT DEFAULT 'free', -- free | premium | premium_grief
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE pets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  species TEXT NOT NULL, -- dog | cat
  breed TEXT,
  birth_date DATE,
  photo_url TEXT,
  known_conditions TEXT[], -- ['arthritis', 'kidney disease', ...]
  current_weight_kg DECIMAL,
  is_deceased BOOLEAN DEFAULT false,
  deceased_date DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE qol_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id UUID REFERENCES pets(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  hurt_score SMALLINT CHECK (hurt_score BETWEEN 0 AND 10),
  hunger_score SMALLINT CHECK (hunger_score BETWEEN 0 AND 10),
  hydration_score SMALLINT CHECK (hydration_score BETWEEN 0 AND 10),
  hygiene_score SMALLINT CHECK (hygiene_score BETWEEN 0 AND 10),
  happiness_score SMALLINT CHECK (happiness_score BETWEEN 0 AND 10),
  mobility_score SMALLINT CHECK (mobility_score BETWEEN 0 AND 10),
  more_good_days_score SMALLINT CHECK (more_good_days_score BETWEEN 0 AND 10),
  total_score SMALLINT, -- computed: sum of all 7
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(pet_id, date)
);

CREATE TABLE medications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id UUID REFERENCES pets(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  dosage TEXT,
  frequency TEXT NOT NULL, -- daily | twice_daily | weekly | custom
  scheduled_times TIME[],
  instructions TEXT,
  start_date DATE,
  end_date DATE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE medication_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  medication_id UUID REFERENCES medications(id) ON DELETE CASCADE,
  taken_at TIMESTAMPTZ,
  skipped BOOLEAN DEFAULT false,
  efficacy_rating SMALLINT CHECK (efficacy_rating BETWEEN 1 AND 5),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE journal_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id UUID REFERENCES pets(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  pain_level SMALLINT CHECK (pain_level BETWEEN 0 AND 10),
  mobility_rating SMALLINT CHECK (mobility_rating BETWEEN 1 AND 5),
  can_climb_stairs BOOLEAN,
  walk_duration_mins INTEGER,
  mood TEXT, -- happy | okay | low | distressed
  notes TEXT,
  photos TEXT[], -- Supabase Storage URLs
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE vet_appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id UUID REFERENCES pets(id) ON DELETE CASCADE,
  date_time TIMESTAMPTZ NOT NULL,
  vet_name TEXT,
  reason TEXT,
  notes TEXT,
  reminder_sent BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE memorial_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id UUID REFERENCES pets(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  story TEXT,
  photos TEXT[],
  is_public BOOLEAN DEFAULT false,
  share_slug TEXT UNIQUE, -- for public URL
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE memorial_tributes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memorial_id UUID REFERENCES memorial_pages(id) ON DELETE CASCADE,
  author_name TEXT,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE community_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  category TEXT NOT NULL, -- recent_loss | coping | happy_memories | children_and_loss
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  replies_count INTEGER DEFAULT 0,
  is_flagged BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE community_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID REFERENCES community_posts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  is_flagged BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE eol_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT NOT NULL, -- what_to_expect | decision_making | hospice | euthanasia | grief
  content_md TEXT NOT NULL,
  display_order INTEGER,
  is_premium BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Row Level Security: all tables enforce user_id = auth.uid()
-- Memorial pages with is_public=true are readable by anyone via share_slug
```

---

## Feature Specifications

### 1. Auth & Onboarding

- Supabase Auth with email/password + Google Sign-In + Apple Sign-In
- Onboarding flow: Welcome → Add First Pet → First QoL Check-in → Set Medication
  Reminders
- Skip option at each step

### 2. Pet Profile

- Add pet: name, species (dog/cat toggle), breed (searchable dropdown), birth
  date (date picker), photo (camera/gallery), weight, known conditions (tag
  selector + custom input)
- Edit/delete pet
- Pet avatar displayed throughout app with name
- Multi-pet support with quick-switcher in app bar
- Mark pet as deceased (triggers transition to memorial/grief features)

### 3. QoL Assessment (HHHHHMM Scale)

- 7 screens, one per category, each with:
  - Category name and description ("Hurt: Is [pet name] in pain?")
  - Slider 0-10 with descriptive labels at endpoints
  - Guiding questions specific to each category
  - Optional notes field
- Results screen: total score /70 with color indicator
  - Green (50-70): Good quality of life
  - Yellow (30-49): Concerns - monitor closely
  - Red (0-29): Poor quality of life - consult vet
- Trend chart (fl_chart): line graph of total scores over time
- Suggested frequency: every 2-3 days (configurable reminder)
- **Free tier:** Simplified 3-point scale (good/okay/bad) per category.
  **Premium:** Full 0-10 sliders + trend charts.

### 4. Medication Reminders

- Add medication: name, dosage text, frequency (daily/2x daily/weekly/custom),
  time(s), special instructions
- Notification at each scheduled time via flutter_local_notifications
- Log screen: tap "Taken" or "Skipped" + optional efficacy rating (1-5 stars) +
  notes
- Medication list with active/inactive toggle
- History view: calendar with taken/skipped indicators
- **Free:** Up to 3 active medications. **Premium:** Unlimited + efficacy
  tracking + correlation with QoL scores.

### 5. Pain & Mobility Journal

- Daily entry form:
  - Pain level: slider 0-10
  - Mobility rating: 1-5 (can't move / struggles / moderate / good / excellent)
  - Checkboxes: can climb stairs, can stand up easily, went for walk
  - Walk duration: number input (minutes)
  - Mood: emoji selector (happy / okay / low / distressed)
  - Notes: free text
  - Photos: optional, up to 3
- Calendar view: dots on days with entries, color-coded by pain level
- Trend charts: pain and mobility over time

### 6. Vet-Shareable QoL Reports (Premium)

- Select date range
- Generate summary: QoL trend chart, average scores, medication list, journal
  highlights
- Export as PDF or shareable link
- "Share with Vet" button: opens share sheet (email, messaging, etc.)

### 7. End-of-Life Planning

- Content sections (markdown-rendered):
  - "What to Expect as Your Pet Ages"
  - "The Quality of Life Framework"
  - "Hospice Care: What It Means for Pets"
  - "Making the Decision: A Guided Framework" (structured self-assessment
    questions)
  - "What Happens During Euthanasia"
  - "Preparing Yourself and Your Family"
- Mix of free (first 2 sections) and premium (remaining) content
- Gentle, empathetic tone throughout

### 8. Memorial Pages

- Create after marking pet as deceased
- Fields: title, story (rich text), photos (up to 20), favorite memories
- Public/private toggle - public pages get a shareable URL
- Visitors can leave tribute messages (no auth required for public pages)
- Share to social media with preview card
- **Free:** Basic template. **Premium:** Custom templates, video support.

### 9. Grief Support Community (Premium)

- Categories: Recent Loss, Coping Strategies, Happy Memories, Pet Loss &
  Children
- Create post: title + body
- Reply to posts
- Report/flag button on posts and replies
- Moderation: keyword filter on create (Supabase Edge Function), flagged posts
  queue for manual review
- No DMs in MVP
- Pinned resources at top of each category

---

## Design Language

### Color Palette

- **Background:** Warm cream `#FAF7F2` (light) / Deep charcoal `#1E1E2E` (dark)
- **Primary:** Sage green `#7C9A82`
- **Secondary:** Warm amber `#C9A96E`
- **Accent:** Soft coral `#D4847C` (alerts, declining QoL)
- **Text:** Warm dark `#3D3833` (light) / Soft white `#F0EDE8` (dark)
- **QoL Green:** `#6BAF7B` / QoL Yellow: `#D4B96A` / QoL Red: `#C47D76`

### Typography

- **Primary font:** Inter (clean, accessible, great at all sizes)
- **Base size:** 16sp, generous line height (1.5)
- **Headers:** 20-28sp, semi-bold
- **All text accessible:** minimum 14sp, high contrast ratios

### UX Principles

- Every screen addresses the user's pet by name
- No bouncy/playful animations - subtle fades, gentle transitions
- Empty states are compassionate: "When you're ready, we're here"
- QoL assessments use guiding questions, not clinical labels
- Dark mode uses deep navy, not pure black
- Loading states use calm breathing animations, not spinners
- Memorial pages use soft gradients and serif fonts for elegance

---

## Monetization

### Tiers

| Feature         | Free             | Premium ($5.99/mo)    |
| --------------- | ---------------- | --------------------- |
| Pet profiles    | 1                | Unlimited             |
| QoL assessment  | 3-point scale    | Full HHHHHMM (0-10)   |
| QoL trends      | Locked           | Full charts + history |
| Medications     | Up to 3          | Unlimited + efficacy  |
| Journal         | Full access      | Full access           |
| Vet reports     | Locked           | PDF + shareable link  |
| EOL content     | First 2 articles | All content           |
| Memorial        | Basic template   | Custom + video        |
| Grief community | Locked           | Full access           |

### Paywall Trigger

After 3rd QoL check-in → show locked trend chart with blurred preview. Soft
upsell: "See [pet name]'s full quality-of-life journey."

**Never show paywall prompts when QoL scores are declining sharply.**

### Pricing

- Monthly: $5.99/month
- Annual: $47.99/year ($4/month equivalent)
- Grief counselor add-on: $9.99/month (post-MVP)

### RevenueCat Integration

- Entitlements: `premium`, `premium_grief` (future)
- Products: `petage_monthly`, `petage_annual`
- Paywall screen with feature comparison and emotional messaging

---

## Notification Strategy

| Notification        | Type       | Timing                                         |
| ------------------- | ---------- | ---------------------------------------------- |
| Medication reminder | Local      | At each scheduled time                         |
| QoL check-in prompt | Local      | Every 2-3 days (configurable)                  |
| Vet appointment     | Local      | 1 day before + 1 hour before                   |
| Community reply     | Push (FCM) | When someone replies to your post              |
| Grief check-in      | Push (FCM) | Weekly for 6 months after marking pet deceased |

---

## Security & Privacy

- All Supabase tables use Row Level Security (RLS): users can only access their
  own data
- Memorial pages with `is_public=true` are readable by anyone via `share_slug`
- Community posts visible to all premium users, replies only by authenticated
  users
- Photos stored in Supabase Storage with user-scoped buckets
- HTTPS everywhere, data encrypted at rest (Supabase default)
- App includes disclaimers: "PetAge does not replace veterinary advice"
- COPPA: Age verification gate if grief community features are used

---

## Verification Plan

1. **Unit tests:** QoL score calculation, medication reminder scheduling logic,
   paywall gating logic
2. **Widget tests:** QoL assessment flow, medication log flow, journal entry
   form
3. **Integration tests:** Supabase auth flow, CRUD operations for
   pets/assessments/medications
4. **Manual testing:** Push notification reliability across iOS and Android,
   offline medication reminders, memorial page sharing, community moderation
   flow
5. **Device testing:** Test on 3+ Android devices (Samsung, Pixel, Xiaomi) for
   notification reliability + 2 iOS devices
