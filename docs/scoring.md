# How the survey is scored

The reference for the team, the paper and the code. It follows Chapter 3 of the Angkop paper (December 30, 2026 draft): Evaluation Instrument, Respondents of the Study, and Statistical Treatment of Data. The code is in `lib/scoring.ts`.

If the paper changes, change this file and the code with it.

## What the paper says

- **Instrument:** a questionnaire based on ISO/IEC 25010:2011, on a five-point Likert scale.
- **Characteristics:** Functional Suitability, Reliability, Usability, Performance Efficiency, Maintainability, Security and Compatibility.
- **Respondents:** 30 job seekers and 10 IT/AI experts, 40 in all, chosen by purposive sampling (Table 6).
- **Weighted mean:** worked out for each characteristic (Figure 26).
- **Reporting:** group results only. No respondent is identified in the paper.

### Weighted mean

```
Weighted mean = Σ (frequency × rating value) ÷ Σ frequency
```

Example: a characteristic got one 3, four 4s and five 5s.

```
(1×3 + 4×4 + 5×5) ÷ (1 + 4 + 5) = 44 ÷ 10 = 4.40 → Excellent
```

### Interpretation (Table 7)

| Mean        | Interpretation |
| ----------- | -------------- |
| 4.21 – 5.00 | Excellent      |
| 3.40 – 4.20 | Very Good      |
| 2.61 – 3.39 | Good           |
| 1.81 – 2.60 | Fair           |
| 1.00 – 1.80 | Poor           |

The mean is rounded to two decimals first, then matched to a range.

### Where to see it

The mean for each characteristic is the paper's result. It is first on the Results page, in the Summary sheet of the Excel file, and in the bottom rows of the Participants page, where every participant also has a mean for each characteristic.

## What the app adds

The paper does not define these. Leave them out of it, or define them there first.

| Number            | How it is worked out                                                            |
| ----------------- | ------------------------------------------------------------------------------- |
| Item mean         | The weighted mean of one statement's ratings                                    |
| SD                | Sample standard deviation (n − 1) of one statement's ratings                    |
| Overall mean      | The average of the characteristic means, so each characteristic counts the same |
| Participant score | The overall mean of that one person's answers                                   |

Both groups rate the same 14 statements, so every score covers all seven characteristics.

The means for everyone lean toward job seekers, since there are more of them. Report the two groups separately, and label the means for everyone as combined.

Test responses and removed participants are never counted. Participant names and scores are for the team only.

## How this was checked

On December 31, 2026, the app was compared with a separate calculation written from the paper's own wording: 300 made-up surveys of 30 job seekers and 10 experts. Every characteristic mean and interpretation matched, for each group and for everyone.

While each characteristic has two statements and every question is required, the overall mean is also the plain average of all ratings, and the overall mean for everyone is the plain average of the participants' scores. All the ways of averaging give the same number.

## How the survey follows the paper

The 14 statements, their order and the Poor to Excellent scale are Appendix A, word for word. Both groups rate all of them, including Maintainability.

The survey also has parts the paper does not mention yet. Describe them in Chapter 3 or Appendix A if you keep them:

- Full name and email address
- Background questions, which differ for job seekers and experts
- The "Try Angkop first" checklist, with one extra task for experts
- Two required comment questions

One thing to fix in the paper: the Interpretation bullet points to Table 6, but the rating scale is Table 7.
