import json, os
ROOT='/home/user/habarzelia/site'
WA='https://wa.me/972542420588'
def page(path, title, desc, h1, eyebrow, lead, hero_img, hero_alt, body, crumb, schema=None, contact=True, extra_head=''):
    url=f'https://habarzelia.com{path}'
    sch=f'<script type="application/ld+json">{json.dumps(schema,ensure_ascii=False)}</script>' if schema else ''
    bc={"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"הברזליה","item":"https://habarzelia.com/"},{"@type":"ListItem","position":2,"name":crumb,"item":url}]}
    html=f'''<!doctype html>
<html lang="he" dir="rtl">
<head>
<!-- include:head -->
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
{extra_head}
<script type="application/ld+json">{json.dumps(bc,ensure_ascii=False)}</script>
{sch}
</head>
<body>
<!-- include:header -->
<main id="main">
  <section class="page-hero" aria-labelledby="page-title">
    <div class="hero__media"><pic name="{hero_img}" alt="{hero_alt}" sizes="100vw" eager></div>
    <div class="wrap">
      <nav class="crumbs" aria-label="פירורי לחם"><ol><li><a href="/">הברזליה</a></li><li aria-current="page">{crumb}</li></ol></nav>
      <span class="eyebrow">{eyebrow}</span>
      <h1 id="page-title">{h1}</h1>
      <p class="lead">{lead}</p>
    </div>
  </section>
  <!-- include:divider -->
{body}
{'<!-- include:contact -->' if contact else ''}
</main>
<!-- include:footer -->
<script type="module" src="/js/main.js"></script>
</body>
</html>
'''
    out=os.path.join(ROOT,path.strip('/'),'index.html') if path!='/404' else os.path.join(ROOT,'404.html')
    os.makedirs(os.path.dirname(out),exist_ok=True)
    open(out,'w').write(html)

def wa(text): 
    from urllib.parse import quote
    return f'{WA}?text={quote(text)}'
WAICON='<!-- include:icon-wa -->'

# ---------- WORKSHOPS ----------
ws_body=f'''
  <section class="section" aria-labelledby="ws-what">
    <div class="wrap split">
      <div data-reveal>
        <span class="eyebrow">איך זה עובד</span>
        <h2 id="ws-what" class="heat">אתם מחשלים. אני מלווה.</h2>
        <p>בברזליה, במקום ייחודי ובאווירה אינטימית, אספר לכם על עולם הנפחות ואדגים בפועל איך נוצר החפץ שתכינו. אחר כך תורכם: מחממים בכור, מכים על הסדן ומעצבים, עד שהברזל הקשה הופך לשלכם.</p>
        <p>הסדנה מתאימה לנשים וגברים, לזוגות ולקבוצות שרוצים להכיר את הנפחות מקרוב, במסגרת חגיגה או סתם כי בא לכם יום אחר.</p>
        <ul class="checks">
          <li>ימי הולדת ויום נישואים</li>
          <li>זוגות, משפחות וחברים</li>
          <li>ימי גיבוש לעובדים וקבוצות</li>
          <li>כל הציוד והכלים עלינו, כולל סינר ומשקפי מגן</li>
        </ul>
      </div>
      <div class="portrait" data-reveal><pic name="ws-couple-1" alt="זוג מחזיק את החפץ שחישל בסדנת נפחות זוגית" sizes="(min-width:900px) 50vw, 100vw"></div>
    </div>
  </section>

  <section class="section section--iron" aria-labelledby="ws-items">
    <div class="wrap split split--wide-media">
      <div class="gallery-row" data-stamp>
        <pic name="ws-kids-1" alt="ילדים מחשלים יחד עם אמנון בסדנה משפחתית" sizes="(min-width:760px) 25vw, 50vw">
        <pic name="ws-couple-2" alt="זוג בסדנת נפחות בברזליה" sizes="(min-width:760px) 25vw, 50vw">
        <pic name="ws-kids-2" alt="ילדה מכה בפטיש על ברזל בסדנה" sizes="(min-width:760px) 25vw, 50vw">
        <pic name="ws-couple-4" alt="זוג עם סינרי עור בנפחייה" sizes="(min-width:760px) 25vw, 50vw">
      </div>
      <div data-reveal>
        <span class="eyebrow">מה לוקחים הביתה</span>
        <h2 id="ws-items">חפץ שעשיתם במו ידיכם</h2>
        <p>נתאם מראש מה יחושל בסדנה, לפי האירוע והמשתתפים. כמה מהאפשרויות:</p>
        <ul class="items">
          <li>סכין נפחים</li><li>מתלה למפתחות</li><li>מתלה לבגדים</li><li>מתלה לעציץ</li><li>פותחן בקבוקים</li><li>פמוטים</li><li>מנורת שמן</li>
        </ul>
      </div>
    </div>
  </section>

  <section class="section" aria-labelledby="ws-price">
    <div class="wrap split">
      <div data-reveal>
        <span class="eyebrow">מחיר</span>
        <h2 id="ws-price" class="heat">פשוט ושקוף</h2>
        <p class="price-tag">500 ₪ <small>לאדם</small></p>
        <p class="muted">מינימום 2 משתתפים בסדנה.</p>
        <div class="btn-row"><a class="btn btn--wa" href="{wa('היי אמנון, אשמח לתאם סדנת נפחות')}">{WAICON}לתיאום סדנה בוואטסאפ</a></div>
      </div>
      <dl class="facts" data-reveal>
        <div><dt>למי</dt><dd>זוגות, משפחות, חברים, קבוצות מעבודה</dd></div>
        <div><dt>משתתפים</dt><dd>מ-2 משתתפים</dd></div>
        <div><dt>מה מכינים</dt><dd>חפץ שנבחר מראש, נשאר אצלכם</dd></div>
        <div><dt>ציוד</dt><dd>הכול עלינו, כולל סינר ומשקפי מגן</dd></div>
        <div><dt>איפה</dt><dd>הברזליה, קיבוץ רוחמה</dd></div>
      </dl>
    </div>
  </section>
'''
page('/workshops/','סדנת נפחות לזוגות, משפחות וקבוצות | הברזליה, קיבוץ רוחמה',
 'סדנת נפחות חווייתית לזוגות, משפחות, חברים וימי גיבוש. מחשלים חפץ מברזל ולוקחים הביתה. 500 ₪ לאדם, מינימום 2. קיבוץ רוחמה.',
 'סדנת נפחות <span class="heat">לזוגות, משפחות וקבוצות</span>','סדנאות','יום הולדת, יום נישואים, גיבוש לצוות או סתם יום אחר. באים לנפחייה, מחממים ברזל עד שהוא מאדים, ויוצאים עם חפץ שחישלתם במו ידיכם.',
 'ws-group-1','קבוצת משתתפים עם סינרים בסיום סדנת נפחות בברזליה',ws_body,'סדנאות',
 schema={"@context":"https://schema.org","@type":"Service","name":"סדנת נפחות חווייתית","provider":{"@id":"https://habarzelia.com/#business"},"areaServed":"ישראל","offers":{"@type":"Offer","price":"500","priceCurrency":"ILS","description":"לאדם, מינימום 2 משתתפים"}})

# ---------- COURSE ----------
c_body=f'''
  <section class="section" aria-labelledby="c-goal">
    <div class="wrap split">
      <div data-reveal>
        <span class="eyebrow">מטרת הקורס</span>
        <h2 id="c-goal" class="heat">ללמוד לעבוד לבד</h2>
        <p>הקורס מקנה ידע בסיסי בנפחות קלאסית, בעבודה עם כלי נפחות מסורתיים. מעבר להנאה ולהרחבת האופקים, בסיומו תוכלו לבצע פרויקטי נפחות באופן עצמאי, אצלי בנפחייה או בנפחייה אחרת.</p>
        <h3>מה לומדים</h3>
        <ul class="checks">
          <li>רקע תיאורטי בנפחות ובמטלורגיה של הברזל</li>
          <li>שיטות עבודה ארגונומיות ויעילות</li>
          <li>שיטות חימום</li>
          <li>שימוש נכון בכלי העבודה</li>
          <li>תרגול מעשי ויצירת אלמנטים שונים בנפחות</li>
        </ul>
      </div>
      <div class="portrait" data-reveal><pic name="course-1" alt="תלמידה בקורס נפחות עובדת על הסדן" sizes="(min-width:900px) 50vw, 100vw"></div>
    </div>
  </section>

  <section class="section section--iron" aria-labelledby="c-path">
    <div class="wrap split">
      <div data-reveal>
        <span class="eyebrow">המבנה</span>
        <h2 id="c-path">8 מפגשים, 32 שעות</h2>
        <ol class="timeline">
          <li><h3>מפגשים 1 עד 7</h3><p>תיאוריה, חימום, טכניקות חישול ותרגול על סדן וכלים אישיים. מפגשים של 4 שעות.</p></li>
          <li><h3>מפגש 8</h3><p>פרויקט אישי לבחירתכם, שבו מיישמים את כל מה שלמדתם.</p></li>
        </ol>
      </div>
      <div class="gallery-row" data-stamp>
        <pic name="course-4" alt="תלמיד מחשל ברזל לוהט בקורס" sizes="(min-width:760px) 25vw, 50vw">
        <pic name="course-2" alt="אמנון מדריך תלמיד בקורס נפחות" sizes="(min-width:760px) 25vw, 50vw">
        <pic name="course-5" alt="תלמיד עם ברזל לוהט מול הכור" sizes="(min-width:760px) 25vw, 50vw">
        <pic name="course-9" alt="שני תלמידים עובדים יחד על הסדן" sizes="(min-width:760px) 25vw, 50vw">
      </div>
    </div>
  </section>

  <section class="section" aria-labelledby="c-price">
    <div class="wrap split">
      <div data-reveal>
        <span class="eyebrow">פרטים ומחיר</span>
        <h2 id="c-price" class="heat">קבוצה קטנה, יחס אישי</h2>
        <p class="price-tag">3,500 ₪ <small>לכל הקורס</small></p>
        <div class="btn-row"><a class="btn btn--wa" href="{wa('היי אמנון, אשמח לפרטים על קורס הנפחות')}">{WAICON}לפרטים והרשמה</a></div>
      </div>
      <dl class="facts" data-reveal>
        <div><dt>היקף</dt><dd>32 שעות, 8 מפגשים של 4 שעות</dd></div>
        <div><dt>תלמידים</dt><dd>עד 7 בקבוצה</dd></div>
        <div><dt>גיל</dt><dd>נשים וגברים מגיל 14</dd></div>
        <div><dt>כוח פיזי</dt><dd>לא נדרש</dd></div>
        <div><dt>ציוד</dt><dd>סדן וכלים אישיים, סינר ומשקפי מגן</dd></div>
      </dl>
    </div>
  </section>
'''
page('/course/','קורס נפחות למתחילים | 8 מפגשים בקיבוץ רוחמה | הברזליה',
 'קורס נפחות בסיסי: 32 שעות ב-8 מפגשים, עד 7 תלמידים, סדן וכלים אישיים. מגיל 14, בלי צורך בכוח פיזי. 3,500 ₪. הברזליה, קיבוץ רוחמה.',
 'קורס נפחות <span class="heat">למתחילים</span>','קורס','8 מפגשים, עד 7 תלמידים, סדן אישי לכל אחד. יוצאים עם ידע אמיתי בנפחות קלאסית ויכולת לעבוד לבד.',
 'course-11','אמנון גרינשפן מחשל בנפחייה מול הכור','' + c_body,'קורס נפחות',
 schema={"@context":"https://schema.org","@type":"Course","name":"קורס נפחות בסיסי","description":"ידע בסיסי בנפחות קלאסית עם כלי נפחות מסורתיים: תיאוריה, מטלורגיה של הברזל, שיטות חימום ותרגול מעשי.","inLanguage":"he","provider":{"@type":"Organization","name":"הברזליה","url":"https://habarzelia.com/"},"offers":{"@type":"Offer","price":"3500","priceCurrency":"ILS","category":"Paid"},"hasCourseInstance":{"@type":"CourseInstance","courseMode":"onsite","courseWorkload":"PT32H","location":{"@type":"Place","name":"הברזליה","address":{"@type":"PostalAddress","addressLocality":"קיבוץ רוחמה","addressCountry":"IL"}}}})

# ---------- LECTURES ----------
l_body=f'''
  <section class="section" aria-labelledby="l-what">
    <div class="wrap split">
      <div data-reveal>
        <span class="eyebrow">מה בהרצאה</span>
        <h2 id="l-what" class="heat">סיפורים לצלילי הפטיש</h2>
        <p>הברזליה שוכנת במבנה אותנטי בקיבוץ רוחמה, עם היסטוריה ארוכה וייחודית. ברקע צלילי הפטיש על הסדן אספר לכם על עולם הנפחות, על אירועים היסטוריים ועל אנשי המקום, ואדגים בפועל את עבודת הנפח, עם שיתוף של חלק מהקהל.</p>
        <p>כדאי לשלב בטיול באזור: אתר הראשונים של רוחמה, הבתרונות, ומשם אלינו לנפחייה. יש קפה, תה ומים קרים.</p>
      </div>
      <div class="portrait" data-reveal><pic name="demo-forge-fire" alt="אמנון מדגים חישול מול אש הכור" sizes="(min-width:900px) 50vw, 100vw"></div>
    </div>
  </section>
  <section class="section section--iron" aria-labelledby="l-price">
    <div class="wrap split">
      <div data-reveal>
        <span class="eyebrow">פרטים ומחיר</span>
        <h2 id="l-price">שעה אחת, הרבה אש</h2>
        <p class="price-tag">600 ₪ <small>לקבוצה עד 20</small></p>
        <p class="muted">מעל 20 משתתפים: 30 ₪ לאדם.</p>
        <div class="btn-row"><a class="btn btn--wa" href="{wa('היי אמנון, אשמח לתאם הרצאה והדגמה לקבוצה')}">{WAICON}לתיאום הרצאה</a></div>
      </div>
      <dl class="facts" data-reveal>
        <div><dt>אורך</dt><dd>כשעה</dd></div>
        <div><dt>משתתפים</dt><dd>עד 40</dd></div>
        <div><dt>במקום</dt><dd>חניה בשפע, שירותים ופינת קפה</dd></div>
        <div><dt>כולל</dt><dd>הדגמה חיה ושיתוף הקהל</dd></div>
      </dl>
    </div>
  </section>
  <section class="section" aria-label="תמונות מהדגמות">
    <div class="wrap gallery-row" data-stamp>
      <pic name="demo-tool-wall" alt="קיר הכלים בנפחייה" sizes="(min-width:760px) 25vw, 50vw">
      <pic name="demo-interior" alt="פנים הנפחייה במבנה הוותיק" sizes="(min-width:760px) 25vw, 50vw">
      <pic name="demo-group" alt="קבוצת מבקרים בהדגמת נפחות" sizes="(min-width:760px) 25vw, 50vw">
      <pic name="process-forge" alt="ברזל מתחמם בכור הפחמים" sizes="(min-width:760px) 25vw, 50vw">
    </div>
  </section>
'''
page('/lectures/','הרצאה והדגמת נפחות לקבוצות | הברזליה, קיבוץ רוחמה',
 'הרצאה של כשעה על עולם הנפחות עם הדגמה חיה ושיתוף הקהל, במבנה היסטורי בקיבוץ רוחמה. עד 40 משתתפים, 600 ₪ לקבוצה עד 20.',
 'הרצאה והדגמה <span class="heat">לקבוצות מבקרים</span>','הרצאות והדגמות','שעה של סיפורים על נפחות, היסטוריה ואנשי המקום, עם עבודת נפח חיה מול העיניים. מתאים לקבוצות טיול, משפחות מורחבות וצוותים.',
 'demo-flame','הדגמת נפחות עם להבה גדולה מול קבוצת מבקרים',l_body,'הרצאות והדגמות',
 schema={"@context":"https://schema.org","@type":"Service","name":"הרצאה והדגמת נפחות לקבוצות","provider":{"@id":"https://habarzelia.com/#business"},"offers":{"@type":"Offer","price":"600","priceCurrency":"ILS","description":"לקבוצה עד 20 משתתפים; מעל 20: 30 ₪ לאדם"}})

# ---------- ABOUT ----------
a_body='''
  <section class="section" aria-labelledby="a-story">
    <div class="wrap split">
      <div class="portrait" data-reveal><pic name="amnon-early" alt="אמנון גרינשפן בנפחייה בתחילת דרכו" sizes="(min-width:900px) 50vw, 100vw"></div>
      <div data-reveal>
        <span class="eyebrow">מאז</span>
        <h2 id="a-story" class="heat">רגע אחד באוסטרליה</h2>
        <p>המפגש הראשון שלי עם עולם החישול היה בנפחייה קטנה באוסטרליה, בשנת 2000. הוקסמתי מהיכולת להפוך ברזל קשה וחזק לחומר רך שאפשר לעבד ולהפיח בו חיים. הברזל הלוהט, צליל הפטיש על הסדן והמהירות שבה החומר משנה צורה, הפנטו אותי. זה היה רגע מכונן ששינה את חיי, ומאז אני עוסק ומתעמק בנפחות.</p>
        <p>למדתי ממורים בעלי שם בארץ ובעולם, ביניהם ג'ון ווסט, אורי חופי, אמנון גולץ, שלמה אראל, ומאמן הברזל משה כץ, שממנו שאבתי השראה רבה.</p>
      </div>
    </div>
  </section>
  <section class="section section--iron" aria-labelledby="a-path">
    <div class="wrap split">
      <div data-reveal>
        <span class="eyebrow">הדרך</span>
        <h2 id="a-path">עדינות ודיוק, בחומר שלא מוותר</h2>
        <ol class="timeline">
          <li><h3>2000</h3><p>מפגש ראשון עם חישול, בנפחייה קטנה באוסטרליה.</p></li>
          <li><h3>שנות לימוד</h3><p>לימודים אצל נפחים ואמני ברזל בארץ ובעולם.</p></li>
          <li><h3>תחרויות בינלאומיות</h3><p>השתתפות בתחרויות בבריטניה ובאיטליה. אחת העבודות נבחרה לתצוגה במוזיאון המקומי באיטליה.</p></li>
          <li><h3>היום</h3><p>ניהול הברזליה בקיבוץ רוחמה: סדנאות, קורסים, הדגמות לקבוצות ועבודות אישיות.</p></li>
        </ol>
      </div>
      <div data-reveal>
        <blockquote>"סדנאות הנפחות מעוררות השראה ומגלות את קסמה של אומנות עתיקת יומין"<cite>אמנון גרינשפן</cite></blockquote>
        <p>לאורך השנים פיתחתי סגנון שמשלב עדינות ודיוק עם החוזק הבלתי מתפשר של הברזל. בסדנאות עובדים בקבוצות קטנות, באווירה אינטימית, עם עבודת צוות, הנאה והרבה הומור.</p>
        <a class="btn btn--ghost" href="/gallery/">לעבודות שלי</a>
      </div>
    </div>
  </section>
  <section class="section" aria-labelledby="a-craft">
    <div class="wrap">
      <div class="section-head" data-reveal>
        <span class="eyebrow">עולם הנפחות</span>
        <h2 id="a-craft" class="heat">אחת המלאכות העתיקות בעולם</h2>
        <p>ראשית הנפחות מוערכת בסביבות 1500 לפני הספירה, במזרח התיכון, עם התפתחות תקופת הברזל. הנפח הקלאסי מחמם ברזל קשה בכור פחמים עד שהוא מתרכך, ומעצב אותו בכלים הבסיסיים ביותר: פטיש, סדן וכמה כלי עזר.</p>
      </div>
    </div>
  </section>
'''
page('/about/','אמנון גרינשפן, נפח אומן | אודות הברזליה',
 'אמנון גרינשפן, נפח אומן עם יותר מ-20 שנות ניסיון בנפחות מסורתית ומודרנית. השתתף בתחרויות בבריטניה ובאיטליה ומנהל את הברזליה בקיבוץ רוחמה.',
 'אמנון גרינשפן, <span class="heat">נפח אומן</span>','אודות','"אני אוהב לתפוס רגעים מהטבע ולהפיח בהם חיים חדשים דרך מתכת ואש." יותר מ-20 שנה של נפחות מסורתית ומודרנית.',
 'amnon-forge','אמנון גרינשפן מחשל סלסול ברזל לוהט',a_body,'אודות',
 schema={"@context":"https://schema.org","@type":"ProfilePage","mainEntity":{"@type":"Person","@id":"https://habarzelia.com/#amnon","name":"אמנון גרינשפן","jobTitle":"נפח אומן","knowsAbout":["נפחות","חישול בברזל","אומנות ברזל"],"worksFor":{"@type":"LocalBusiness","name":"הברזליה","url":"https://habarzelia.com/"}}})

# ---------- GALLERY ----------
imgs=json.load(open('/home/user/habarzelia/src/images.json'))
works=[('work-heron','אנפה'),('work-bird-1','ציפור על רגל אחת'),('work-red-flower','פרח לוהט'),('work-horse','סוס'),('work-flower-anvil','פרח על הסדן'),('work-dragon','דרקון'),('work-birds-pair','זוג ציפורים'),('work-flowers','זר פרחים'),('work-gold-bird','ציפור זהב'),('work-bird-2','ציפור על סלע'),('work-owls','ינשופים'),('work-wine-leaf','מעמד יין עם עלה גפן'),('work-wall-tree','עץ קיר'),('work-balcony','מעקה מרפסת'),('work-railing','מעקה מדרגות'),('work-swan','ברבור'),('work-cat','חתול'),('work-scales','מאזניים'),('work-bird-perch','ציפור על ענף'),('work-branch','ענף'),('work-wall-art','פרחים בעציצים, קיר'),('work-fountain','מזרקה'),('work-cart','עגלה'),('work-bird-wood','ציפור גדולה'),('work-gate','מסגרת עם ענפים'),('work-hedgehogs','קיפודים')]
ws=[('ws-couple-1','זוג בסדנה'),('ws-group-1','קבוצה בסיום סדנה'),('course-1','תלמידה בקורס'),('ws-kids-1','סדנה משפחתית'),('course-3','חישול בקורס'),('ws-couple-2','זוג בסדנה'),('course-4','תלמיד בקורס'),('ws-group-2','קבוצת גיבוש'),('course-6','עבודה עם ברזל לוהט'),('ws-kids-2','ילדה מחשלת'),('course-8','תלמידה על הסדן'),('ws-group-3','קבוצה בנפחייה'),('course-10','חישול מול הכור'),('ws-couple-3','זוג עם סינרים'),('course-12','אמנון מדריך'),('ws-group-4','קבוצה גדולה'),('ws-friends','חברים בסדנה'),('sparks-student','ניצוצות'),('process-hot-anvil','ברזל לוהט על הסדן'),('process-hardy','ברזל לוהט בחור הסדן'),('ws-couple-4','זוג בנפחייה')]
def fig(name,cap,cat):
    m=imgs[name];big=1600 if m['w']>=1600 else (960 if m['w']>=960 else 480)
    return f'<figure data-cat="{cat}"><button type="button" data-full="/img/{name}-{big}.webp" data-caption="{cap}" aria-label="הגדלה: {cap}"><pic name="{name}" alt="{cap}, עבודת ברזל מחושל" sizes="(min-width:1000px) 33vw, 50vw"></button><figcaption>{cap}</figcaption></figure>' if cat=='works' else f'<figure data-cat="{cat}"><button type="button" data-full="/img/{name}-{big}.webp" data-caption="{cap}" aria-label="הגדלה: {cap}"><pic name="{name}" alt="{cap} בברזליה" sizes="(min-width:1000px) 33vw, 50vw"></button><figcaption>{cap}</figcaption></figure>'
allfigs=[]
for i in range(max(len(works),len(ws))):
    if i<len(works): allfigs.append(fig(*works[i],'works'))
    if i<len(ws): allfigs.append(fig(*ws[i],'workshops'))
g_body=f'''
  <section class="section" aria-label="גלריה">
    <div class="wrap">
      <div class="tabs" data-tabs role="group" aria-label="סינון הגלריה">
        <button type="button" data-filter="all" aria-pressed="true">הכול</button>
        <button type="button" data-filter="works" aria-pressed="false">עבודות של אמנון</button>
        <button type="button" data-filter="workshops" aria-pressed="false">מהסדנאות והקורסים</button>
      </div>
      <div class="masonry">
        {"".join(allfigs)}
      </div>
    </div>
  </section>
'''
page('/gallery/','גלריה: עבודות ברזל מחושל ותמונות מהסדנאות | הברזליה',
 'עבודות ברזל מחושל של הנפח אמנון גרינשפן: ציפורים, פרחים, מעקות ופסלים, לצד תמונות מסדנאות וקורסי הנפחות בברזליה.',
 'גלריה: <span class="heat">ברזל שקיבל חיים</span>','גלריה','עבודות אישיות של אמנון, ורגעים מהסדנאות והקורסים בנפחייה.',
 'sparks-closeup','ניצוצות עפים מחיתוך ברזל בנפחייה',g_body,'גלריה')

# ---------- THANKS / 404 ----------
page('/thanks/','תודה! | הברזליה','ההודעה התקבלה.', 'תודה, <span class="heat">ההודעה התקבלה</span>','נשלח','אחזור אליכם בהקדם. אם בוער לכם, אפשר גם לכתוב לי ישר בוואטסאפ.','process-hot-anvil','ברזל לוהט על הסדן',
 f'<section class="section"><div class="wrap btn-row"><a class="btn btn--wa" href="{WA}">{WAICON}לוואטסאפ</a><a class="btn btn--ghost" href="/">חזרה לדף הבית</a></div></section>','תודה',contact=False,extra_head='<meta name="robots" content="noindex">')
page('/404','העמוד לא נמצא | הברזליה','העמוד לא נמצא.','העמוד הזה <span class="heat">עוד בכור</span>','404','לא מצאנו את מה שחיפשתם. אולי אחד מאלה?','process-forge','ברזל בכור הפחמים',
 '<section class="section"><div class="wrap btn-row"><a class="btn" href="/workshops/">סדנאות</a><a class="btn btn--ghost" href="/course/">קורס נפחות</a><a class="btn btn--ghost" href="/">דף הבית</a></div></section>','404',contact=False,extra_head='<meta name="robots" content="noindex">')
