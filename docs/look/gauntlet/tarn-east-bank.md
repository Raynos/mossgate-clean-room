# Playable Tarn east-bank guard

`reachable/tarn-east-bank` follows the dry east bank from `[-96.7, -137.5]` toward the Tarn Brazier at midday. W moves the hero through 92 ordinary game ticks. The hero stops grounded at `[-96.8650, 368.3399, -146.0703]` with no wet or failed capsule sample. A normal mouse or touch drag then turns the chase camera uphill by about 0.48 radians to show the two prominent stone profiles together. Both layouts include the live brazier and hero below them.

The [canonical camera lock](benchmarks/tarn-east-bank-camera-lock.json) comes from the exact original `01d4b2e` archive. Both R36 `5f8147b` and R37 `2a09a7d` matched its camera position and FOV exactly in each layout. Maximum rotation delta was 0.000002°. R37's two stone profiles are visible in both native views. The guard uses a ground-level sightline separate from the higher registered Tarn art camera.

Reproduce with `node tools/media/shoot.mjs --url http://127.0.0.1:PORT --out NEW-DIRECTORY --q look=cel --view p,d --workers 1 --receipts reachable/tarn-east-bank`. Original, predecessor and R37 screenshots and receipts are under `/tmp/mossgate-tarn-east-01d4b2e/reachable/`, `/tmp/mossgate-tarn-east-r36/reachable/` and `/tmp/mossgate-tarn-east-r37b/reachable/`.
