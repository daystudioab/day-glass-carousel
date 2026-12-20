# DAY Glass Carousel

En diagonal WebGL-karusell för Elementor. Korten glider i steg längs en diagonal och smetas ut till en glasflare med färgsplittring när de lämnar och kommer tillbaka in i bild. Den är byggd för heron på studioday.se.

## Installation

1. Ladda ner zip-filen (eller klona repot) och installera den under **Tillägg → Lägg till nytt → Ladda upp tillägg**.
2. Aktivera **DAY Glass Carousel**. Elementor måste vara aktivt.
3. Dra in widgeten **DAY Glass Carousel** i Elementor.

För en hero kant till kant: lägg widgeten i en container med **full bredd** och 0 i padding och marginal. Om det inte går finns reglaget **Scen → Kant till kant**, som bryter ut ur en boxad container.

## Kort

Varje kort i listan har:

- **Typ:** Bild, Video, Textkort eller Platshållare
- **Storlek:** Liten, Mellan eller Stor
- **Format:** 2:3, 3:4, 4:5, 1:1, 4:3, 3:2 eller 16:9

Bilder och video beskärs automatiskt till kortets format, som `object-fit: cover`. Är listan för kort för att fylla diagonalen upprepas korten.

### Video

- MP4 (H.264), ljudlös, 5–10 sekunder, helst 720p och under 3 MB.
- Lägg filen i mediebiblioteket. Video från en annan domän måste tillåta CORS för att fungera som textur.
- Ange alltid en stillbild (poster). Den visas innan videon laddat, i mobilen för videor över gränsen och vid minskad rörelse.
- Bara de videor som syns och ligger närmast mitten spelas: högst 3 på dator och 1 i mobil som standard (ställs under **Video**). Resten pausas, och allt pausas när heron är utanför skärmen.

### Bilder

Bilder hämtas i storleken 1536 px från mediebiblioteket och skalas ner till kortets storlek i webbläsaren. Ladda upp bilder på minst 1200 px på längsta sidan.

## Inställningar

| Sektion | Vad den styr |
|---|---|
| Hörntexter | Fem positioner. En e-postadress blir automatiskt en mailto-länk. Typsnitt och färg ställer du under Stil. |
| Glas | Glasstyrka, flarelängd och färgdis (0–2). |
| Rörelse | Spela/pausa, stegvis eller jämnt flöde, hastighet. |
| Layout | Kortstorlek, avstånd (negativt ger överlapp), lutning och förstoring vid kanterna, spridning. |
| Scen | Höjd per enhet (100 vh dator, 90 vh surfplatta, 85 vh mobil), bakgrund, golvskugga, hörnradie, kant till kant, typsnitt i textkort. |
| Video | Max antal samtidiga videor på dator och i mobil. |

## Reservlägen

- **Minskad rörelse** (inställning i operativsystemet): en stillastående komposition utan glas, och videor visar sin stillbild.
- **Ingen WebGL:** samma stillastående komposition med vanlig HTML.
- **Skärmläsare och sökmotorer** läser en dold lista med alla kort och alt-texter. Själva canvasen är dold för dem.

## Prestanda

- Upplösningen begränsas (högst 1,75x på dator och 1,5x i mobil, och högst cirka 4 megapixel totalt).
- Glaseffekten räknas bara ut nära kanterna. Mitten kostar nästan ingenting.
- Animationen stannar när heron inte syns eller när fliken ligger i bakgrunden.

## Filer

```
day-glass-carousel.php           Pluginets huvudfil
includes/class-dgc-widget.php    Elementor-widgeten
assets/js/day-glass-carousel.js  WebGL-karusellen (inga beroenden)
assets/css/day-glass-carousel.css
demo/index.html                  Fristående demo med testmedia
```

Demon kör du lokalt med till exempel `python3 -m http.server` i repots rot. Öppna sedan `http://localhost:8000/demo/`.

---

DAY Studio AB · [studioday.se](https://studioday.se)
