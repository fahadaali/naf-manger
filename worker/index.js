// نقطة دخول المنصة — Worker واحد يحمل الحارس والمسارات والأصول الساكنة.
//
// وترتيب هذا الملفّ هو الحراسة نفسها: ما قبل `authenticate` مكشوف، وما
// بعده محميّ. فكل مسارٍ يُضاف يقع بعده ما لم يُقصد غير ذلك صراحةً.

import { authenticate, handleBackchannelLogout, handleCallback, handleLogout } from 'naf-auth';

import { platformConfig } from './lib/config.js';
import { permissionsFor } from './lib/roles.js';
import { readMember, serveFile, updateMe, uploadFile } from './lib/handlers.js';
import { readAppearance, readRail, writeTheme } from './lib/center.js';
import { handleResource } from './lib/crud.js';
import { createMeeting, listMeetings } from './lib/meetings.js';
import { readInsights } from './lib/insights.js';
import {
  classifyProject,
  disconnect,
  finishConnect,
  listConflicts,
  listProjects,
  listReviews,
  preview,
  readMap,
  readSample,
  readStatus,
  rescan,
  resolveConflict,
  resolveReview,
  setAiImport,
  phraseCasesNow,
  phraseOneCase,
  setConflictPolicy,
  setAutoSync,
  startConnect,
  suggestMap,
  sync,
  writeMap,
} from './lib/basecamp/handlers.js';
import { scheduledSync } from './lib/basecamp/cron.js';
import { scheduledProspectSync } from './lib/basecamp/prospects/sync.js';
import {
  addComment,
  afterRecordWrite,
  beforeRecordDelete,
  configureBoards,
  configureProspectBoard,
  convertWithCard,
  listComments,
  moveProspect,
  readBoardsStatus,
  readCardTables,
  readProspectBoard,
  receiveWebhook,
  syncBoards,
  syncProspectBoard,
} from './lib/basecamp/prospects/handlers.js';
import { scheduledWafeqSync } from './lib/wafeq/sync.js';
import { readConflicts } from './lib/conflicts.js';
import { importCases } from './lib/case-import.js';
import { caseTimeline } from './lib/basecamp/timeline.js';
import { resetBasecampImport } from './lib/basecamp/reset.js';
import { createLawyer, deleteLawyer, listLawyers, updateLawyer } from './lib/lawyers.js';
import {
  addContractPayment,
  createContract,
  deleteContract,
  deleteContractPayment,
  listContracts,
  renewContract,
  updateContract,
} from './lib/contracts.js';
import { readMailStatus, sendTestMail } from './lib/mail.js';
import { listNotifications, markNotificationsRead, scheduledNotifications } from './lib/notify.js';
import {
  decideWafeqPayment,
  deleteWafeqProjectLink,
  listClientGeneralPayments,
  listWafeqPayments,
  listWafeqProjectLinks,
  previewWafeq,
  readWafeqStatus,
  rematchWafeqPayments,
  setWafeqAutoSync,
  syncWafeq,
  testWafeq,
} from './lib/wafeq/handlers.js';
import {
  createReport,
  deleteReport,
  listReports,
  previewReport,
  runReport,
  updateReport,
} from './lib/reports.js';
import {
  createDisplayToken,
  deleteDisplayToken,
  listDisplayTokens,
  readDisplayStats,
} from './lib/display.js';
import {
  exportAll,
  listDirectory,
  listMembers,
  readMarketerStats,
  readSettings,
  readStats,
  updateMember,
  writeSettings,
} from './lib/queries.js';

const FILES_PREFIX = '/api/files/';
const DISPLAY_API_PREFIX = '/api/display/';
const PROSPECT_WEBHOOK_PREFIX = '/api/basecamp/prospects/webhook/';

export default {
  /* ═══ الجدولة ═══
     مزامنةُ بيسكامب كلَّ ساعة. ولا تعمل إلا إذا فُتحت صراحةً بعد معاينةٍ
     رآها صاحبُ المكتب — والفحصُ في `cron.js` لا هنا. */
  async scheduled(event, env, ctx) {
    /* ووافق معها — مستقلّتان: سقوطُ إحداهما لا يُسقط الأخرى. */
    ctx.waitUntil(Promise.allSettled([
      scheduledSync(env),
      /* ولوحةُ العملاء المحتملين — احتياطاً لـWebhook سقط. */
      scheduledProspectSync(env),
      scheduledWafeqSync(env),
      /* والبريدُ اليوميّ والأسبوعيّ — في ساعته وحدها، والفحصُ في `notify.js`. */
      scheduledNotifications(env),
    ]));
  },

  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const config = platformConfig(env);

    /* ═══ مسارات الدخول تسبق الحارس ═══
       الثلاثة في `DEFAULT_PUBLIC_PATHS` داخل الحزمة، فلو تركناها له
       لمرّت عامّةً ثم لم يعالجها أحد. وحراسةُ إشعار الخروج الخلفي توقيعُ
       المركز لا جلسةُ متصفّح — المنادي خادمٌ ولا كوكي معه — وهو يفحص
       طريقته بنفسه ويردّ ٤٠٥ على غير POST. */
    if (url.pathname === '/auth/callback') {
      return handleCallback(request, env, config);
    }
    if (url.pathname === '/auth/backchannel-logout') {
      return handleBackchannelLogout(request, env, config);
    }
    if (url.pathname === '/auth/logout') {
      if (request.method !== 'POST') {
        return Response.json({ ok: false, error: 'method_not_allowed' }, {
          status: 405,
          headers: { allow: 'POST' },
        });
      }
      return handleLogout(request, env, config);
    }

    /* ═══ شاشات العرض تسبق الحارس ═══
       شاشةٌ معلَّقة في ممرّ لا تسجّل دخولاً، فحراستُها رمزٌ في المسار لا
       كوكي. وموضعُ ذلك هنا — قبل `authenticate` — لا في `publicPrefixes`:
       ترتيبُ هذا الملفّ هو الحراسة، وما يُستثنى يُرى فيه لا في إعداد.

       وما يُقرأ به إحصاءاتٌ مجمَّعة وحدها، وقراءةً فقط. التفصيل في
       `lib/display.js`. */
    /* والرمزُ أوّلُ مقطعٍ بعد البادئة لا بقيةُ المسار: اللوحة تنادي
       `‎/api/display/<رمز>/stats‎`، وأخذُ ما بعد البادئة كلِّه يجعل الرمز
       `‎<رمز>/stats‎` — فيسقط فحصُ الشكل ويُردّ ٤٠٤ دائماً. وكانت الشاشة
       العامّة لا تعمل قطّ لهذا. */
    if (url.pathname.startsWith(DISPLAY_API_PREFIX) && request.method === 'GET') {
      const token = url.pathname.slice(DISPLAY_API_PREFIX.length).split('/')[0];
      return readDisplayStats(env, token);
    }
    /* وصفحةُ الشاشة نفسها: `not_found_handling` يعيد `index.html`، واللوحة
       توجّه نفسها منه وتقرأ رمزَها من المسار. */
    if (url.pathname === '/display' || url.pathname.startsWith('/display/')) {
      return env.ASSETS.fetch(request);
    }

    /* ═══ Webhook لوحة العملاء المحتملين يسبق الحارس ═══
       المنادي خادمُ بيسكامب ولا جلسةَ معه. وحراستُه سرٌّ في المسار يُقارَن
       بما حُفظ عند الإعداد، والجسمُ لا يُوثَق به: يُؤخذ منه رقمُ البطاقة
       وحده ويُقرأ حالُها من الواجهة. التفصيل في `basecamp/prospects/handlers.js`. */
    if (url.pathname.startsWith(PROSPECT_WEBHOOK_PREFIX)) {
      const secret = url.pathname.slice(PROSPECT_WEBHOOK_PREFIX.length).split('/')[0];
      return receiveWebhook(request, env, ctx, secret);
    }

    /* ═══ الحارس ═══
       يعيد إمّا ردّاً جاهزاً — تحويلةً إلى المركز أو رفضاً أو ٤٠١ — وإمّا
       العضو. والتحقّق من الرمز يقع في كل طلب محميّ لا عند الاستقبال وحده،
       فمن أُوقف مركزياً لا يبقى داخلاً ما بقي كوكيه. */
    const result = await authenticate(request, env, config);
    if (result.response) return result.response;

    /* مسارٌ عامّ: `‎/denied` و`‎/health` والأصول. ولا عضو معه. */
    if (result.public) {
      if (url.pathname === '/health') {
        return Response.json({ ok: true });
      }
      return env.ASSETS.fetch(request);
    }

    /* ═══ الصلاحيات تُحلّ هنا، مرّةً، لكل ما بعده ═══

       `authenticate` تردّ `{ id, role, perms }` — و`perms` هو عمودُ الصفّ
       كما هو: كائنٌ حين ضُبطت صلاحياتٌ دقيقة لعضوٍ بعينه، و`null` في
       الغالب ومعناه «افتراضُ الدور» لا «لا صلاحية».

       وتسعةُ فحوصٍ في المعالجات تقرأ `user.permissions` — وهو اسمٌ لا
       تضعه الحزمة. فكانت تقرأ `undefined` في كل طلب، و`may()` تردّ false
       دائماً: كلُّ إنشاءٍ وتعديلٍ وحذفٍ على العملاء والقضايا والمسوّقين
       يُردّ ٤٠٣، ولمن هو `admin`. وما نجا إلا ما يفحص `role` مباشرةً.

       والحلُّ في موضعٍ واحد لا في تسعة: `permissionsFor` تُطبّق افتراضَ
       الدور حين لا `perms`، فيصل المعالجاتِ كائنٌ مفهوم. */
    const user = {
      ...result.user,
      permissions: permissionsFor(result.user.role, result.user.perms),
    };

    if (url.pathname === '/api/me') {
      /* ومعه من الرمز المتحقَّق منه في هذا الطلب (naf-auth 3.5): الصورة
         الشخصية ولقطةُ المظهر. والصورة لا تُخزَّن هنا: الرمز يتجدّد فتصل
         الجديدة معه. */
      if (request.method === 'GET') return readMember(env, user, result.claims);
      /* والكتابة على النفس لا تحتاج تصريحاً: العضو يملك صورتَه وتفضيلاتِ
         إشعاراته. وما لا يملكه — دورَه وحالةَ تفعيله — لا يقبله المعالج
         أصلاً، ومسارُه `‎/api/members/:id‎` وهو محروس. */
      if (request.method === 'PATCH') return updateMe(request, env, user);
    }
    /* ═══ الشريط والمظهر من المركز ═══ — العقدان في docs/naf-rail.md
       وdocs/naf-appearance.md. خادمٌ لخادم، والسرّ لا يبلغ المتصفّح. */
    if (url.pathname === '/api/rail' && request.method === 'GET') {
      return readRail(env, config, user);
    }
    if (url.pathname === '/api/appearance') {
      if (request.method === 'GET') return readAppearance(env, config, user);
      if (request.method === 'PUT') return writeTheme(request, env, config, user);
    }
    if (url.pathname === '/api/files' && request.method === 'POST') {
      return uploadFile(request, env, user);
    }
    if (url.pathname.startsWith(FILES_PREFIX) && request.method === 'GET') {
      return serveFile(env, url.pathname.slice(FILES_PREFIX.length));
    }

    /* ═══ الموارد ═══
       الأفعالُ الخاصة أوّلاً — لأن `‎/api/prospects/:id/convert` يطابق
       شكلَ المورد كذلك، ولو تُرك له لعُومل `convert` معرّفَ صفّ. */
    const segments = url.pathname.split('/').filter(Boolean); // ['api', name, id, verb]

    if (segments[0] === 'api') {
      const [, name, id, verb] = segments;

      if (name === 'stats' && !id && request.method === 'GET') {
        /* فترةُ اللوحة اختيارية — `from` و`to` تاريخان شاملان. */
        return readStats(env, { from: url.searchParams.get('from'), to: url.searchParams.get('to') });
      }
      if (name === 'settings' && !id) {
        /* والعضو يُمرَّر: المفردات تخرج للجميع — المنسدلات تقرؤها — وما
           تحتها من إعدادٍ خاصّ يُقصّ لمن لا يملك `settings.read`. */
        if (request.method === 'GET') return readSettings(env, user);
        if (request.method === 'PATCH' || request.method === 'PUT') {
          return writeSettings(request, env, user);
        }
      }
      if (name === 'members') {
        if (!id && request.method === 'GET') return listMembers(env, user);
        if (id === 'directory' && request.method === 'GET') return listDirectory(env, user);
        if (id && (request.method === 'PATCH' || request.method === 'PUT')) {
          return updateMember(request, env, user, id);
        }
      }
      /* رموز شاشات العرض — إنشاءً وسرداً وإبطالاً. للمسؤول وحده، والفحص
         في `lib/display.js` لا هنا. (والقراءةُ بالرمز تسبق الحارس أعلاه.) */
      if (name === 'display-tokens') {
        if (!id && request.method === 'GET') return listDisplayTokens(env, user);
        if (!id && request.method === 'POST') return createDisplayToken(request, env, user);
        if (id && request.method === 'DELETE') return deleteDisplayToken(env, user, id);
      }
      /* الاجتماعات — تُنشأ عند Zoom من هنا لا من المتصفّح: سرُّ المزوّد
         لا يُشحن في حزمةٍ يقرؤها كل زائر. */
      if (name === 'meetings' && !id) {
        if (request.method === 'GET') return listMeetings(env, user, url);
        if (request.method === 'POST') return createMeeting(request, env, user);
      }
      /* التقارير المخصّصة. و`preview` و`run` أفعالٌ خاصة تسبق شكلَ المورد
         كما يسبقه `convert` — ولولا ذلك عُومل `preview` معرّفَ صفّ. */
      if (name === 'reports') {
        if (id === 'preview' && !verb && request.method === 'POST') {
          return previewReport(request, env, user);
        }
        if (id && verb === 'run' && request.method === 'GET') return runReport(env, user, id);
        if (!id && request.method === 'GET') return listReports(env, user);
        if (!id && request.method === 'POST') return createReport(request, env, user);
        if (id && !verb && request.method === 'PATCH') return updateReport(request, env, user, id);
        if (id && !verb && request.method === 'DELETE') return deleteReport(env, user, id);
      }
      /* استبصارات التحليلات — Workers AI داخل الـWorker. وما يُمرَّر إليه
         أرقامٌ مجمَّعة وحدها، والتفصيل في `lib/insights.js`. */
      if (name === 'insights' && !id && request.method === 'GET') {
        return readInsights(request, env, user, url);
      }
      /* ═══ بيسكامب ═══
         ربطُ المشاريع اتّجاهُه واحد: يُقرأ منه ولا يُكتب فيه. ولوحةُ العملاء
         المحتملين (`‎/api/basecamp/prospects‎`) وحدها تكتب. وكلُّ ما هنا للمسؤول وحده،
         والفحصُ في `basecamp/handlers.js` لا هنا. و`callback` تحويلُ متصفّح
         لا نداءُ `fetch` — لكنه بعد الحارس كغيره، لأنّ من يعود من صفحة
         الإذن يحمل جلسته. */
      /* جرسُ الإشعارات — بنودُ العضو نفسِه وحده. */
      if (name === 'notifications' && !id && request.method === 'GET') return listNotifications(env, user);
      if (name === 'notifications' && id === 'read' && request.method === 'POST') {
        return markNotificationsRead(request, env, user);
      }
      /* البريد — عبر Resend. الحالةُ والتجربةُ للمسؤول وحده. */
      if (name === 'mail' && id === 'status' && request.method === 'GET') return readMailStatus(env, user);
      if (name === 'mail' && id === 'test' && request.method === 'POST') return sendTestMail(request, env, user);
      /* تعارضُ المصالح — تنبيهٌ لا منع، والتفصيل في `lib/conflicts.js`. */
      if (name === 'conflicts' && !id && request.method === 'GET') {
        return readConflicts(env, user, url);
      }
      /* ═══ وافق ═══
         قراءةٌ لا كتابة، كبيسكامب. والتصاريحُ في `wafeq/handlers.js`. */
      if (name === 'wafeq') {
        if (id === 'status' && request.method === 'GET') return readWafeqStatus(env, user);
        if (id === 'test' && request.method === 'POST') return testWafeq(env, user);
        if (id === 'preview' && request.method === 'POST') return previewWafeq(env, user);
        if (id === 'sync' && request.method === 'POST') return syncWafeq(env, user);
        if (id === 'rematch' && request.method === 'POST') return rematchWafeqPayments(env, user);
        if (id === 'project-links' && !verb && request.method === 'GET') return listWafeqProjectLinks(env, user);
        if (id === 'project-links' && verb && request.method === 'DELETE') {
          return deleteWafeqProjectLink(env, user, decodeURIComponent(verb));
        }
        if (id === 'auto-sync' && request.method === 'PUT') return setWafeqAutoSync(request, env, user);
        if (id === 'payments' && !verb && request.method === 'GET') return listWafeqPayments(env, user, url);
        /* القرارُ في الجسم: `{ action: link | ignore | unlink, caseId? }`. */
        if (id === 'decide' && verb && request.method === 'POST') {
          return decideWafeqPayment(request, env, user, decodeURIComponent(verb));
        }
      }
      if (name === 'basecamp') {
        /* لوحاتُ العملاء (المحتملون والفعليون) — الاتّجاهُ فيها اثنان، بخلاف ما تحتها. */
        if (id === 'boards' && !verb && request.method === 'GET') return readBoardsStatus(env, user, url);
        if (id === 'boards' && verb === 'tables' && request.method === 'GET') return readCardTables(env, user, url);
        if (id === 'boards' && verb === 'setup' && request.method === 'POST') return configureBoards(request, env, user, url);
        if (id === 'boards' && verb === 'sync' && request.method === 'POST') return syncBoards(request, env, user);
        /* والمساراتُ الأولى للمحتملين وحدهم — تبقى ولا تنكسر. */
        if (id === 'prospects' && !verb && request.method === 'GET') return readProspectBoard(env, user, url);
        if (id === 'prospects' && verb === 'setup' && request.method === 'POST') {
          return configureProspectBoard(request, env, user, url);
        }
        if (id === 'prospects' && verb === 'sync' && request.method === 'POST') return syncProspectBoard(env, user);
        if (id === 'status' && request.method === 'GET') return readStatus(env, user);
        if (id === 'connect' && request.method === 'GET') {
          return startConnect(request, env, user, url);
        }
        if (id === 'callback' && request.method === 'GET') {
          return finishConnect(request, env, user, url);
        }
        if (id === 'connection' && request.method === 'DELETE') return disconnect(env, user);
        if (id === 'scan' && request.method === 'POST') return rescan(env, user);
        if (id === 'sample' && request.method === 'GET') return readSample(env, user, url);
        if (id === 'projects' && !verb && request.method === 'GET') return listProjects(env, user);
        if (id === 'projects' && verb && request.method === 'PATCH') {
          return classifyProject(request, env, user, verb);
        }
        if (id === 'map' && request.method === 'GET') return readMap(env, user);
        if (id === 'map' && request.method === 'PUT') return writeMap(request, env, user);
        if (id === 'map' && verb === 'suggest' && request.method === 'POST') {
          return suggestMap(env, user);
        }
        /* المعاينة تقرأ ولا تكتب — ومع ذلك `POST`: تُشغّل عملاً على
           بيسكامب وتُقرأ نتيجتُه مرّةً، فلا تُخبَّأ في وسيطٍ ولا تُعاد
           بضغطة رجوع. */
        if (id === 'preview' && request.method === 'POST') return preview(env, user);
        if (id === 'sync' && request.method === 'POST') return sync(env, user, { source: 'يدوي' });
        /* إعادةُ الاستيراد من الصفر — معاينةٌ بالأعداد، ثم تنفيذٌ بعبارة تأكيد. */
        if (id === 'reset' && request.method === 'POST') return resetBasecampImport(request, env, user);
        if (id === 'phrase' && request.method === 'POST') return phraseCasesNow(env, user);
        if (id === 'auto-sync' && request.method === 'PUT') return setAutoSync(request, env, user);
        if (id === 'ai' && request.method === 'PUT') return setAiImport(request, env, user);
        if (id === 'conflicts' && !verb && request.method === 'GET') return listConflicts(env, user);
        if (id === 'conflicts' && verb && request.method === 'POST') {
          return resolveConflict(request, env, user, verb);
        }
        if (id === 'conflict-policy' && request.method === 'PUT') {
          return setConflictPolicy(request, env, user);
        }
        /* ما يستحقّ نظرَ إنسان: يُقرأ مجموعاً ويُحسم صفّاً صفّاً. ولا يحجب
           استيراداً — المزامنةُ كتبت ومضت، وهذه أسئلتُها تنتظر. */
        if (id === 'reviews' && !verb && request.method === 'GET') return listReviews(env, user);
        if (id === 'reviews' && verb && request.method === 'POST') {
          return resolveReview(request, env, user, verb);
        }
      }
      if (name === 'export' && !id && request.method === 'GET') {
        return exportAll(env, user);
      }
      /* استيرادُ القضايا من ملف — معاينةٌ ثم تنفيذ، والتفصيل في `lib/case-import.js`. */
      /* إيرادُ موكّلٍ بلا قضية من وافق — لكشف حسابه. */
      /* ═══ المحامون ═══ قائمةٌ من الإعدادات — والتصاريحُ في `lib/lawyers.js`. */
      if (name === 'lawyers') {
        if (!id && request.method === 'GET') return listLawyers(env, user);
        if (!id && request.method === 'POST') return createLawyer(request, env, user);
        if (id && !verb && request.method === 'PUT') return updateLawyer(request, env, user, decodeURIComponent(id));
        if (id && !verb && request.method === 'DELETE') return deleteLawyer(env, user, decodeURIComponent(id));
      }
      /* ═══ العقودُ السنوية ═══ على الموكّل — والتصاريحُ في `lib/contracts.js`.
         والدفعةُ تحت عقدها: `‎/api/contracts/:id/payments/:paymentId‎`. */
      if (name === 'contracts') {
        const contractId = id ? decodeURIComponent(id) : null;
        if (!id && request.method === 'GET') return listContracts(env, user, url);
        if (!id && request.method === 'POST') return createContract(request, env, user);
        if (id && !verb && (request.method === 'PUT' || request.method === 'PATCH')) {
          return updateContract(request, env, user, contractId);
        }
        if (id && !verb && request.method === 'DELETE') return deleteContract(env, user, contractId);
        if (id && verb === 'renew' && request.method === 'POST') return renewContract(request, env, user, contractId);
        if (id && verb === 'payments' && !segments[4] && request.method === 'POST') {
          return addContractPayment(request, env, user, contractId);
        }
        if (id && verb === 'payments' && segments[4] && request.method === 'DELETE') {
          return deleteContractPayment(env, user, contractId, decodeURIComponent(segments[4]));
        }
        return Response.json({ ok: false, error: 'not_found' }, { status: 404 });
      }
      /* صياغةُ عنوان القضية وموضوعها — بطلب صاحبها. */
      if (name === 'cases' && id && verb === 'phrase' && request.method === 'POST') {
        return phraseOneCase(env, user, decodeURIComponent(id));
      }
      if (name === 'clients' && id && verb === 'general-payments' && request.method === 'GET') {
        return listClientGeneralPayments(env, user, decodeURIComponent(id));
      }
      if (name === 'cases' && id === 'import' && !verb && request.method === 'POST') {
        return importCases(request, env, user);
      }
      /* آخرُ ما حدث في مشروع القضية ببيسكامب — قراءةٌ لا كتابة. */
      if (name === 'cases' && id && verb === 'timeline' && request.method === 'GET') {
        return caseTimeline(env, user, id);
      }
      if (name === 'prospects' && id && verb === 'convert' && request.method === 'POST') {
        return convertWithCard(env, user, id, ctx);
      }
      if (name === 'prospects' && id && verb === 'status' && request.method === 'PATCH') {
        return moveProspect(request, env, user, id, ctx);
      }
      /* ═══ المحتملون والعملاء — ولكلٍّ بطاقةٌ في لوحته ببيسكامب ═══ */
      if ((name === 'prospects' || name === 'clients') && id && verb === 'comments') {
        if (request.method === 'GET') return listComments(env, user, name, id);
        if (request.method === 'POST') return addComment(request, env, user, name, id, ctx);
      }
      /* وحذفُ الصفّ يُعلّم بطاقتَه، فلا تُعيده المزامنةُ من بيسكامب. */
      if ((name === 'prospects' || name === 'clients') && !verb && (request.method === 'DELETE' || id === 'bulk')) {
        await beforeRecordDelete(name, request, env, id);
      }
      /* وإنشاؤه أو تعديلُه يصل بطاقتَه بعد الردّ. */
      if ((name === 'prospects' || name === 'clients') && !verb && id !== 'bulk'
        && ['POST', 'PATCH', 'PUT'].includes(request.method)) {
        return afterRecordWrite(name, await handleResource(request, env, user, name, id), env, ctx);
      }
      if (name === 'marketers' && id && verb === 'stats' && request.method === 'GET') {
        return readMarketerStats(env, user, id);
      }

      // المسارات العامة للموارد: قائمةٌ أو صفّ. وما زاد على ذلك ليس مساراً.
      if (name && !verb) {
        return handleResource(request, env, user, name, id);
      }

      /* مسارٌ تحت `‎/api/` لا معالج له يُردّ JSON لا صفحة: من ناداه `fetch`
         ينتظر JSON، وصفحةُ الواجهة تُسقط تحليله بخطأ لا صلة له بالسبب. */
      return Response.json({ ok: false, error: 'not_found' }, { status: 404 });
    }

    /* وما بقي واجهةٌ: الأصول، وكلُّ مسارٍ آخر يعود `index.html` بحكم
       `not_found_handling` — فتوجيهُ اللوحة في المتصفّح كما كان. */
    return env.ASSETS.fetch(request);
  },
};
