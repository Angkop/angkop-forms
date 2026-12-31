# angkop-forms

The evaluation survey for Angkop, based on ISO/IEC 25010:2011. Each participant gets a link that works once. The team watches progress, edits the questions and exports the results.

## Set up

1. Create a Supabase project just for the survey, separate from Angkop's.
2. In Supabase, open **Authentication**, turn off new sign-ups, and add one user with a password for each team member.
3. Copy `.env.example` to `.env` and fill it in. Then give yourself access with `pnpm role you@example.com admin`.
4. Run:

   ```sh
   pnpm install
   pnpm db:setup     # creates the tables and adds the ISO/IEC 25010:2011 questions
   pnpm dev
   ```

5. Sign in at `/admin`.

`pnpm db:setup` leaves the questions alone if a questionnaire already exists, so it is safe to run again.

## Team pages

| Page                  | What it does                                                                                                                                       |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/admin`              | How many people answered in each group, responses per day, scores so far, who answered                                                             |
| `/admin/invites`      | Create, copy and delete links. Test links are never counted                                                                                        |
| `/admin/participants` | Name, email, time answered and mean per characteristic of everyone who answered, the means per group, and removing people                          |
| `/admin/results`      | Charts of the scores, who answered and what they said. Exports to PDF, Excel (with charts) and CSV hold the group on screen, with or without names |
| `/admin/questions`    | Edit every question, the scale, tasks and consent text                                                                                             |

## Trying it as a tester

Open `/components-playground`. It shows the survey as a job seeker or an expert sees it, plus the thank-you and bad-link pages. It needs no sign-in or link, and nothing you enter is saved.

## Trying the results with sample answers

```sh
pnpm sample           # adds 30 job seekers and 10 experts with made-up answers
pnpm sample remove    # takes them out again
```

They go into the database in `.env` as test responses, so they never count. Choose **Test** on the Results and Participants pages to see them.

## Changing the questions

There is one questionnaire, with no drafts or versions. Saving an edit changes it right away for everyone who has not submitted yet. **Settle the wording during the pilot, before real links go out:** answers to an old and a new wording count in the same score.

Every question is required, including the comments. Tasks are only a checklist.

Real links can only be created once the contact, retention date and link to Angkop are filled in. Test links work right away.

`constants/instrument.ts` is only the starting point for the seed. The live questions are in the database. Targets (30 job seekers, 10 experts) are in `constants/study.ts`.

## Scoring

[docs/scoring.md](docs/scoring.md) explains how every mean is worked out, following the paper, and what the survey has that the paper does not mention yet.

## Checks

```sh
pnpm test && pnpm type-check && pnpm lint
```

Nothing is hard-deleted: deleting a link or removing a response sets `deleted: true`.

## Who can open /admin

Roles are in the `User` table. `ADMIN` opens `/admin`; `RESPONDER` does not. People who answer the survey need no login, only their link.

```
pnpm role person@example.com admin      # make an admin, creating the login if there is none
pnpm role person@example.com responder  # take admin access away
```

For a new login, the command asks for a password. Changes apply right away, with no redeploy.
