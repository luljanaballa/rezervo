# Rezervo – nga mesazhi në rezervim

**Aplikacioni live:** https://luljanaballa.github.io/rezervo/

Rezervo i ndihmon shtëpitë e vogla me qira dhe hotelet familjare t'u përgjigjen kërkesave që vijnë në **WhatsApp**, Instagram, në telefon ose me e-mail. Pronari ngjit mesazhin e klientit; Rezervo lexon datat dhe numrin e personave, kontrollon kalendarin dhe shkruan përgjigjen **në gjuhën e klientit** – me çmimin, ose me datat e lira më të afërta nëse dhoma është e zënë. Me një klik rezervimi ruhet dhe netët bllokohen.

## Problemi

Në Shqipëri, shumica e pronarëve të vegjël i marrin rezervimet nga katër vende njëherësh: Booking.com, Airbnb, WhatsApp dhe telefoni. Channel manager-ët mbajnë në rregull Booking.com dhe Airbnb, por WhatsApp-in e injorojnë – dhe pikërisht aty shkruajnë fillimisht shumë klientë shqiptarë dhe ata që kthehen çdo vit. Një rezervim i lënë në chat nuk arrin kurrë te kalendari i Booking.com, dhe në gusht kjo do të thotë **mbirezervim**, klientë të zemëruar dhe vlerësime të këqija.

Këtë e pashë çdo verë duke punuar në recepsionet e hoteleve në bregdetin e Durrësit, ndaj ndërtova mjetin që doja të kisha atje.

## Çfarë bën

- **Lexon mesazhin:** datat (`12-15 korrik`, `nga 12 deri më 15 korrik`, `dal 5 al 9 giugno`, `July 20-24`, `vom 12. bis 19. Juli`, `12/07 - 15/07`, `3 netë nga 2 gushti`, `sonte`…), personat (`2 të rritur dhe 2 fëmijë`, `jemi 3`) dhe gjuhën – shqip, anglisht, italisht, gjermanisht.
- **Kontrollon disponueshmërinë:** gjen dhomën më të lirë që i nxë të gjithë; një klient mund të mbërrijë ditën që tjetri largohet.
- **Shkruan përgjigjen** në gjuhën e klientit, me çmimin për natë dhe totalin – ose dy datat e lira më të afërta me të njëjtin numër netësh. Nëse mungon diçka, e pyet klientin.
- **Ruan rezervimin** dhe e hap përgjigjen direkt në WhatsApp.
- **Sinkronizohet me Booking.com dhe Airbnb** përmes skedarëve `.ics` (importim dhe eksportim) dhe paralajmëron kur një rezervim i importuar përplaset me një nga WhatsApp.

Gjithçka punon në shfletues dhe ruhet vetëm në pajisje: pa llogari, pa server, falas, edhe pa internet.

## Si ta nisësh

```bash
npm test          # 22 teste kalojnë
npm start         # hap docs/ në http://localhost:3000
```

## Kufizimet dhe hapat e ardhshëm

- Skedarët `.ics` ngarkohen me dorë. Për sinkronizim automatik duhet një server i vogël – ky është hapi i radhës.
- Booking.com dhe Airbnb i rifreskojnë kalendarët `.ics` çdo disa orë, ndaj një përplasje në minutën e fundit është ende e mundur.
- Lexuesi kupton mënyrat më të zakonshme të shkrimit të datave në katër gjuhë, jo çdo formulim.

## Autore

Luljana Balla – studente master në Teknologji të Informacionit Kuantik, Universiteti "Aleksandër Moisiu", Durrës
