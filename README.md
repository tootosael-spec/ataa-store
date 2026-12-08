# متجر التبرعات التجريبي — جمعية النسيم

واجهة عربية RTL ومتجاوبة للجوال، مرتبطة بمشروع Supabase مستقل `ataa-store`.

## الملفات
- `index.html`: واجهة المتجر.
- `manifest.webmanifest` و`sw.js`: دعم التثبيت والعمل كـ PWA.
- `supabase/functions/submit-store-order/index.ts`: واجهة خلفية تتحقق من الطلب وتحفظه في `public.store_orders`.

## الإعداد
- مشروع Supabase: `ljhwmglinmgtfdwgyeky`
- رابط API: `https://ljhwmglinmgtfdwgyeky.supabase.co`
- لا تضع مفتاح secret أو service_role في ملفات المتصفح.
- الدفع تجريبي فقط ولا توجد بوابة دفع.

## النشر
فعّل GitHub Pages من Settings → Pages → Deploy from a branch → main → /(root).
