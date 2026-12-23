# قياس توقيت كل كلمة لقارئ (mqNNN = رقم القراءة في MP3Quran)

التشغيل في محادثة جديدة:

    bash tool/pipeline/setup.sh mq108 mq93 ...     # القرّاء المطلوبون بالترتيب

ما يجري لكل قارئ (queue3.sh ثم publisher3.sh، ويعملان وحدهما):
1. `run.sh R` مرتين: يقيس السور الـ114 (`tool/word_timing.py`)، ويكمل ما نقص.
2. `check_bad.py R`: السور التي توقيت آياتها في المصدر ناقص أو خاطئ، فتُستخرج آياتها من الصوت بـ`mqfind.py` ثم `merge_find.py`.
3. `tool/fix_edges.py` و`tool/confirm_repeats.py`، ثم يُكتب `R.ready`.
4. `release.py R "الاسم"`: فحص (`val_r.py`)، اختبار في التطبيق (`auto_t.js`)، حزم، دفع إلى main، تفعيل القارئ في `web/index.html` (WT_MEAS) وتحديث `web/timings/list.json` (يقرؤها تطبيق «تبيان القرآن» فيظهر القارئ فيه وحده)، ثم تصدير الملفين إلى `/home/claude/out`:
   «توقيت الكلمات - الاسم.zip» و«آيات للمراجعة - الاسم.txt». عند النجاح يُكتب `R.released`.

المتابعة: العمل لا يتقدم إلا والدور نشط، فكرّر:

    sleep 590; cd /home/claude/work; ./up.sh; ls /home/claude/quran-chroma/data/timings/R | wc -l; ls R.*

- `R.released`: أرسل الملفين للمستخدم مع سطر حالة بالعربية.
- `R.failed`: اقرأ `R.rel`، عالج السبب، ثم `rm R.failed` ليُعاد النشر.
  - حدود لكل قارئ (ملف فيه رقم): `R.badlimit` (300) `R.ovlimit` (20) `R.rvlimit` (800) `R.applimit` (12) `R.ovdoubt` (60)، و`R.absent_ok` (سطور `سورة:من-إلى`) لآيات لا توقيت لها في المصدر.
  - 'shape' في الفحص: كلمة بدايتها قبل التي قبلها؛ تُصلَح في `data/timings/R/S.json` بجعل الأوقات غير متناقصة.
  - تسجيل ينقصه آيات (القارئ تجاوزها): البحث من الصوت يضيع بعدها. اسمع الموضع بـ`python3 hear.py find_R/SSS.mp3 من إلى` لتعرف الآيات الناقصة، اكتبها في `R.absent_ok`، احذف `find_R/t/SSS.json` وسطور السورة من `find_R.log`، ثم `./refind.sh R S` (يبحث ويقيس ويصلح الحدود ويؤكد الإعادات)، ثم `rm R.failed`.
  - ملف سورة فيه قراءات أخرى قبل القراءة الكاملة (مقاطع مكررة): `python3 vmap.py find_R/SSS.mp3 S` يبيّن أي آية تُسمع في كل موضع؛ اكتب بداية القراءة الكاملة في `R.find_from` (سطور `سورة:ثانية`) ثم أعد البحث كما سبق.
  - سورة لا تُقاس: `WT_THREADS=2 python3 mqfind.py R S >> find_R.log` ثم `python3 merge_find.py R`.

قواعد: الالتزامات باسم www774475437-svg وبريده noreply بلا أي اسم لـ Claude، لا force-push، لا يُمسّ مستودع smart-mushaf، ولا تُغيَّر توقيتات القرّاء المعايرين سابقاً (web/timings/<مجلدات everyayah>).
أكثر من محادثة تدفع إلى المستودع نفسه: release.py يعيد الكتابة فوق أحدث main وحده، فلا تحلّ التعارض بالقوة.
