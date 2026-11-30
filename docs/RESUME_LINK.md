# Finish-your-Scorecard link

Welcome email 1 can include one link that reopens the Seller Scorecard with the seller's free answers already filled in. The seller then answers the remaining questions. The link carries no name, email, phone, or other personal data.

The page is `site/scorecard/`. A normal visit, or a visit whose `resume` or `a` value is missing or not valid, behaves as it does today.

## URL

```text
https://fryear.github.io/fps-mockup/site/scorecard/?resume=<submission_id>&a=<answers>
```

`<submission_id>` is the `submission_id` already stored on that seller's Inquiries row. It is `sc-` plus 16 lowercase hex characters, the same id the scorecard created on the first save.

`<answers>` is one comma-separated list of `key:value` pairs. Keys can be in any order. Do not add spaces. Values are the form's option values, not the sentences stored in the sheet. The characters used are letters, digits, and hyphens, so the value does not need encoding.

Pairs:

| Param | Inquiries column | Sheet text | URL value |
| --- | --- | --- | --- |
| `resume` | `submission_id` | `sc-` plus 16 lowercase hex characters | the same id |
| `kind` | `practice_kind` | General dentistry | `general-dentistry` |
| `kind` | `practice_kind` | Specialty dentistry | `specialty-dentistry` |
| `kind` | `practice_kind` | Veterinary | `veterinary` |
| `kind` | `practice_kind` | Chiropractic | `chiropractic` |
| `kind` | `practice_kind` | Medical | `medical` |
| `kind` | `practice_kind` | Other | `other` |
| `sites` | `practice_sites` | 1 | `1` |
| `sites` | `practice_sites` | 2 | `2` |
| `sites` | `practice_sites` | 3 | `3` |
| `sites` | `practice_sites` | 4 | `4` |
| `sites` | `practice_sites` | 5 | `5` |
| `sites` | `practice_sites` | 6 or more | `6plus` |
| `occ` | `own_or_lease` | Own the building | `own` |
| `occ` | `own_or_lease` | Lease | `lease` |
| `occ` | `own_or_lease` | Not sure | `unsure` |
| `q1` | `Q1` | Yes, organized and current | `2` |
| `q1` | `Q1` | Some gaps or cleanup needed | `1` |
| `q1` | `Q1` | Not readily available | `0` |
| `q2` | `Q2` | Yes, with support | `2` |
| `q2` | `Q2` | Partly | `1` |
| `q2` | `Q2` | Not yet | `0` |
| `q3` | `Q3` | Yes, consistently | `2` |
| `q3` | `Q3` | Occasionally | `1` |
| `q3` | `Q3` | No regular review | `0` |
| `q4` | `Q4` | Yes, clearly documented | `2` |
| `q4` | `Q4` | General understanding | `1` |
| `q4` | `Q4` | Not reviewed recently | `0` |
| `q5` | `Q5` | Yes, terms are clear | `2` |
| `q5` | `Q5` | Needs review or discussion | `1` |
| `q5` | `Q5` | Uncertain or near expiry | `0` |
| `q6` | `Q6` | Yes, with minimal disruption | `2` |
| `q6` | `Q6` | With some disruption | `1` |
| `q6` | `Q6` | Highly owner-dependent | `0` |
| `q7` | `Q7` | Yes, current and clear | `2` |
| `q7` | `Q7` | Partly documented | `1` |
| `q7` | `Q7` | Mostly informal | `0` |
| `q8` | `Q8` | Yes, reliable reporting | `2` |
| `q8` | `Q8` | Some manual work | `1` |
| `q8` | `Q8` | Difficult to assemble | `0` |
| `q9` | `Q9` | Yes, with clear criteria | `2` |
| `q9` | `Q9` | Initial exploration only | `1` |
| `q9` | `Q9` | Not yet | `0` |
| `q10` | `Q10` | Yes, both are defined | `2` |
| `q10` | `Q10` | Timeline, but limited plan | `1` |
| `q10` | `Q10` | Neither is defined | `0` |

`Q5` is the lease-terms question. Include `q5` only when `own_or_lease` is Lease or Not sure. When the seller owns the building, leave `q5` out.

These are the free answers: practice type, number of locations, and questions 1 through 11 (own-or-lease counts as one of those questions; the lease-terms question counts only when it was asked). Do not put goal, state, collections, ZIP, software, or questions 12 through 19 in the link. A key that is left out stays blank on the page. An unknown key, a repeated key, or a value that is not in the table makes the whole link invalid, and the page then opens blank as usual.

If a Sellers tab uses the same headers, use this same map.

## What the page does with a valid link

It checks those answers, shows "Welcome back. Your first answers are saved. Please answer the rest." at the top, opens the remaining questions, and scrolls to the first of those that is still unanswered. The dial title stays "Readiness to sell" and the dial shows the score for the restored answers. The seller does not answer the free questions again.

## submission_id and email

The first save stored `submission_id` on the Inquiries row, along with Name, Email, and Phone. The resume link puts that same id back into this visit. The next save sends `submission_id` again with `action` set to `update`. The Inquiries script matches on `submission_id` and updates that row instead of adding one.

The contact gate still requires a first name, last name, email, and cell phone before the written result is shown, and before "Email me my Seller Scorecard" or "Book a free 20-minute call" will post. Those fields are not in the URL, and a resume visit leaves them blank.

When the remaining questions are finished on a resume visit, the page still posts the update if those contact fields are blank. Name, Email, and Phone are left out of that JSON when they are blank. The script should write only the keys that are present. It should not clear Name, Email, or Phone just because this update omitted them. The original contact details stay on the row.

A visit that is not a valid resume does not use that path. An update then still waits until the contact gate is filled.

## Example

Fictional id and answers. This is not a real seller.

```text
https://fryear.github.io/fps-mockup/site/scorecard/?resume=sc-0123456789abcdef&a=kind:general-dentistry,sites:2,occ:lease,q1:2,q2:1,q3:2,q4:2,q5:1,q6:2,q7:1,q8:2,q9:1,q10:2
```

That row would have `submission_id` `sc-0123456789abcdef`, `practice_kind` General dentistry, `practice_sites` 2, `own_or_lease` Lease, and `Q1` through `Q10` equal to the sentences in the table for values 2, 1, 2, 2, 1, 2, 1, 2, 1, and 2.
