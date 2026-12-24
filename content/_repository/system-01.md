---
repository: "https://github.com/incomra/coi-division-source-r20261224104953"
web: "https://github.com/incomra/coi-division-source-r20261224104953"
commit: "93e9998fadb06b6255e84ad44b7c209e78d382bd"
topic: "system"
page: 1
---

# The system and its parts, page 1

> This page is evidence of practice, not a recommendation. It says what the repository contained or declared at the commit above. That something is there does not show that it is in use, and nothing here says what anyone should use.

## Gap

No answer was found for this topic. That is not proof that the system lacks one. Examined: The records of the source incomra/coi-division-source-r20261224104953 in the usage projection of the DivisionOntology repository incomra/coi-division-r20261224104953, at the commit that the group config's divisionEvidence section names. No file of the source's repository was read directly, and files that the source's knowledge graph does not cite were not examined.

## F1

The repository declares that Payments API (component) depends on Ledger database (dependency).

- Evidence: declared-configuration
- Source: `compose.yml@93e9998fadb06b6255e84ad44b7c209e78d382bd` lines 2-4 (declared-configuration, last change unknown) [open](https://github.com/incomra/coi-division-source-r20261224104953/blob/93e9998fadb06b6255e84ad44b7c209e78d382bd/compose.yml#L2-L4)
- References: not searched
- Confirmation: read from the source; not confirmed by anyone who knows the system
- Superseded: corrected: The ledger is a cache, not a dependency.

## F2

The repository records the decision Use PostgreSQL for the ledger, with design status accepted.

- Evidence: reviewed-architecture
- Source: `docs/adr/0001-use-postgres.md@93e9998fadb06b6255e84ad44b7c209e78d382bd` lines 1-8 (reviewed-architecture, last change unknown) [open](https://github.com/incomra/coi-division-source-r20261224104953/blob/93e9998fadb06b6255e84ad44b7c209e78d382bd/docs/adr/0001-use-postgres.md#L1-L8)
- References: not searched
- Confirmation: read from the source; not confirmed by anyone who knows the system
- Superseded: path-left: The owner team excluded docs/adr/0001-use-postgres.md and gave no reason.
