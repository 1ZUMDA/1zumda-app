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

Backend, haqiqiy bank integratsiyasi, kirish (login/PIN), maqsadli seyf, oila ko'rinishi, eslatmalar, kategoriyalar va diagrammalar.
