# Autoscope

Autoscope is a Colombia-focused vehicle scanner built on the existing React, TypeScript, and Vite prototype.

## Camera and recognition

The live camera uses COCO-SSD to detect broad categories such as car, truck, bus, and motorcycle. Once the same vehicle is present for three consecutive scans, the user can opt in to send a single resized crop to Gemini for a probable make/model/generation match. The live stream stays on-device. The service asks the model to abstain when the match is uncertain; generation and years commercialized in Colombia remain unconfirmed unless supported by sources. The technical-source search starts only after an identification result.

## Colombian reference data

`src/data/colombiaVehicles.json` contains references extracted from Colombia's 2027 taxable-base table: make, line, displacement, and fiscal year columns. These records do not prove when a vehicle was sold and are not full technical sheets. Unknown engine, transmission, performance, dimension, and safety values remain unfilled.

The table source is published by the [Ministry of Transport](https://mintransporte.gov.co/publicaciones/). To refresh it, replace `training/colombia_vehicle_base_2027.pdf` and run:

```bash
python training/extract_colombian_catalog.py
```

## Official-source web lookup

The technical sheet has sections for engine, transmission, performance, dimensions, and safety. Selecting a vehicle automatically searches the brand's official website and specialist automotive references, using the line, year, and displacement when available; the button can repeat the lookup. Search snippets and retrieved page text are passed to the AI, and source links appear at the end of the sheet. Missing facts stay blank, and empty sections display a compact notice. Confirm the exact trim before relying on the result.

Set `GEMINI_API_KEY` and `TAVILY_API_KEY` in a local `.env.local` file (use `.env.example` as a template) or in Vercel project environment variables. `GEMINI_MODEL` defaults to `gemini-3.5-flash-lite`. Tavily uses basic search and returns up to 12 results from official and specialist automotive domains. The app does not use OpenAI. Free service quotas and availability can change; Gemini free-tier requests may be used by Google to improve its products. Without the Gemini key, local category detection still works and the UI shows a setup message. Without the Tavily key, vehicle identification can still run but technical source lookup stays unavailable.

## Run locally

```bash
npm install
npm run dev
```

Allow camera access in the browser. Camera access requires `localhost` or HTTPS.

## Model training starter

The `training/` folder contains a starter MobileNetV2 workflow. It needs labeled Colombian vehicle photos split into training and validation folders; no fine-grained model or training images are included yet.
