import { useState } from 'react';
import { CircleCheck, FileOutput, TriangleAlert } from 'lucide-react';
import { db } from '../../data/database';
import { formatDate, formatNumber, formatTime } from '@/registry/naf/lib/format';
import { Button } from '@/registry/naf/ui/button';
import { messageTone } from '../../lib/status-message';
import { Alert } from '@/registry/naf/ui/alert';
import { downloadText, toCsv } from '../../lib/csv';
import { Sheet, downloadXlsx } from '../../lib/xlsx';
import { useSettings } from '../../lib/use-settings';
import { ContactNumber } from '../../types';

/** يحمي النصّ داخل HTML نافذة الطباعة — بياناتُ العملاء نصٌّ لا وسوم. */
const escapeHtml = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/* الأرقامُ الإضافية في خلية — بالصيغة التي يقرؤها `DataImport` نفسُها،
   فما خرج من المنصة يعود إليها بأرقامه وصفاتها بلا تحرير. */
const joinContacts = (contacts?: ContactNumber[]): string =>
  (contacts ?? [])
    .filter((entry) => entry.number)
    .map((entry) => (entry.relation ? `${entry.number} - ${entry.relation}` : entry.number))
    .join(' ؛ ');

export default function DataExport() {
  const settings = useSettings();
  const settingsName = settings?.companyName ?? 'شركة ناف';

  const [selectedData, setSelectedData] = useState({
    clients: true,
    prospects: true,
    cases: true,
    users: false,
    marketers: true,
    /* «الإحصائيات» كانت هنا ولا يقرؤها `generateExcelData` — مربّعٌ
       يُؤشَّر ولا يقع شيء. وما يُصدَّر جداولُ صفوفٍ، والإحصاءُ مشتقٌّ منها
       يُقرأ في شاشة التحليلات. فسقط المربّع بدل أن يَعِد بما لا يقع. */
    activities: false
  });
  
  const [selectedFormat, setSelectedFormat] = useState('xlsx');
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState('');
  const [selectedFields, setSelectedFields] = useState({
    clients: {
      basicInfo: true,
      contactInfo: true,
      /* و«المرفقات» كانت هنا ولا تُقرأ كذلك: المرفقُ ملفٌّ في الحاوية،
         وخانةٌ في جدولٍ تحمل مفتاحَه لا تنفع من يفتح الملفّ. فسقطت. */
      notes: false
    },
    prospects: {
      basicInfo: true,
      contactInfo: true,
      prospectInfo: true,
      notes: false
    },
    cases: {
      basicInfo: true,
      details: true,
      basecampLinks: false,
      outcomes: true
    },
    marketers: {
      basicInfo: true,
      contactInfo: true,
      performance: true,
      notes: false
    }
  });

  const handleDataToggle = (dataType: string) => {
    setSelectedData(prev => ({
      ...prev,
      [dataType]: !prev[dataType as keyof typeof prev]
    }));
  };

  const handleFieldToggle = (category: string, field: string) => {
    setSelectedFields(prev => ({
      ...prev,
      [category]: {
        ...prev[category as keyof typeof prev],
        [field]: !(prev[category as keyof typeof prev] as Record<string, boolean>)[field]
      }
    }));
  };

  const generateExcelData = async () => {
    const data: any = {};

    if (selectedData.clients) {
      const clients = await db.getClients();
      const clientsData = clients.map(client => {
        const row: any = {};
        
        if (selectedFields.clients.basicInfo) {
          row['الاسم الكامل'] = client.fullName;
          row['رقم الهوية'] = client.idNumber ?? '';
          row['نوع الهوية'] = client.idType ?? '';
          row['نوع العميل'] = client.clientType;
          row['حالة العميل'] = client.status;
          row['تاريخ الانضمام'] = formatDate(client.joinDate);
        }

        if (selectedFields.clients.contactInfo) {
          row['رقم الجوال'] = client.phone;
          row['أرقام أخرى'] = joinContacts(client.contacts);
          row['البريد الإلكتروني'] = client.email;
        }
        
        if (selectedFields.clients.notes && client.notes) {
          row['الملاحظات'] = client.notes;
        }
        
        if (client.clientType === 'company' && client.commercialRegister) {
          row['السجل التجاري'] = client.commercialRegister;
        }
        
        return row;
      });
      data.clients = clientsData;
    }

    if (selectedData.prospects) {
      const prospects = await db.getProspects();
      const prospectsData = prospects.map(prospect => {
        const row: any = {};
        
        if (selectedFields.prospects.basicInfo) {
          row['الاسم الكامل'] = prospect.fullName;
          row['رقم الهوية'] = prospect.idNumber ?? '';
          row['نوع الهوية'] = prospect.idType ?? '';
          row['نوع العميل'] = prospect.clientType;
          row['تاريخ الإضافة'] = formatDate(prospect.joinDate);
        }

        if (selectedFields.prospects.contactInfo) {
          row['رقم الجوال'] = prospect.phone;
          row['أرقام أخرى'] = joinContacts(prospect.contacts);
          row['البريد الإلكتروني'] = prospect.email;
        }
        
        if (selectedFields.prospects.prospectInfo) {
          row['حالة العميل المحتمل'] = prospect.prospectStatus;
          row['المصدر'] = prospect.source || '';
          row['القيمة المتوقعة'] = prospect.expectedValue || 0;
          row['موعد المتابعة'] = prospect.followUpDate ? formatDate(prospect.followUpDate) : '';
        }
        
        if (selectedFields.prospects.notes && prospect.notes) {
          row['الملاحظات'] = prospect.notes;
        }
        
        return row;
      });
      data.prospects = prospectsData;
    }

    if (selectedData.cases) {
      const cases = await db.getCases();
      const casesData = cases.map(case_ => {
        const row: any = {};
        
        if (selectedFields.cases.basicInfo) {
          row['رقم المشروع'] = case_.caseNumber;
          row['عنوان القضية'] = case_.title ?? '';
          row['الجهة المختصة'] = case_.authority ?? '';
          row['رقم القضية لدى الجهة'] = case_.courtCaseNumber ?? '';
          row['نوع القضية'] = case_.caseType;
          row['العميل'] = case_.clientName;
          row['الحالة'] = case_.status;
          row['تاريخ الإنشاء'] = formatDate(case_.createdDate);
        }
        
        if (selectedFields.cases.details) {
          row['موضوع المشروع'] = case_.summary;
          /* والملاحظاتُ معه: تُستورد من «بيانات المشروع» وتُكتب في الشاشة،
             وعمودٌ يدخل ولا يخرج يجعل الملفَّ المصدَّر ناقصاً بلا سبب. */
          row['الملاحظات'] = case_.notes ?? '';
          row['تاريخ التحديث'] = formatDate(case_.updatedDate);
        }
        
        if (selectedFields.cases.basecampLinks && case_.basecampUrl) {
          row['رابط Basecamp'] = case_.basecampUrl;
        }
        
        if (selectedFields.cases.outcomes && case_.outcome) {
          row['نتيجة القضية'] = case_.outcome;
        }
        
        return row;
      });
      data.cases = casesData;
    }

    if (selectedData.marketers) {
      const [marketers, casesForCount] = await Promise.all([db.getMarketers(), db.getCases()]);
      const caseCountByMarketer = casesForCount.reduce<Record<string, number>>((sum, case_) => {
        if (case_.marketerId) sum[case_.marketerId] = (sum[case_.marketerId] ?? 0) + 1;
        return sum;
      }, {});
      const marketersData = marketers.map(marketer => {
        const row: any = {};
        
        if (selectedFields.marketers.basicInfo) {
          row['الاسم الكامل'] = marketer.fullName;
          row['رقم الهوية'] = marketer.idNumber;
          row['نوع العلاقة'] = marketer.relationshipType;
          row['الحالة'] = marketer.status;
          row['تاريخ بدء التعاون'] = formatDate(marketer.startDate);
        }
        
        if (selectedFields.marketers.contactInfo) {
          row['رقم الجوال'] = marketer.phone;
          row['البريد الإلكتروني'] = marketer.email;
        }
        
        if (selectedFields.marketers.performance) {
          /* كان `0` مكتوباً بتعليق «سيتم حسابها لاحقاً» — والحقلُ ضمن
             الافتراضي المفعَّل، فيخرج صفراً في كل تصدير. والعددُ يُقرأ من
             القضايا نفسها، وهي مجلوبةٌ أصلاً. */
          row['عدد القضايا'] = caseCountByMarketer[marketer.id] ?? 0;
        }
        
        if (selectedFields.marketers.notes && marketer.notes) {
          row['الملاحظات'] = marketer.notes;
        }
        
        return row;
      });
      data.marketers = marketersData;
    }

    if (selectedData.users) {
      const users = await db.getUsers();
      const usersData = users.map(user => ({
        'الاسم': user.name,
        'البريد الإلكتروني': user.email,
        'الدور': user.role,
        'تاريخ الإنشاء': formatDate(user.createdDate),
        'آخر نشاط': user.lastLogin ? formatDate(user.lastLogin) : 'لم يدخل بعد'
      }));
      data.users = usersData;
    }

    if (selectedData.activities) {
      const activities = await db.getActivities();
      const activitiesData = activities.map(activity => ({
        'النوع': activity.type,
        'الوصف': activity.description,
        'المستخدم': activity.userName,
        'التاريخ': formatDate(activity.timestamp),
        'الوقت': formatTime(activity.timestamp)
      }));
      data.activities = activitiesData;
    }

    return data;
  };

  const generateJSONContent = async () => {
    const allData = await db.exportAllData();
    return JSON.stringify(allData, null, 2);
  };

  const SHEET_TITLE: Record<string, string> = {
    clients: 'العملاء',
    prospects: 'العملاء المحتملين',
    cases: 'القضايا',
    users: 'المستخدمين',
    marketers: 'المسوّقين',
    activities: 'الأنشطة'
  };

  /* ═══ الترويسة اتّحادُ مفاتيح الصفوف كلِّها لا مفاتيحُ أوّلها ═══
   *
   * كانت `Object.keys(rows[0])`. والصفوفُ تُبنى شرطيّاً: «الملاحظات» تُكتب
   * إن لم تكن فارغة، و«السجل التجاري» للشركات وحدها، و«نتيجة القضية»
   * للمكتملة، و«رابط Basecamp» لمن له رابط.
   *
   * فإن خلا **أوّلُ** صفٍّ من عمودٍ سقط العمودُ عن الملفّ كلِّه — ومعه
   * بياناتُ كلِّ الصفوف التالية التي تحمله. يصيب xlsx وCSV والطباعة معاً.
   *
   * والترتيبُ ترتيبُ أوّل ظهور، فتبقى الأعمدة على نسقها المقصود. */
  const headersOf = (rows: Record<string, unknown>[]): string[] => {
    const seen = new Set<string>();
    for (const row of rows) for (const key of Object.keys(row)) seen.add(key);
    return [...seen];
  };

  /** الجداول إلى أوراقٍ لدفتر واحد. */
  const toSheets = (data: Record<string, Record<string, unknown>[]>): Sheet[] =>
    Object.entries(data)
      .filter(([, rows]) => rows.length > 0)
      .map(([key, rows]) => ({
        name: SHEET_TITLE[key] ?? key,
        headers: headersOf(rows),
        rows
      }));

  /* ═══ ما كان هنا ═══
   *
   * `downloadExcel` كان يكتب CSV بامتداد `.csv` والشاشة تسمّيه «Excel»،
   * و`downloadPDF` كان يبني نصّاً عادياً ثم `filename.replace('.pdf','.txt')`
   * فيُسلَّم ملفَّ نصّ. صيغتان موعودتان وثالثةٌ مُسلَّمة.
   *
   * والآن ثلاثٌ صادقة:
   *   Excel  → دفتر `.xlsx` حقيقي من `lib/xlsx.ts` — أوراقٌ متعدّدة،
   *            وأرقامٌ تُجمَع وتُرتَّب، واتجاهٌ من اليمين.
   *   CSV    → ملفّ لكل جدول، بعلامة ترتيبٍ تقرأ بها العربيةُ سليمة.
   *   طباعة  → نافذةٌ يطبعها المتصفّح، ومن حوارها «حفظ كـPDF».
   *
   * وPDF لا يُبنى بيدنا: العربية فيه تحتاج تشكيلَ حروفٍ ووصلَها وخطّاً
   * مضمَّناً، ومن بناه بلا ذلك أخرج حروفاً مقطّعة مقلوبة. والمتصفّح يملك
   * محرّكاً يفعلها كلَّها — فيُستعمل بدل أن يُقلَّد ناقصاً.
   */

  const printReport = (data: Record<string, Record<string, unknown>[]>) => {
    const sheets = toSheets(data);
    const tables = sheets
      .map((sheet) => {
        const head = sheet.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
        const body = sheet.rows
          .map(
            (row) =>
              `<tr>${sheet.headers.map((h) => `<td>${escapeHtml(row[h])}</td>`).join('')}</tr>`
          )
          .join('');
        return `<h2>${escapeHtml(sheet.name)}</h2><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
      })
      .join('');

    const win = window.open('', '_blank');
    if (!win) {
      setExportMessage('تعذّر فتح نافذة الطباعة. اسمح بالنوافذ المنبثقة');
      return;
    }

    /* نافذةٌ مستقلّة بأنماطها: أنماطُ المنصة مبنيّةٌ للشاشة، وجدولٌ عريض
       يُقصّ في الورقة. وهذه أنماطُ طباعةٍ وحدها.

       استثناء الطباعة في CLAUDE.md §1: المستند في نافذته لا يقرأ ‎var(--…)‎
       ويبقى فاتحاً في كل وضع، فالقيم مكتوبة هنا وحدها ولا تتسرّب إلى الواجهة.
       وهي مرآة القيم الفاتحة في naf-theme.css (v2.32.0) محوّلةً إلى sRGB:
       النصّ ‎--foreground‎ ‎#1B1E24‎، والثانوي ‎--muted-foreground‎ ‎#5F636A‎،
       والحدود ‎--border‎ ‎#D2D4D7‎، ورأس الجدول ‎--primary‎ ‎#222F3F‎ بنصّ
       ‎--primary-foreground‎ ‎#FFFFFF‎. تتغيّر معها إن تغيّرت. */
    win.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<title>تقرير بيانات ${escapeHtml(settingsName)}</title>
<style>
  body { font-family: 'IBM Plex Sans Arabic', Tahoma, Arial, sans-serif; margin: 24px; color: #1B1E24; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .meta { color: #5F636A; font-size: 12px; margin-bottom: 24px; }
  h2 { font-size: 15px; margin: 24px 0 8px; page-break-after: avoid; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th, td { border: 1px solid #D2D4D7; padding: 5px 7px; text-align: start; }
  thead th { background: #222F3F; color: #FFFFFF; }
  tr { page-break-inside: avoid; }
  @page { size: A4 landscape; margin: 12mm; }
</style></head><body>
<h1>تقرير بيانات ${escapeHtml(settingsName)}</h1>
<div class="meta">تاريخ التصدير: ${escapeHtml(formatDate(new Date()))} — ${escapeHtml(formatTime(new Date()))}</div>
${tables}
</body></html>`);
    win.document.close();
    // الطباعة بعد اكتمال الرسم، وإلّا طُبعت صفحةٌ فارغة.
    win.addEventListener('load', () => win.print());
  };

  const exportData = async () => {
    setIsExporting(true);
    setExportMessage('');

    try {
      const data = await generateExcelData();
      const timestamp = new Date().toISOString().split('T')[0];
      const base = `NAF_Law_Export_${timestamp}`;

      if (selectedFormat === 'json') {
        downloadText(await generateJSONContent(), `${base}.json`, 'application/json;charset=utf-8');
      } else if (selectedFormat === 'xlsx') {
        downloadXlsx(toSheets(data), `${base}.xlsx`);
      } else if (selectedFormat === 'csv') {
        /* ملفٌّ لكل جدول: CSV صيغةُ جدولٍ واحد، ودمجُ الجداول فيه بفواصل
           `=== العملاء ===` — كما كان — يُخرج ملفّاً لا يفتحه Excel جدولاً. */
        for (const sheet of toSheets(data)) {
          downloadText(toCsv(sheet.headers, sheet.rows), `${base}_${sheet.name}.csv`, 'text/csv;charset=utf-8');
        }
      } else {
        printReport(data);
      }

      if (selectedFormat !== 'print') {
        setExportMessage('تم التصدير');
        setTimeout(() => setExportMessage(''), 3000);
      }
    } catch (error) {
      console.error('Export error:', error);
      setExportMessage('حدث خطأ أثناء تصدير البيانات');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-foreground">تصدير البيانات</h3>
      
      {exportMessage && (() => {
        const tone = messageTone(exportMessage);
        const Icon = tone === 'success' ? CircleCheck : TriangleAlert;
        return (
          <Alert variant={tone}>
            <Icon aria-hidden="true" />
            <span>{exportMessage}</span>
          </Alert>
        );
      })()}
      
      {/* Data Selection */}
      <div className="bg-muted rounded-lg p-6">
        <h4 className="font-medium text-foreground mb-4">اختر البيانات المراد تصديرها</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(selectedData).map(([key, selected]) => (
            <label key={key} className="flex items-center gap-3 p-3 bg-card rounded-lg cursor-pointer hover:bg-muted">
              <input
                type="checkbox"
                checked={selected}
                onChange={() => handleDataToggle(key)}
                className="rounded-sm border-border text-primary focus-visible:ring-ring"
              />
              <div>
                <span className="font-medium text-foreground">
                  {key === 'clients' ? 'بيانات العملاء' :
                   key === 'prospects' ? 'بيانات العملاء المحتملين' :
                   key === 'cases' ? 'بيانات القضايا' :
                   key === 'users' ? 'بيانات المستخدمين' :
                   key === 'marketers' ? 'بيانات المسوّقين' :
                   key === 'activities' ? 'سجل الأنشطة' : key}
                </span>
                <p className="text-sm text-muted-foreground">
                  {key === 'clients' ? 'جميع العملاء المسجلين' :
                   key === 'prospects' ? 'جميع العملاء المحتملين' :
                   key === 'cases' ? 'جميع القضايا المسجلة' :
                   key === 'users' ? 'جميع المستخدمين' :
                   key === 'marketers' ? 'جميع المسوّقين' :
                   key === 'activities' ? 'سجل جميع الأنشطة في النظام' : ''}
                </p>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* Format Selection */}
      <div className="bg-muted rounded-lg p-6">
        <h4 className="font-medium text-foreground mb-4">تنسيق الملف</h4>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="format"
              value="json"
              checked={selectedFormat === 'json'}
              onChange={(e) => setSelectedFormat(e.target.value)}
              className="text-primary focus-visible:ring-ring"
            />
            <span className="text-foreground">JSON (.json) - نسخة احتياطية كاملة</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="format"
              value="xlsx"
              checked={selectedFormat === 'xlsx'}
              onChange={(e) => setSelectedFormat(e.target.value)}
              className="text-primary focus-visible:ring-ring"
            />
            <span className="text-foreground">Excel (.xlsx) — دفتر بأوراق</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="format"
              value="csv"
              checked={selectedFormat === 'csv'}
              onChange={(e) => setSelectedFormat(e.target.value)}
              className="text-primary focus-visible:ring-ring"
            />
            <span className="text-foreground">CSV (.csv) — ملفّ لكل جدول</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="format"
              value="print"
              checked={selectedFormat === 'print'}
              onChange={(e) => setSelectedFormat(e.target.value)}
              className="text-primary focus-visible:ring-ring"
            />
            <span className="text-foreground">طباعة — ومنها «حفظ كـPDF»</span>
          </label>
        </div>
      </div>

      {/* Field Selection */}
      {(selectedData.clients || selectedData.prospects || selectedData.cases || selectedData.marketers) && selectedFormat !== 'json' && (
        <div className="bg-muted rounded-lg p-6">
          <h4 className="font-medium text-foreground mb-4">اختر الحقول المراد تصديرها</h4>
          
          {selectedData.clients && (
            <div className="mb-6">
              <h5 className="font-medium text-foreground mb-3">حقول العملاء</h5>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(selectedFields.clients).map(([field, selected]) => (
                  <label key={field} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => handleFieldToggle('clients', field)}
                      className="rounded-sm border-border text-primary focus-visible:ring-ring"
                    />
                    <span className="text-sm text-foreground">
                      {field === 'basicInfo' ? 'المعلومات الأساسية' :
                       field === 'contactInfo' ? 'معلومات التواصل' :
                       field === 'notes' ? 'الملاحظات' :
                       field}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {selectedData.prospects && (
            <div className="mb-6">
              <h5 className="font-medium text-foreground mb-3">حقول العملاء المحتملين</h5>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(selectedFields.prospects).map(([field, selected]) => (
                  <label key={field} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => handleFieldToggle('prospects', field)}
                      className="rounded-sm border-border text-primary focus-visible:ring-ring"
                    />
                    <span className="text-sm text-foreground">
                      {field === 'basicInfo' ? 'المعلومات الأساسية' :
                       field === 'contactInfo' ? 'معلومات التواصل' :
                       field === 'prospectInfo' ? 'معلومات العميل المحتمل' :
                       field === 'notes' ? 'الملاحظات' : field}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {selectedData.cases && (
            <div className="mb-6">
              <h5 className="font-medium text-foreground mb-3">حقول القضايا</h5>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(selectedFields.cases).map(([field, selected]) => (
                  <label key={field} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => handleFieldToggle('cases', field)}
                      className="rounded-sm border-border text-primary focus-visible:ring-ring"
                    />
                    <span className="text-sm text-foreground">
                      {field === 'basicInfo' ? 'المعلومات الأساسية' :
                       field === 'details' ? 'تفاصيل القضية' :
                       field === 'basecampLinks' ? 'روابط Basecamp' :
                       field === 'outcomes' ? 'نتائج القضايا' : field}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {selectedData.marketers && (
            <div>
              <h5 className="font-medium text-foreground mb-3">حقول المسوّقين</h5>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(selectedFields.marketers).map(([field, selected]) => (
                  <label key={field} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => handleFieldToggle('marketers', field)}
                      className="rounded-sm border-border text-primary focus-visible:ring-ring"
                    />
                    <span className="text-sm text-foreground">
                      {field === 'basicInfo' ? 'المعلومات الأساسية' :
                       field === 'contactInfo' ? 'معلومات التواصل' :
                       field === 'performance' ? 'إحصائيات الأداء' :
                       field === 'notes' ? 'الملاحظات' : field}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Export Summary */}
      <div className="bg-primary-soft rounded-lg p-6">
        <h4 className="font-medium text-primary-strong mb-3">ملخص التصدير</h4>
        <ul className="list-disc ps-5 space-y-2 text-sm text-primary-strong">
          <li>التنسيق: {
            selectedFormat === 'json' ? 'JSON — نسخة احتياطية كاملة' :
            selectedFormat === 'xlsx' ? 'Excel (.xlsx) — دفتر بورقة لكل جدول' :
            selectedFormat === 'csv' ? 'CSV — ملفّ منفصل لكل جدول' :
            'طباعة'
          }</li>
          <li>البيانات المحددة: <bdi>{formatNumber(Object.values(selectedData).filter(Boolean).length)}</bdi> من <bdi>{formatNumber(Object.keys(selectedData).length)}</bdi></li>
          {selectedFormat === 'print' ? (
            <li>تُفتح نافذةُ طباعة — ومن حوارها اختر «حفظ كـPDF» لتخرج بعربيةٍ سليمة</li>
          ) : (
            <li>يُنشأ الملفّ ويُنزَّل تلقائياً</li>
          )}
          {selectedFormat === 'json' && (
            <li>JSON يحمل البيانات كلَّها ويصلح لاستعادة النظام</li>
          )}
          {selectedFormat === 'csv' && (
            <li>يُنزَّل ملفٌّ لكل جدول — قد يسألك المتصفّح السماحَ بتنزيلاتٍ متعدّدة</li>
          )}
        </ul>
      </div>

      {/* Export Button */}
      <div className="flex justify-end">
        <Button onClick={exportData} disabled={!Object.values(selectedData).some(Boolean) || isExporting} size="lg">
          <FileOutput className="h-5 w-5" />
          {isExporting ? 'جارٍ التصدير' : 'تصدير البيانات'}
        </Button>
      </div>

      {/* Migration Notice */}
      <div className="bg-warning-soft border border-border rounded-lg p-4">
        <h4 className="font-medium text-warning-strong mb-2">ملاحظة مهمة حول قاعدة البيانات:</h4>
        <ul className="list-disc ps-5 text-sm text-warning-strong space-y-2">
          <li>بيانات المنصة كلُّها في قاعدة D1 المركزية — مشتركة بين جميع المستخدمين</li>
          <li>التصدير يقرأ من القاعدة مباشرةً، فما يُصدَّر هو الحالة الحيّة لا نسخةً في المتصفّح</li>
          <li>تنسيق JSON مناسب للنسخ الاحتياطية الكاملة واستعادة البيانات</li>
        </ul>
      </div>
    </div>
  );
}