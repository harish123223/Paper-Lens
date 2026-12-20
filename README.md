# PaperLens

PaperLens helps students check which topics appear in English exam papers and review the questions behind each count. It accepts PDF files or pasted text. The dashboard, English OCR and PDF export work without a server or a key. Optional AI practice uses Flask and Groq.

## Run locally

Use Node.js 22.3+ or 24. Run these commands from the project root.

```sh
cd frontend
npm ci
npm test
npm run dev
```

Open the local address shown by Vite, normally http://localhost:5173. Select **Try a GE3791 sample**, then **Analyze paper**. In **Topic Analysis**, expand a topic to see the source questions. Use **Edit inputs** to change the syllabus without selecting files again.

## Build and deploy

- Use `npm run build` inside `frontend` for a static production build in `dist`. Use `npm run preview` to check it.
- For Vercel, set the project root to `frontend`, framework to Vite, build command to `npm run build` and output to `dist`. A Git integration tracking main can deploy on push. Check the deployment status before sharing a public URL.
- Run `npm run portable` in `frontend` to make `portable/PaperLens.html`. Open it directly in current desktop Chrome or Edge. It embeds the PDF reader, English OCR model, fonts and export libraries. Leave VITE_API_URL unset for a fully local build.

## What the numbers mean

1. PDF.js groups text by line and ignores diagonal watermarks. Sparse pages use Tesseract.js for English OCR. Select **Force English OCR** if a scan contains selectable headers hiding an image of the questions.
2. Numbering and question phrases are used to identify questions. Each alternative or subquestion is counted separately. Review the extracted text and page numbers before relying on the report.
3. Custom syllabus terms override automatic discovery. Separate short terms with commas or new lines. Matching ignores case and punctuation, handles common plural forms and supports acronyms such as Transmission Control Protocol (TCP).
4. Papers identified as GE3791 use a curated vocabulary with related words. Other subjects use a heuristic that ranks up to 30 phrases. These labels are suggestions. Different wording can cause missed or extra matches. An unmatched term is a reason to check the paper, not a prediction.
5. Frequency counts each question once per matching topic. A single question may cover multiple topics. Repeated questions use normalized wording across different papers. The same question can appear under several topic details, while the practice list shows it once under its highest-ranked match.
6. Revision score = 60 × frequency / highest frequency + 40 × matching papers / total papers, rounded. High starts at 75 and Medium at 45. A high score is relative to this batch. The study plan groups topics in ranked order into up to 14 days.
7. Exam years are inferred from headings and filenames. Papers in the same year are combined. Undated papers receive numbered labels. Review ambiguous dates in Year Trends.

Limits are 12 PDFs, 50 MB per PDF, 200 MB and 150 pages per batch, 5,000 questions and five minutes per run. Pasted text accepts up to 300,000 characters. Handwriting, equations, poor scans, multiple columns and unusual line breaks can cause recognition errors. Export uses standard PDF fonts suited to English. Use smaller batches for slow devices. There is no database or permanent paper history.

## Optional AI service

Use Python 3.11 or 3.12. From the project root on Windows run the following.

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m unittest -v
```

Set GROQ_API_KEY in the backend .env only. Start with `.\.venv\Scripts\python.exe app.py`. Set `VITE_API_URL=http://127.0.0.1:5000` in frontend/.env.local and restart Vite. In Practice Q's, Generate questions sends up to eight topic names to the service. The main dashboard stays usable if the provider fails. AI questions are separate from the exported past-paper report.

For a hosted backend use `gunicorn app:app` from backend with the appropriate PORT, allowed web origins and optional GROQ_MODEL. Set VITE_API_URL to the HTTPS backend origin before building the frontend. Restrict access and configure request limits before making a paid API available publicly. Do not include a Groq key in any VITE variable.

- GET /health reports whether the server has a key configured. It does not verify provider access.
- POST /practice accepts a JSON object with a topics array and returns questions.
- POST /upload remains a compatibility route for legacy clients. It sends extracted text to Groq and returns model estimates. It rejects scans and inputs over 30,000 extracted characters. The current browser dashboard does not depend on this endpoint.

## Reference material

The GE3791 helper vocabulary is based on [Anna University's 2021 curriculum](https://cac.annauniv.edu/aidetails/afug_2021_fu/Revised/IandC/B.E.CCE.pdf#page=106). It is an independent study aid. External test papers are not redistributed.

- [GE3791 November/December 2024, code 41262](https://edu.smartfigure.in/papers/ge3791-human-values-and-ethics-nov-dec-2024.pdf?dl=1)
- [The Kavery Engineering College, April–May 2025](https://tkec.edu.in/engg/question-bank/205-IT/7%20SEM/GE3791/AM25.pdf)
