![TACTICA](../apps/web/public/brand/crest.png)

# TACTICA · Football intelligence

**Which pass changed the match, even if it never became an assist?** Study the build-up on a 105 × 68 m pitch, then check the numbers behind the tactical commentary.

[Open the pitch](https://tactica-web-dusky.vercel.app) · [19 backroom roles](../config/roles.yaml) · [Pilot match](../evals/pilot_match_pack) · [Engineering guide](../README.md)

## Follow one possession

| Moment | What to inspect | What it tells you |
|---|---|---|
| A midfielder breaks the lines | **xT** · expected threat | How much the move changed the value of the position |
| A forward shoots | **xG** · expected goals | Estimated scoring probability for that chance |
| The opposition builds from deep | **PPDA** · passes per defensive action | A pressing indicator across a defined zone and period |

A dangerous pass can add threat without producing a shot. Keep the calculated values separate from the explanation an AI role gives them.

## Reproduce the analysis

Follow the [environment notes](../README.md#environment), then run the Metrica Sample Game 2 check from the root:

```sh
python3 evals/pilot_match_pack/run_pilot_validation.py
```

For the Next.js pitch, run `cd apps/web && npm install && npm run dev`. When reporting a mismatch, include the match, event time, metric and expected value. [Contributing](../CONTRIBUTING.md) · [License](../LICENSE)
