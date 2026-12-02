# 1ZUMDA (MVP)

Chet elda ishlovchilar uchun: oylik bir marta kiritiladi va oila, ota-ona, shaxsiy xarajat va seyfga taqsimlanadi. "Uyim" bo'limida kommunal to'lovlar va soliqlar (qarz bo'lsa qizil ogohlantirish).

**Demo:** bank, kurslar va komissiya soxta. Haqiqiy pul o'tkazilmaydi.

## Ishga tushirish

Node 22.13+ kerak.

```bash
nvm use
npm install
npx expo start
```

Telefonda Expo Go (SDK 58) ni oching va QR kodni skanerlang. Telefon va kompyuter bitta Wi-Fi tarmog'ida bo'lishi kerak, aks holda `npx expo start --tunnel`.

## Tekshirish

```bash
npm test
npm run typecheck
```

## Tuzilma

- `src/app/`: ekranlar (Expo Router)
- `src/domain/`: taqsimot, komissiya va tahlil hisobi
- `src/services/`: soxta bank va kurslar
- `src/store/`: qurilmada saqlanadigan holat
- `src/i18n/`: uz, ru, en

## Hali yo'q

Haqiqiy bank integratsiyasi, login, oila ko'rinishi va eslatmalar.

## PIN kod

Ilova fonga o'tganda va qayta ochilganda 4 xonali PIN so'raladi. Standart PIN: `0000`, Sozlamalar > Xavfsizlik bo'limida o'zgartiriladi. PIN tuzlangan SHA-256 ko'rinishida `expo-secure-store` da saqlanadi. 5 ta xatodan keyin 30 soniya kutiladi.

## Moliyaviy maslahatchi (AI)

Bosh sahifadagi "Maslahat" tugmasi. Ilova serverga faqat jamlangan raqamlarni yuboradi (karta raqami, ism, litsevoy hisob yuborilmaydi), server Claude'ni chaqiradi. Claude kaliti faqat serverda.

```bash
cd server && npm install
ANTHROPIC_API_KEY=sk-ant-... npm start      # http://localhost:8787
adb reverse tcp:8787 tcp:8787                 # USB orqali telefon uchun
```

Muhit o'zgaruvchilari: `MODEL` (standart `claude-opus-5-5`), `APP_KEY` (bo'lsa ilova `EXPO_PUBLIC_ADVISOR_KEY` bilan yuboradi), `FALLBACK=off`, `PORT`. Ilovada manzil: `EXPO_PUBLIC_ADVISOR_URL`. Serverni `144.91.79.203` ga joylash alohida, ruxsatdan keyin; u yerda HTTPS (nginx) kerak.
