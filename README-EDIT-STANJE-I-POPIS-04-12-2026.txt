PILI CENTRALNI MAGACIN — EDIT STANJA + POPIS SA SLIKAMA I ISTORIJOM
04.12.2026.

1) STANJE
- Na svakom artiklu postoji dugme EDIT.
- EDIT otvara na jednom mestu:
  * šifru
  * naziv
  * barkod
  * JM
  * maloprodajnu cenu
  * komada u transportnoj kutiji
  * promenu slike
  * ulaz u podešavanje zoom/pozicije slike
- Provera sprečava duplu šifru ili dupli barkod.

2) POPIS
- Svaka stavka u popisu prikazuje sliku artikla.
- Vidi se naziv, šifra, barkod, sistemsko stanje i veliko polje za fizički popis.
- ZAVRŠI POPIS postavlja unesene količine kao stvarno stanje tog trenutka.

3) LOGIKA STANJA POSLE POPISA
- Poslednji završeni popis je nova početna tačka za svaki artikal.
- Dalje stanje = POSLEDNJI POPIS + kasniji ULAZI - kasniji PROKNJIŽENI IZLAZI.
- Stari ulazi/izlazi pre popisa više ne mogu da pregaze popis.

4) ISTORIJA POPISA
- U jezičku POPIS ROBE postoji PRETHODNI POPISI.
- Pamti datum/vreme, ko je radio popis i sve količine po artiklima.
- Svaki prethodni popis može da se otvori i pregleda.

SQL:
- Nije potreban novi SQL ako trenutni Popis već radi, jer koristi postojeću cm_inventory_history tabelu.

Deploy:
npm install
npm run build
git add .
git commit -m "Edit stanja i popis sa slikama i istorijom"
git push
