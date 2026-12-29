import { ACADEMIC_YEAR, SUBJECT_MAP, TERM_LABELS, toArabicDigits } from '../data/grades';
import { VISUAL_TONE_STYLES, type VisualBooklet, type VisualSheetPage } from '../data/visualBookletTypes';
import {
  APP_COPYRIGHT_FOOTER_RIGHT,
  APP_COPYRIGHT_NAME,
  buildPrintCopyrightMarkup,
  printStandaloneHtmlSafely,
} from './printAndExport';

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderSheetHtml(
  booklet: VisualBooklet,
  page: VisualSheetPage,
  printedPageNumber: number,
  totalPages: number,
  studentName: string,
  gradeLabel: string,
): string {
  const banner = VISUAL_TONE_STYLES[page.bannerTone || 'teal'];
  const subjName = SUBJECT_MAP[booklet.subjectId]?.name || 'مادة دراسية';

  const branchesHtml = page.branches
    ? `
      <div class="branches-connector">
        <svg viewBox="0 0 400 22" width="100%" height="22" aria-hidden="true">
          <line x1="200" y1="0" x2="200" y2="10" stroke="#1F2937" stroke-width="2.2" />
          <line x1="100" y1="10" x2="300" y2="10" stroke="#1F2937" stroke-width="2.2" />
          <line x1="100" y1="10" x2="100" y2="20" stroke="#1F2937" stroke-width="2.2" />
          <line x1="300" y1="10" x2="300" y2="20" stroke="#1F2937" stroke-width="2.2" />
          <polygon points="96,17 104,17 100,22" fill="#1F2937" />
          <polygon points="296,17 304,17 300,22" fill="#1F2937" />
        </svg>
      </div>
      <div class="branches-grid">
        ${page.branches
          .map((b) => {
            const st = VISUAL_TONE_STYLES[b.tone];
            return `
              <section class="branch-card">
                <div class="branch-head" style="background:${st.headerHex}">${esc(b.title)}</div>
                <div class="branch-body">
                  <div class="branch-def" style="background:${st.softHex};color:${st.textHex}">${esc(b.definition)}</div>
                  ${b.subLabel ? `<p class="branch-sub">${esc(b.subLabel)}</p>` : ''}
                  ${
                    b.highlightLetters?.length
                      ? `<div class="letters-row">${b.highlightLetters
                          .map((l) => `<span class="letter-box">${esc(l)}</span>`)
                          .join('')}</div>`
                      : ''
                  }
                  <div class="pills-col">
                    ${b.pills
                      .map(
                        (p) =>
                          `<div class="pill" style="border-color:${st.pillBorderHex}">${esc(p.text)}${
                            p.sub ? ` <span style="color:${st.textHex};font-weight:600">(${esc(p.sub)})</span>` : ''
                          }</div>`,
                      )
                      .join('')}
                  </div>
                  ${
                    b.tipTitle
                      ? `<div class="tip-box"><strong>${esc(b.tipTitle)}</strong>${
                          b.tipBody ? `<p>${esc(b.tipBody)}</p>` : ''
                        }</div>`
                      : ''
                  }
                </div>
              </section>
            `;
          })
          .join('')}
      </div>
    `
    : '';

  const breakdownHtml =
    page.breakdownRows && page.breakdownRows.length > 0
      ? `
        <section class="breakdown-card">
          ${
            page.breakdownTitle
              ? `<h3 class="breakdown-title">★ ${esc(page.breakdownTitle)} ★</h3>`
              : ''
          }
          ${page.breakdownRows
            .map((r) => {
              const st = VISUAL_TONE_STYLES[r.tone];
              return `
                <div class="breakdown-row">
                  <div class="row-label" style="background:${st.headerHex}">
                    ${esc(r.label)}
                    ${r.note ? `<small>${esc(r.note)}</small>` : ''}
                  </div>
                  <div class="row-items">
                    ${r.items
                      .map(
                        (i) =>
                          `<div class="row-pill" style="border-color:${st.pillBorderHex}">${esc(i.text)}${
                            i.sub ? `<small style="color:${st.textHex}">${esc(i.sub)}</small>` : ''
                          }</div>`,
                      )
                      .join('')}
                  </div>
                </div>
              `;
            })
            .join('')}
        </section>
      `
      : '';

  const goldenHtml = page.goldenRule
    ? `
      <div class="golden-box">
        <strong>${esc(page.goldenRule.title)}</strong>
        <p>${esc(page.goldenRule.body)}</p>
      </div>
    `
    : '';

  const quizHtml =
    page.quickQuiz && page.quickQuiz.length > 0
      ? `
        <section class="quiz-box">
          <h3>اختبار سريع على الورقة</h3>
          ${page.quickQuiz
            .map(
              (q, qi) => `
              <div class="quiz-q">
                <p><strong>${toArabicDigits(qi + 1)}.</strong> ${esc(q.prompt)}</p>
                <div class="quiz-opts">
                  ${q.options.map((opt) => `<span>○ ${esc(opt)}</span>`).join('')}
                </div>
              </div>
            `,
            )
            .join('')}
        </section>
      `
      : '';

  return `
    <section class="sheet-page">
      <div class="sheet-card">
        <div class="sheet-banner" style="background:linear-gradient(135deg, ${banner.headerHex}, ${banner.headerHexEnd})">
          <h2>${esc(page.bannerTitle)}</h2>
          <div class="banner-rule"></div>
          <p>${esc(page.bannerSubtitle)}</p>
        </div>
        ${branchesHtml}
        ${breakdownHtml}
        ${goldenHtml}
        ${quizHtml}
        <div class="sheet-footer">
          <span>${esc(studentName || 'بطل الإدريسي')} · ${esc(gradeLabel)} · ${esc(subjName)}</span>
          <span class="footer-pill">${APP_COPYRIGHT_NAME} © ${esc(ACADEMIC_YEAR)}</span>
          <span>صفحة ${toArabicDigits(printedPageNumber)} من ${toArabicDigits(totalPages)}</span>
        </div>
      </div>
    </section>
  `;
}

export async function printCompiledVisualBooklet(options: {
  booklets: VisualBooklet[];
  studentName: string;
  gradeLabel: string;
  subjectLabel: string;
  termLabel: string;
  includeQuizPages?: boolean;
  onNotice?: (message: string) => void;
}): Promise<boolean> {
  const {
    booklets,
    studentName,
    gradeLabel,
    subjectLabel,
    termLabel,
    includeQuizPages = true,
    onNotice,
  } = options;

  if (!booklets.length) {
    onNotice?.('لا توجد ورقات مجمّعة للطباعة حالياً.');
    return false;
  }

  const displayName = studentName.trim() || 'بطل الإدريسي';

  // Flatten all printable pages and compute page numbers for the Table of Contents
  const flatEntries: { booklet: VisualBooklet; page: VisualSheetPage; printedPage: number }[] = [];
  const tocEntries: { title: string; subject: string; startPage: number; pagesCount: number }[] = [];
  let cursor = 3; // Page 1 = Cover, Page 2 = Index

  for (const vb of booklets) {
    const pagesToPrint = includeQuizPages
      ? vb.pages
      : vb.pages.filter((p) => !(p.quickQuiz && !p.branches && !p.breakdownRows));
    const chosen = pagesToPrint.length > 0 ? pagesToPrint : [vb.pages[0]];
    tocEntries.push({
      title: vb.title,
      subject: SUBJECT_MAP[vb.subjectId]?.shortName || '',
      startPage: cursor,
      pagesCount: chosen.length,
    });
    for (const p of chosen) {
      flatEntries.push({ booklet: vb, page: p, printedPage: cursor });
      cursor += 1;
    }
  }

  const totalPages = cursor - 1;
  const dateStr = (() => {
    try {
      return new Intl.DateTimeFormat('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(new Date());
    } catch {
      return ACADEMIC_YEAR;
    }
  })();

  const tocHtml = tocEntries
    .map(
      (item, idx) => `
      <tr>
        <td class="toc-num">${toArabicDigits(idx + 1)}</td>
        <td class="toc-title">${esc(item.title)}</td>
        <td class="toc-sub">${esc(item.subject)}</td>
        <td class="toc-page">${toArabicDigits(item.startPage)}</td>
      </tr>
    `,
    )
    .join('');

  const sheetsHtml = flatEntries
    .map((entry) =>
      renderSheetHtml(
        entry.booklet,
        entry.page,
        entry.printedPage,
        totalPages,
        displayName,
        gradeLabel,
      ),
    )
    .join('');

  const htmlDoc = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${esc(`ملزمة ${subjectLabel} — ${gradeLabel} — ${displayName}`)}</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body {
      margin: 0;
      padding: 0;
      font-family: 'Cairo', 'IBM Plex Sans Arabic', Tahoma, Arial, sans-serif;
      background: #FFFFFF;
      color: #13221F;
    }
    .cover-page, .toc-page, .sheet-page {
      page-break-after: always;
      break-after: page;
      min-height: 274mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .sheet-page:last-child { page-break-after: auto; break-after: auto; }
    .cover-frame {
      flex: 1;
      border: 6px double #0F6A5B;
      border-radius: 20px;
      background: #FAF7EE;
      padding: 24mm 16mm;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      text-align: center;
    }
    .cover-badge {
      display: inline-block;
      background: #0F6A5B;
      color: #fff;
      font-weight: 800;
      font-size: 13pt;
      padding: 6px 20px;
      border-radius: 999px;
    }
    .cover-title {
      font-size: 28pt;
      font-weight: 900;
      color: #0F6A5B;
      margin: 14px 0 8px;
      line-height: 1.3;
    }
    .cover-sub {
      font-size: 14pt;
      font-weight: 700;
      color: #9A3D12;
      margin: 0;
    }
    .cover-divider {
      width: 140px;
      height: 5px;
      border-radius: 999px;
      background: #D97706;
      margin: 18px auto;
    }
    .cover-student-box {
      width: 100%;
      max-width: 145mm;
      background: #FFFFFF;
      border: 2px solid #D97706;
      border-radius: 16px;
      padding: 16px 20px;
      margin-top: 12px;
    }
    .cover-student-label { font-size: 11pt; color: #64748B; margin: 0; }
    .cover-student-name { font-size: 22pt; font-weight: 900; color: #15489E; margin: 4px 0 0; }
    .cover-meta-grid {
      width: 100%;
      max-width: 155mm;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin-top: 16px;
    }
    .cover-meta-cell {
      background: #FFFFFF;
      border: 1px solid #E2D9C5;
      border-radius: 12px;
      padding: 10px;
    }
    .cover-meta-cell small { display: block; font-size: 9pt; color: #64748B; }
    .cover-meta-cell strong { font-size: 12pt; color: #13221F; }
    .cover-sign {
      width: 100%;
      border-top: 2px dashed #CBD5E1;
      padding-top: 14px;
      display: flex;
      justify-content: space-between;
      font-size: 10.5pt;
      color: #475569;
    }

    .toc-frame {
      flex: 1;
      border: 3px solid #E2D9C5;
      border-radius: 18px;
      background: #FAF7EE;
      padding: 12mm;
      display: flex;
      flex-direction: column;
    }
    .toc-header {
      background: linear-gradient(135deg, #0F6A5B, #124E57);
      color: #fff;
      text-align: center;
      padding: 12px;
      border-radius: 12px;
      margin-bottom: 14px;
    }
    .toc-header h2 { margin: 0; font-size: 18pt; }
    .toc-table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 10px; overflow: hidden; }
    .toc-table th { background: #E6F4F1; color: #0B5246; padding: 8px 10px; font-size: 10.5pt; border: 1px solid #D1E5E0; }
    .toc-table td { padding: 7px 10px; font-size: 10pt; border: 1px solid #E2D9C5; }
    .toc-num, .toc-page { text-align: center; font-weight: 800; width: 42px; color: #0F6A5B; }
    .toc-sub { text-align: center; width: 90px; color: #64748B; font-size: 9pt; }
    .toc-title { font-weight: 700; }

    .sheet-card {
      flex: 1;
      background: #FAF7EE;
      border: 2px solid #E2D9C5;
      border-radius: 18px;
      padding: 10mm;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .sheet-banner {
      color: #fff;
      text-align: center;
      padding: 14px 16px;
      border-radius: 14px;
    }
    .sheet-banner h2 { margin: 0; font-size: 19pt; font-weight: 900; }
    .banner-rule { width: 90px; height: 4px; background: #FCD34D; border-radius: 999px; margin: 6px auto; }
    .sheet-banner p { margin: 0; font-size: 10.5pt; opacity: 0.94; }
    .branches-connector { margin: -6px 0 -4px; }
    .branches-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .branch-card { background: #fff; border: 1px solid #E2D9C5; border-radius: 14px; overflow: hidden; display: flex; flex-direction: column; }
    .branch-head { color: #fff; text-align: center; font-weight: 800; font-size: 12.5pt; padding: 8px; }
    .branch-body { padding: 10px; display: flex; flex-direction: column; gap: 7px; align-items: center; text-align: center; flex: 1; }
    .branch-def { width: 100%; border-radius: 10px; padding: 7px 10px; font-weight: 800; font-size: 10pt; }
    .branch-sub { margin: 0; font-size: 9.5pt; font-weight: 700; color: #334155; }
    .letters-row { display: flex; gap: 8px; justify-content: center; }
    .letter-box { display: inline-flex; width: 34px; height: 28px; align-items: center; justify-content: center; border-radius: 999px; background: #FEF3C7; border: 2px solid #D97706; color: #92400E; font-weight: 900; font-size: 12pt; }
    .pills-col { width: 100%; display: flex; flex-direction: column; gap: 5px; }
    .pill { border: 1.5px solid #0F6A5B; border-radius: 999px; padding: 5px 10px; font-size: 10pt; font-weight: 800; background: #fff; }
    .tip-box { width: 100%; margin-top: auto; background: #FDF9EC; border: 1px solid #E5B85B; border-radius: 10px; padding: 6px 8px; font-size: 9pt; }
    .tip-box p { margin: 2px 0 0; color: #5C4A22; }

    .breakdown-card { background: #fff; border: 1px solid #E2D9C5; border-radius: 14px; padding: 10px 12px; display: flex; flex-direction: column; gap: 7px; }
    .breakdown-title { margin: 0 0 2px; text-align: center; font-size: 13pt; font-weight: 900; color: #13221F; border-bottom: 2px solid #FBBF24; padding-bottom: 4px; }
    .breakdown-row { display: flex; align-items: center; gap: 8px; }
    .row-label { width: 120px; flex-shrink: 0; border-radius: 999px; color: #fff; font-weight: 800; font-size: 9.5pt; text-align: center; padding: 6px 8px; }
    .row-label small { display: block; font-size: 7.5pt; font-weight: 600; opacity: 0.92; }
    .row-items { flex: 1; display: flex; flex-wrap: wrap; gap: 6px; }
    .row-pill { flex: 1; min-width: 78px; border: 1.5px solid #0F6A5B; border-radius: 999px; padding: 5px 8px; text-align: center; font-size: 9.5pt; font-weight: 800; }
    .row-pill small { display: block; font-size: 7.5pt; font-weight: 600; }

    .golden-box { background: #FDF9EC; border: 2px solid #E5B85B; border-radius: 12px; padding: 9px 12px; font-size: 10pt; }
    .golden-box strong { color: #92400E; }
    .golden-box p { margin: 3px 0 0; color: #4A3B19; }

    .quiz-box { background: #fff; border: 1px solid #CBD5E1; border-radius: 12px; padding: 10px 12px; }
    .quiz-box h3 { margin: 0 0 6px; font-size: 12pt; color: #0F6A5B; }
    .quiz-q { margin-bottom: 7px; font-size: 9.5pt; border-bottom: 1px dashed #E2E8F0; padding-bottom: 5px; }
    .quiz-q:last-child { border-bottom: none; margin-bottom: 0; }
    .quiz-q p { margin: 0 0 4px; }
    .quiz-opts { display: flex; flex-wrap: wrap; gap: 12px; color: #334155; font-weight: 600; }

    .sheet-footer {
      margin-top: auto;
      padding-top: 8px;
      border-top: 1px solid #E2D9C5;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 8.5pt;
      color: #5C5343;
      font-weight: 700;
    }
    .footer-pill { background: #13221F; color: #FCD34D; padding: 3px 12px; border-radius: 999px; font-size: 8.5pt; }
    .alidrisi-print-watermark {
      display: flex !important;
      position: fixed !important;
      inset: 0 !important;
      flex-direction: column !important;
      justify-content: space-around !important;
      align-items: center !important;
      pointer-events: none !important;
      z-index: 9998 !important;
      overflow: hidden !important;
    }
    .alidrisi-wm-row {
      width: 100% !important;
      display: flex !important;
      justify-content: space-around !important;
      align-items: center !important;
      gap: 24px !important;
    }
    .alidrisi-wm-text {
      font-family: 'Cairo', 'IBM Plex Sans Arabic', Tahoma, Arial, sans-serif !important;
      font-size: 26pt !important;
      font-weight: 900 !important;
      color: rgba(15, 106, 91, 0.06) !important;
      white-space: nowrap !important;
      transform: rotate(-28deg) !important;
      user-select: none !important;
    }
    .alidrisi-print-footer {
      display: none !important;
    }
    .cover-rights {
      margin-top: 8px;
      font-size: 9pt;
      font-weight: 700;
      color: #64748B;
    }
  </style>
</head>
<body>
  ${buildPrintCopyrightMarkup()}
  <section class="cover-page">
    <div class="cover-frame">
      <div class="cover-badge">سؤال وجواب - الإدريسي · ${esc(ACADEMIC_YEAR)}</div>
      <div>
        <h1 class="cover-title">الملزمة المصوّرة الشاملة</h1>
        <p class="cover-sub">${esc(subjectLabel)} · ${esc(termLabel)}</p>
        <div class="cover-divider"></div>
        <div class="cover-student-box">
          <p class="cover-student-label">إعداد وتخصيص للطالب / الطالبة</p>
          <p class="cover-student-name">${esc(displayName)}</p>
        </div>
        <div class="cover-meta-grid">
          <div class="cover-meta-cell"><small>الصف الدراسي</small><strong>${esc(gradeLabel)}</strong></div>
          <div class="cover-meta-cell"><small>عدد الدروس</small><strong>${toArabicDigits(booklets.length)} درس</strong></div>
          <div class="cover-meta-cell"><small>إجمالي الصفحات</small><strong>${toArabicDigits(totalPages)} صفحة</strong></div>
        </div>
      </div>
      <div class="cover-sign">
        <span>تاريخ الطباعة: ${esc(dateStr)}</span>
        <span>الدرجة: ........ / ........</span>
        <span>توقيع ولي الأمر: ..............</span>
      </div>
      <p class="cover-rights">${APP_COPYRIGHT_FOOTER_RIGHT}</p>
    </div>
  </section>

  <section class="toc-page">
    <div class="toc-frame">
      <div class="toc-header">
        <h2>فهرس الملزمة المصوّرة — ${esc(gradeLabel)}</h2>
      </div>
      <table class="toc-table">
        <thead>
          <tr>
            <th>م</th>
            <th>عنوان الدرس / الورقة المصوّرة</th>
            <th>المادة</th>
            <th>صفحة</th>
          </tr>
        </thead>
        <tbody>${tocHtml}</tbody>
      </table>
      <div class="sheet-footer" style="margin-top:auto">
        <span>${esc(displayName)} · ${esc(TERM_LABELS.all)}</span>
        <span class="footer-pill">${APP_COPYRIGHT_NAME} © ${esc(ACADEMIC_YEAR)}</span>
        <span>صفحة ${toArabicDigits(2)} من ${toArabicDigits(totalPages)}</span>
      </div>
    </div>
  </section>

  ${sheetsHtml}
</body>
</html>`;

  return printStandaloneHtmlSafely(
    htmlDoc,
    `ملزمة ${subjectLabel} — ${gradeLabel} — ${displayName}`,
    `alidrisi-booklet-${gradeLabel}`,
    onNotice,
  );
}
