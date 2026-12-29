# angkop-forms

The evaluation survey for Angkop, based on ISO/IEC 25010:2011. Each participant gets a link that works once. The team watches progress, edits the questions and exports the results.

## Set up

1. Create a Supabase project just for the survey, separate from Angkop's.
2. In Supabase, open **Authentication**, turn off new sign-ups, and add one user with a password for each team member.
3. Copy `.env.example` to `.env` and fill it in. Only emails in `ADMIN_EMAILS` can open `/admin`.
4. Run:

   ```sh
   pnpm install
   pnpm db:migrate   # creates the tables
   pnpm db:seed      # adds the ISO/IEC 25010:2011 questions as version 1
   pnpm dev
   ```

5. Sign in at `/admin`.

`pnpm db:seed` does nothing if a questionnaire already exists, so it is safe to run again.

## Team pages

| Page               | What it does                                                                           |
| ------------------ | -------------------------------------------------------------------------------------- |
| `/admin`           | How many people answered in each group, responses per day, scores so far, who answered |
| `/admin/invites`   | Create, copy and close links. Test links are never counted                             |
| `/admin/results`   | Mean, SD and interpretation for every item, plus comments and the CSV download         |
| `/admin/questions` | Edit every question, the scale, tasks and consent text                                 |

## Changing the questions

Edits are saved as a draft. Publishing makes the draft a new version, and everyone who opens a link from then on sees it. Published versions never change, and results are always shown for one version at a time, so answers to different wordings are never averaged together. **Settle the wording during the pilot, before real links go out.**

Real links can only be created once the contact, retention date and link to Angkop are filled in. Test links work right away.

`constants/instrument.ts` is only the starting point for the seed. The live questions are in the database. Targets (30 job seekers, 10 experts) are in `constants/study.ts`.

## Checks

```sh
pnpm test && pnpm type-check && pnpm lint
```

Nothing is hard-deleted: closing a link or removing a response sets `deleted: true`.
