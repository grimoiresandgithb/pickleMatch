# PickleMatch 🏓

**Less time coordinating. More time on the court.**

PickleMatch is a full-stack pickleball matchmaking and court scheduling application designed for private courts and recreational pickleball communities.

The application automatically identifies groups of four compatible players based on their skill levels, recurring weekly availability, and court opening hours. Players can accept or decline proposed matches, while court administrators manage reservations and oversee scheduling through a dedicated dashboard.

Developed as an individual final project for Web Development II in the Bachelor of Technology program at the Southern Alberta Institute of Technology (SAIT).

## Live Application

- **Deployed application:** [Launch PickleMatch](https://pickle-match-amber.vercel.app/)
- **GitHub repository:** [View source code](https://github.com/grimoiresandgithb/pickleMatch)
- **Developer:** Alyssa DaCosta

## 1. Project Overview

Organizing recreational pickleball games often requires significant manual coordination. Court owners must identify available players, consider differences in playing ability, communicate proposed times, and manage cancellations.

PickleMatch centralizes this process through an accessible scheduling platform that reduces administrative effort and encourages balanced, enjoyable games.

The application was designed with recreational players, including older adults who may prefer straightforward digital interfaces, in mind.

### Project Objectives

- Reduce the administrative effort required to organize pickleball games.
- Automatically identify compatible groups of four players.
- Schedule matches using shared player availability and court opening hours.
- Prevent overlapping court reservations.
- Simplify player communication through an invitation and response system.
- Provide an intuitive interface for both players and court administrators.

## 2. Application Features

### Authentication and Authorization

- User registration, login, and logout.
- Secure authentication through Supabase Auth.
- Protected application routes.
- Role-based access control for players and administrators.
- Database-level access restrictions through Row Level Security.

### Member Dashboard

- Personalized player greeting.
- Upcoming confirmed match preview.
- Match invitations with direct accept and decline controls.
- Cancellation and match status alerts.
- Confirmation progress updates.
- Profile and availability summaries.
- Quick navigation to essential player features.

### Player Profiles

- Customizable display name and biography.
- Self-assessed playing ability.
- Optional entry of a numerical DUPR rating.
- Skill classification for matchmaking.
- Profile editing and input validation.

DUPR ratings are entered manually by players. The current application does not retrieve or verify ratings through an external DUPR API.

### Weekly Availability

- Recurring weekly availability management.
- Support for multiple availability windows per day.
- Add, edit, and delete availability records.
- Visual weekly availability timeline.
- Prevention of overlapping availability windows.
- Weekly availability statistics.

### Automated Matchmaking

- Identification of compatible groups of four players.
- Maximum skill rating difference of 0.500 within a group.
- Detection of shared availability windows.
- Integration with court opening hours.
- One-hour match scheduling.
- Candidate prioritization based on skill compatibility and scheduling time.
- Prevention of past-date scheduling and overlapping court reservations.

### Match Invitations and Confirmation

- Players receive proposed match invitations within the application.
- Players can accept or decline invitations.
- Matches are automatically confirmed once all four players accept.
- Declined invitations flag matches for administrator review.
- Players can view match details, participant responses, and match history.

### Administrator Dashboard

- Eligible player statistics.
- Match generation through a date selection interface.
- Upcoming reservation management.
- Player confirmation tracking.
- Identification of matches requiring attention.
- Secure match cancellation.
- Historical reservation records.

### Court Opening Hours

- Configurable recurring weekly opening hours.
- Individual weekday closures.
- Visual court availability timeline.
- Automatic enforcement of court opening hours during matchmaking.
- Protection against changes that conflict with existing reservations.

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Full-stack application framework and routing |
| React | Interactive user interface components |
| TypeScript | Type safety and application development |
| Tailwind CSS | Responsive layout and styling |
| Custom CSS | PickleMatch visual design system |
| Supabase | Backend platform and database services |
| PostgreSQL | Relational database management |
| Supabase Auth | Authentication and session management |
| Row Level Security | Database-level access control |
| Git and GitHub | Version control and source management |
| Vercel | Application hosting and deployment |
| ESLint | Code quality and static analysis |
| tsx | TypeScript test script execution |

## 4. System Architecture

PickleMatch follows a full-stack architecture using Next.js and Supabase.

The application separates presentation, business logic, authentication, and database operations into dedicated components and modules.

### Presentation Layer

The presentation layer contains the public landing page, authentication forms, member dashboard, administrator dashboard, availability management, player profiles, and match management interfaces.

React Server Components are used for server-rendered data retrieval, while Client Components support interactive forms and user actions.

### Application Layer

Next.js API route handlers and server-side utility functions manage:

- Authorization checks.
- Input validation.
- Profile management.
- Availability management.
- Matchmaking calculations.
- Match responses.
- Court opening hours.
- Reservation cancellation.

### Data Layer

Supabase provides PostgreSQL database services and authentication.

Database constraints, Row Level Security policies, triggers, and secure database functions enforce scheduling rules and protect application data.

### Architecture Overview

    User Browser
         |
         v
    Next.js Application
         |
         +-- Public Pages
         +-- Member Dashboard
         +-- Administrator Dashboard
         |
         v
    API Routes and Business Logic
         |
         +-- Authentication and Authorization
         +-- Matchmaking Engine
         +-- Scheduling Validation
         |
         v
    Supabase
         |
         +-- Supabase Auth
         +-- PostgreSQL Database
         +-- Row Level Security
         +-- Database Functions and Triggers

## 5. Database Design

The application uses a relational PostgreSQL database.

| Table | Purpose |
|---|---|
| auth.users | Supabase-managed user authentication records |
| user_roles | Player and administrator role assignments |
| profiles | Player information and skill ratings |
| availability | Recurring weekly player availability |
| court_availability | Recurring weekly court opening hours |
| matches | Proposed, confirmed, declined-review, and cancelled reservations |
| match_participants | Match membership and individual player responses |

Relationships between tables are maintained through foreign keys and database constraints.

### Database Security and Integrity

Database-level protections include:

- Row Level Security policies.
- Restricted access to player information.
- Administrator-only management operations.
- Validation of player skill ratings.
- Prevention of overlapping availability records.
- Prevention of double-booked court reservations.
- Transactional creation of matches and their participants.
- Database enforcement of court opening hours.
- Transaction-level protection for simultaneous match responses and cancellations.

## 6. Matchmaking Algorithm

The matchmaking engine identifies compatible groups using both player skill ratings and scheduling availability.

### Matching Process

1. Retrieve eligible players with completed profiles and recorded availability.
2. Retrieve court opening hours for the selected weekday.
3. Identify possible groups of four distinct players.
4. Calculate the skill rating difference within each group.
5. Exclude groups whose rating difference exceeds 0.500.
6. Find overlapping availability windows for all four players.
7. Intersect shared player availability with court opening hours.
8. Identify potential one-hour match windows.
9. Rank candidates according to skill compatibility and scheduling time.
10. Attempt to reserve the court through a secure database function.
11. Skip unavailable or previously reserved time windows.
12. Create a proposed match containing four participants.

The database independently validates reservation constraints to ensure that scheduling rules cannot be bypassed through client-side manipulation.

### Match Lifecycle

    Proposed Match
          |
          v
    Awaiting Player Confirmations
          |
          +-- All Four Accept --> Confirmed
          |
          +-- Player Declines --> Needs Attention
                                      |
                                      v
                             Administrator Review
                                      |
                                      v
                                  Cancelled

Administrators can cancel future reservations, releasing the court for another proposed match while retaining historical records.

## 7. User Interface and Design

PickleMatch uses a retro-inspired visual identity influenced by recreational sports clubs of the 1970s.

The visual design combines warm cream backgrounds, petrol blue accents, burnt orange details, and approachable typography.

### Design Considerations

- Clear visual hierarchy.
- Readable typography.
- Straightforward navigation.
- Descriptive action buttons.
- Consistent feedback messages.
- Accessible, responsive layouts.
- Minimal administrative complexity.
- Visual representations of weekly availability.
- Confirmation prompts for consequential actions.

The interface is designed to support users with varying levels of technical familiarity.

## 8. Getting Started

### Prerequisites

- Node.js and npm.
- Git.
- A Supabase account and project.
- A code editor such as Visual Studio Code.

### Local Installation

Clone the repository:

    git clone https://github.com/grimoiresandgithb/pickleMatch.git

Navigate to the project directory:

    cd pickleMatch

Install dependencies:

    npm install

### Environment Variables

Create a `.env.local` file in the root directory using `.env.example` as a reference.

Configure the following environment variables:

    NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key

Environment configuration should remain local and should not be committed to the repository.

### Database Configuration

Create a Supabase project and execute the following SQL scripts through the Supabase SQL Editor in the listed order:

1. `supabase/schema.sql`
2. `supabase/matchmaking.sql`
3. `supabase/create-match.sql`
4. `supabase/match-visibility.sql`
5. `supabase/match-responses.sql`
6. `supabase/court-availability.sql`
7. `supabase/match-management.sql`

These scripts establish the database schema, relationships, security policies, matchmaking functions, court availability rules, and reservation management functionality.

The first administrator account must be created through Supabase Authentication and assigned the administrator role in the `user_roles` table.

### Run the Application

Start the development server:

    npm run dev

Open the application at:

http://localhost:3000

## 9. Project Structure

    PickleMatch/
    |
    |-- public/
    |
    |-- scripts/
    |   |-- test-matchmaking.ts
    |
    |-- src/
    |   |-- app/
    |   |   |-- (protected)/
    |   |   |-- api/
    |   |   |-- globals.css
    |   |   |-- layout.tsx
    |   |
    |   |-- components/
    |   |-- lib/
    |   |   |-- supabase/
    |   |-- types/
    |
    |-- supabase/
    |   |-- schema.sql
    |   |-- matchmaking.sql
    |   |-- create-match.sql
    |   |-- match-visibility.sql
    |   |-- match-responses.sql
    |   |-- court-availability.sql
    |   |-- match-management.sql
    |   |-- seed-demo-data.sql
    |   |-- seed-presentation-data.sql
    |   |-- remove-presentation-data.sql
    |
    |-- .env.example
    |-- package.json
    |-- README.md

### Directory Responsibilities

- `app/` — Application pages, layouts, and API route handlers.
- `components/` — Reusable user interface components.
- `lib/` — Business logic, validation, authorization, and database utilities.
- `types/` — TypeScript interfaces and application data models.
- `scripts/` — Automated matchmaking tests.
- `supabase/` — Database configuration, security functions, and demonstration data scripts.
- `public/` — Logos and static application assets.

## 10. Testing and Quality Assurance

The application was verified using automated algorithm tests, static analysis, production builds, and manual functional testing.

### Automated Testing

The matchmaking engine includes 16 automated test cases covering:

- Compatible player groups.
- Insufficient player counts.
- Incompatible player ratings.
- Minimum shared availability requirements.
- Adjacent availability windows.
- Weekday-specific scheduling.
- Duplicate player prevention.
- Skill rating boundaries.
- Missing availability.
- Court opening hours.
- Closed court restrictions.
- Insufficient court availability.
- Non-overlapping court availability.
- Court-constrained match times.
- Court weekday isolation.
- Flexible opening times.

Run the automated matchmaking tests:

    npm run test:matchmaking

### Static Analysis

Run ESLint:

    npm run lint

Run TypeScript validation:

    npx tsc --noEmit

### Production Build

    npm run build

### Manual Functional Testing

Manual testing was performed across the following areas:

| Feature | Verification |
|---|---|
| Authentication | Registration, login, logout, and protected routes |
| Authorization | Player and administrator access restrictions |
| Profiles | Profile creation, editing, and validation |
| Availability | Creation, editing, deletion, and overlap prevention |
| Matchmaking | Compatible group generation and scheduling restrictions |
| Player responses | Accepting, declining, and automatic confirmation |
| Court availability | Opening hours editing, closed days, and reservation protection |
| Administration | Match generation, review, cancellation, and history |
| Member dashboard | Invitations, match previews, alerts, and navigation |
| Deployment | Production authentication and dashboard functionality |

### Final Verification Results

- Automated matchmaking tests: 16 passed.
- ESLint: Passed.
- TypeScript validation: Passed.
- Production build: Passed.
- Vercel deployment: Successful.
- Production authentication and dashboard smoke tests: Passed.

## 11. Demonstration Data

PickleMatch includes optional demonstration scripts to support testing and application presentations.

The presentation dataset contains 12 fictional players distributed across three compatible skill groups, with recurring availability from Monday through Saturday.

### Seed Presentation Data

Execute:

    supabase/seed-presentation-data.sql

This populates the application with fictional player profiles, roles, and weekly availability.

The fictional accounts are intended for matchmaking demonstrations and are not configured for interactive login.

### Remove Demonstration Data

When transitioning to real-world use, review the demonstration accounts and execute:

    supabase/remove-presentation-data.sql

The cleanup script identifies demonstration accounts and their associated records. It includes a safety check that prevents removal when an affected reservation contains a non-demo player.

The cleanup script is destructive and should only be executed after reviewing the affected data.

## 12. Deployment

PickleMatch is deployed using Vercel and connected to a hosted Supabase project.

The production deployment uses the main GitHub branch.

Deployment configuration includes:

- Next.js framework configuration.
- Supabase project URL.
- Supabase publishable key.
- Supabase authentication URL configuration.
- Production authentication and authorization checks.

## 13. Challenges and Solutions

### Database and Authentication Migration

The original application architecture used MongoDB and a separate authentication implementation.

During development, the application was migrated to Supabase and PostgreSQL to satisfy updated project requirements.

This required restructuring the database, authentication system, server-side data access, authorization logic, and application interfaces.

The resulting architecture provided stronger integration between authentication, relational data management, and database-level security.

### Scheduling Conflicts

Preventing duplicate bookings required more than client-side availability validation.

PostgreSQL constraints and secure database functions were implemented to prevent overlapping court reservations and maintain consistent scheduling records.

### Player Compatibility

Players may have different skill levels and fragmented weekly schedules.

A dedicated matchmaking algorithm was developed to evaluate skill compatibility, merge adjacent availability windows, identify shared availability, and incorporate court opening hours.

### User Experience

The target audience includes recreational players with varying levels of comfort using technology.

The application prioritizes clear navigation, visual scheduling information, simple response controls, and meaningful feedback.

## 14. Current Limitations

The current version is a functional minimum viable product focused on a single private pickleball court.

Current limitations include:

- Support for one court.
- Fixed one-hour match durations.
- Recurring weekly availability rather than date-specific availability.
- One court opening window per weekday.
- Manual DUPR rating entry without external verification.
- In-application notifications rather than automated email or SMS notifications.
- Administrator cancellation and regeneration rather than automatic player replacement.
- No automatic exclusion of previously declined players from regenerated matches.

## 15. Future Enhancements

Potential future development includes:

- Verified DUPR integration.
- Email and SMS match notifications.
- Date-specific player availability and holiday closures.
- Automatic replacement of unavailable players.
- Multiple court support.
- Configurable match durations.
- Calendar integration.
- Improved matchmaking fairness and player rotation.
- Expanded administrator reporting.
- Additional accessibility and usability testing with recreational players.

## 16. Developer

**Alyssa DaCosta**

Bachelor of Technology  
Southern Alberta Institute of Technology (SAIT)

Developed independently for the Web Development II final project.

PickleMatch combines full-stack web development, relational database design, secure authentication, algorithm development, and user-centered design to address a practical recreational sports scheduling problem.

---

*Built for the love of the game.*