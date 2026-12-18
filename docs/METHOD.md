# How Next Set calculates a target

## Record arithmetic

The app groups completed sets by exercise template and workout. CSV imports use exercise title and start time. It ignores zero-rep attempts, rounds weights to two decimals and excludes marked warm-ups by default. Including warm-ups changes the record calculation only.

| Record | Minimum to beat it |
| --- | --- |
| Set volume | Divide the highest weight × reps by the chosen weight, round down and add one rep. |
| Estimated 1RM | Find the first integer from 1 through 30 for which load divided by Hevy’s percentage exceeds the previous high. At 30 the percentage stops changing. |
| Heaviest weight | Complete one rep above the previous maximum. The suggested load follows the current step size. |
| Session volume | Subtract the tally for this lift from its highest session volume and divide by the selected load. Round down and add one. A negative remainder means the record is already beaten. |

For example, the demo has a set-volume best of 1,620 lb and an estimated 1RM best of 175 / 0.92, about 190.22 lb. At 135 × 12 the volume ties, and estimated 1RM is 190.14 lb. At 135 × 13 both records fall. At 140 × 11 only estimated 1RM falls.

All four thresholds refer to weighted rep exercises. Bodyweight and assisted records use rep totals. The app withholds a stretch estimate for assisted or weighted bodyweight movements when assistance or effective load is unclear. For weighted bodyweight exercises only the added-weight record is shown. Timed and distance activities are excluded. Records are reconstructed from accessible workouts and may differ from the official app because of units, missing history, reset dates, custom exercise types or warm-up treatment.

## Stretch estimate

1. Select up to eight working sessions in the 240 days ending at the latest performance of the lift. Prefer the exact load if it occurs in at least three sessions. Otherwise take the closest working weight per session. Convert via Hevy’s percentage table. Reps-only lifts use reps.
2. Count earlier working exercises for the same inferred primary muscle. An unrelated movement does not count. Review the displayed muscle group for unusual names. Unknown groups default to fresh in historical comparisons.
3. For each weighted lift, match a later performance to the nearest unused fresh session within 60 days at the same weight. Later sessions must be within a year of that lift's most recent session. For shared loads, compare best estimated 1RMs and take the median relative change per pair.
4. Pool the paired changes by muscle group and position. Blend their median with the equivalent of eight assumed observations at −4%, −8% or −11% for second, third or fourth and later. Bound the estimated loss at 0–18% and keep later positions no better than earlier positions. Reps-only exercises use the assumptions. These starting values are design choices, not population estimates.
5. Adjust each session to its fresh equivalent, take the median, apply the selected position, and invert the rep percentage table. A stretch is one rep beyond the estimate. Withhold targets at extreme loads, near singles or at the table limit. A lower rep count later in the workout can still represent progress.

Find a PR compares recent loads and one increment on either side for lifts with recent history. It prioritizes attempts near one extra rep and de-emphasizes speculative loads. A qualifying weight record can be earned on the first rep of a longer suggested set. This ranking does not assign a probability.

The model cannot distinguish a planned easy set from a true limit. Rest, programming, prior indirect fatigue, supersets, equipment and technique matter. An exercise’s position in the list is a proxy for order. Predictions are speculative when history is sparse. Keep technique controlled and stop if a movement hurts.
