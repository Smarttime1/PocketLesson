# A classroom exercise with an offline return

**Status** • No pupils or teachers have been tested in the field. This is the protocol for a small voluntary usability exercise. Keep separate records for automated tests, practice runs and people. Do not mix in the fictional presentation example.

## Prepare a fresh class

Use Node.js 24 and run `node server/start.mjs` locally. Use two browser profiles at http://127.0.0.1:3000 or take turns on one device with explicit sign-out. This version uses SQLite. The standalone app is for one browser. The preview inside ChatGPT is restricted to its owner. No participant needs your ChatGPT credentials.

Use this script with one volunteer teacher and as many volunteers as are available. Get school and guardian permission where required, as well as voluntary agreement. Use aliases, unique disposable passwords and the included clip. Explain the optional timer, deletion plan and right to stop. No grades, names, classroom footage, photos of participants, real attendance or contact details are needed. Simulated absence is part of the task. Do not send a real roster, a return code or a private lesson to the judges.

1. Give the teacher a task to create a section, add a physics lesson, generate a card and let the students join. Observe any help needed. Have the teacher record the simulated absence before issuing the lesson. Note the baseline recovered count in the progress report.
2. Ask the teacher to choose **Offline lesson**, select a member and download the file. Offer optional timing only with prior permission, for a first attempt. Move each learner's own file to them directly. A shared file can only return one person's work.
3. Turn off the learner's connection after transfer. Open the downloaded HTML in a full browser. Give the learner the following goal without showing them where to tap. “Watch the clip. Explain what happens when the same force acts on twice the mass. Prepare an answer that your teacher can collect. If you have a question, pause at that moment.” Let them decline timing. Record whether they needed a hint. Test a file viewer before the session and switch to a laptop browser if it cannot run HTML.
4. Save the response as a QR image or JSON. Hand it back directly. Have the teacher load the file in **Offline lesson**, verify the learner and read the answer. Record any help needed to collect the file. Mark the response as helped if guidance was needed for any part of the learner task. The teacher accepts it for review, then requests revision or approves it separately.
5. Check the original absence and the updated recovery count. Compare the roster with **Trial results**. Export only the totals. Ask each participant what confused them. Record anonymous themes with permission and let them withdraw. Remove test files, downloads and test profiles after the session. On a dedicated disposable server shut it down and remove its temporary data directory.

## Record the observation

| Field | Observation |
|---|---|
| Date, devices, browser and transfer method | |
| Number invited, declined, started, and stopped | |
| Teacher created the class and accepted the return independently | |
| All attempted tasks that ended with a readable return, including untimed | |
| First timed invitations retained and timed answers returned | |
| Unassisted timed returns / retained invitations | |
| Median seconds among timed returns, and their number | |
| Approved work among simulated absences / simulated absences | |
| Failures, assistance and changes after the test | |

Count an unreturned invitation in the denominator. The application removes a declined timer when a return arrives. Cancellations, a switch to an untimed packet and first online submissions can also remove invitations. Log these changes separately. The timer measures first preparation from Start on the learner's device. Reopening resets the clock and a learner can change the file. Report no median if no timing was collected. The teacher's assistance flag is observational. Include denominators and describe the sample. Do not infer academic gains, bandwidth saved or school-wide adoption.

## بالعراقي

هاي خطة للتجربة. لحد الآن ما عدنا نتيجة من صف حقيقي. جربوها بعد الموافقة وبأسماء مؤقتة. خل المدرس ينشئ شعبة وينشر درس الفيزياء ويخلي الطالب ينضم ويسجله غايب كمثال. يسلم الطالب ملفه من «حصة بدون نت». خلي الطالب يفتح الملف بعد قطع الاتصال ويحل بنفسه ويحفظ صورة الرمز أو ملف الجواب. المدرس يتأكد من الطالب ويستلم الحل وبعدها يصححه. قارن تقرير الغياب قبل الاعتماد وبعده.

سجل شكد واحد حاول وشكد واحد سلم وحده وشكد واحد احتاج مساعدة، حتى لو رفض التوقيت. الرقم اللي بالتطبيق يخص المشاركين بالتوقيت فقط. لا تعوض الناقص بصفر. سجل أسباب التعثر بدون أسماء واحذف ملفات التجربة بعد ما تخلصون. لا تنشر الصور أو الرموز أو كلمات المرور.
