# ADR 0006: Population records as history with validation and consistency rules

- Status: Accepted
- Date: 2026-12-02
- Scope: Population records and population change requests

## Context

The specification requires population to be historical records, each with a value, a reference date and a source, and it asks the team to define validation and consistency rules. Figures come from different censuses and estimates, may conflict, and must not be silently overwritten.

## Decision

- **History, not one number:** each record stores `population`, `referenceDate`, `datePrecision` (`year` or `day`), `source` (required), and optional `sourceReference` and `notes`.
- **Field rules:** population from 0 to 1,000,000, a real date from 1800-01-01 up to today, source 2 to 200 characters.
- **One record per village and date:** enforced by the unique index `uq_population_village_date`, and reported as `409 POPULATION_RECORD_ALREADY_EXISTS` instead of overwriting.
- **Plausibility check:** a value is compared with the previous and next record of the same village. A change of more than 4 times (`MAX_CHANGE_FACTOR = 4`) in either direction is rejected with `400 POPULATION_INCONSISTENT`, and the error shows the neighbor's date and value.
- **Re-check on approval:** the rules run again when an Admin approves a change request, because the history may have changed since it was submitted.
- **Atomic writes:** the record change and its history row are written in one transaction.
- **Provenance and audit:** the source is mandatory, and every change keeps who made it and when through the request and history tables (ADR 0001).

## Alternatives considered

- **Overwrite the existing record for the same date:** simple, but silently destroys information. Rejected.
- **Store conflicting values and mark them for review:** closer to a real data-quality workflow, but needs a status field and review screens. Out of scope for this project.
- **No plausibility check:** accepts typos such as an extra zero. Rejected.
- **Fixed absolute limits only:** cannot detect an implausible jump inside a small village.

## Consequences

- (+) Obvious data-entry mistakes are blocked, and the reason is explained in the error.
- (+) Every figure has a source and a trace of who changed it.
- (-) The factor of 4 is a judgment, not a measured value. A real large change (for example, displacement) is rejected until a neighboring record is added first, and there is no override flag yet.
- (-) Only direct neighbors by date are compared, so a bad record between two good ones is caught, but slow drift is not.
