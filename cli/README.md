<div dir="rtl">

# Filmoth

**سایتت به‌زودی روی پرده‌ی سینما**

</div>

```
npx filmoth yoursite.com
```

![پنجره‌ی مرورگر با نوار آدرس. یه شاپرک پشمالو روش نشسته و توی پنجره یه فیلم معرفی پخش می‌شه.](https://raw.githubusercontent.com/amiralibg/filmoth/main/docs/page.webp)

<div dir="rtl">

شاپور یه شاپرک فیلم‌سازه. سایتت رو توی کروم کامپیوتر خودت باز می‌کنه و با فونت، رنگ و جمله‌های خود سایت یه فیلم معرفی می‌سازه. فیلم موسیقی داره، ۶۰ فریم در ثانیه‌ست و ساختنش دو سه دقیقه طول می‌کشه. رایگانه، ثبت‌نام نمی‌خواد و چیزی آپلود نمی‌شه.

به Node نسخه‌ی ۲۰ به بالا و گوگل کروم احتیاج داری. اگه ffmpeg داشته باشی ازش استفاده می‌کنه.

## اتاق تدوین

فیلم‌برداری که تموم شد، اتاق تدوین توی مرورگرت باز می‌شه. سبک، نوشته‌ها، ترتیب صحنه‌ها، رنگ‌ها و موسیقی رو عوض کن و آخرش یه فایل MP4 بگیر.

![اتاق تدوین. سبک‌ها یه طرف، فیلم وسط، صحنه‌ها پایین.](https://raw.githubusercontent.com/amiralibg/filmoth/main/docs/app.webp)

## چهار سبک

گیشه‌ای، آروم، کمیک و نیمه‌شب. هر چهارتا از یه فیلم‌برداری ساخته می‌شن.

![یه سایت توی چهار سبک](https://raw.githubusercontent.com/amiralibg/filmoth/main/docs/styles.webp)

## دستورها

فیلم می‌گیره و اتاق تدوین رو باز می‌کنه:

</div>

```
filmoth yoursite.com
```

<div dir="rtl">

سبک رو خودت انتخاب می‌کنی:

</div>

```
filmoth yoursite.com --style blockbuster
filmoth yoursite.com --style quiet
filmoth yoursite.com --style comic
filmoth yoursite.com --style midnight
filmoth yoursite.com --style all
```

<div dir="rtl">

بدون اتاق تدوین، یه‌راست فایل رو می‌سازه. دومی هر سه قاب افقی، عمودی و مربع رو می‌ده:

</div>

```
filmoth yoursite.com --quick
filmoth yoursite.com --quick --format all
```

<div dir="rtl">

از سایتی که هنوز منتشر نشده هم فیلم می‌گیره:

</div>

```
filmoth localhost:3000
```

<div dir="rtl">

بعد از ویرایش film.json دوباره فیلم رو می‌سازه:

</div>

```
filmoth render filmoth/yoursite.com
```

<div dir="rtl">

بقیه‌ی گزینه‌ها:

</div>

```
filmoth --help
```

<div dir="rtl">

## خوبه بدونی

- شاپور هیچ فرمی رو نمی‌فرسته. پیام کوکی رو می‌بنده، اسکرول می‌کنه، موس رو می‌بره روی دکمه‌ی اصلی و شاید توی جست‌وجو یه چیزی بنویسه.
- آهنگ هر سایت از صفر ساخته می‌شه و هیچ صدای آماده‌ای توش نیست که مجوز بخواد.
- نوشته‌ها با فونت سایت خودته. ببین مجوز فونتت ویدیو رو هم شامل می‌شه یا نه.
- از صفحه‌هایی که لاگین می‌خوان و سایت‌هایی که ربات‌ها رو راه نمی‌دن نمی‌تونه فیلم بگیره. صفحه‌ی بدون تیتر و عکس هم فیلم جالبی نمی‌شه.
- آخر فیلم ریز می‌نویسه با filmoth ساخته شده. با گزینه‌ی `--no-credit` پاک می‌شه.
- روی مک امتحان شده. روی ویندوز و لینوکس هم باید کار کنه، ولی هنوز کسی امتحانش نکرده.
- اگه نوشته‌های فارسی توی ترمینالت برعکس بود، اینجوری بزن:

</div>

```
FILMOTH_RTL=terminal npx filmoth yoursite.com
```

<div dir="rtl">

توی PowerShell اول این رو بزن:

</div>

```
$env:FILMOTH_RTL="terminal"
```

<div dir="rtl">

کد و گزارش مشکل: [github.com/amiralibg/filmoth](https://github.com/amiralibg/filmoth)

مجوز MIT

</div>
