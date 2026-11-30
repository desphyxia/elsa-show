// Slottets adventskalender 2026: one window a day, 1–24 December. Each day has a short message from someone at the
// castle (read aloud by a grown-up) and a pyssel (a craft, an experiment, baking or a game) to do together.
// The frame story: the castle is being decorated for Christmas, and princess Elsa needs a "julhjälpare".
// The Sunday windows (6, 13, 20) and julafton (24) have a short episode. Printables: `npx tsx tools/advent.ts`.
// Rules for the content: about 4 years old, 15–20 minutes on weekdays and longer at weekends, nothing a grown-up
// can't do from what's at home or in an ordinary shop, and it stays calm and safe.

/** A picture drawn behind the window on the poster (and in the day's header). */
export type WindowPic =
  | { face: 'elsa' | 'anna' | 'olof' | 'kristoffer' | 'sven' | 'mamma' | 'pappa' }
  | { icon: IconId };

export type IconId =
  | 'snowflake' | 'ice' | 'star' | 'clock' | 'pinecone' | 'carrot' | 'lantern' | 'gift' | 'gingerbread'
  | 'lussekatt' | 'cabin' | 'candycane' | 'cards' | 'letter' | 'crown' | 'salt';

export type TemplateId =
  | 'portrait' | 'snowflakes' | 'icewatch' | 'cookies' | 'clock' | 'card' | 'myday' | 'star' | 'crown' | 'olof'
  | 'letters' | 'tags' | 'storycards' | 'swabflake' | 'chain' | 'patterns' | 'diploma';

export type Speaker = 'elsa' | 'anna' | 'olof' | 'kristoffer' | 'sven' | 'mamma' | 'pappa';

export interface AdventDay {
  n: number;
  /** Who the day's message is from (drawn beside it). */
  from: Speaker;
  /** The message, read aloud. Swedish, short sentences. */
  message: string;
  pyssel: {
    title: string;
    minutes: number;
    need: string[];
    /** For the grown-up, in order. */
    steps: string[];
  };
  /** One question to talk about while doing it. */
  talk: string;
  /** What it trains, in plain words (shown small, for the grown-up). */
  learn: string;
  /** Something to get ready for tomorrow (shown at the bottom). */
  prep?: string;
  /** A short episode belongs to this day. */
  episode?: string;
  templates?: TemplateId[];
  window: WindowPic;
}

export const YEAR = 2026;

export const DAYS: AdventDay[] = [
  {
    n: 1,
    from: 'elsa',
    message:
      'Hej Elsa! Det är jag, Elsa på slottet. Vi heter ju samma sak! Nu ska vi pynta slottet till jul, och jag behöver en julhjälpare. Vill du bli det? Rita dig själv, så hänger vi upp dig i Porträttgalleriet!',
    pyssel: {
      title: 'Ett porträtt till slottet',
      minutes: 15,
      need: ['färgpennor eller kritor'],
      steps: [
        'Leta reda på lucka 1 på kalendern och öppna den. Vem är det där inne?',
        'Elsa ritar sig själv i ramen. Prata om allt som hör till: huvud, hår, ögon, armar, ben och fötter.',
        'Skriv hennes namn på skylten, eller låt henne spåra de prickiga bokstäverna.',
        'Spara porträttet, för det ska till slottet! Ta gärna ett foto av det.',
      ],
    },
    talk: 'Hur ser du ut? Vilken färg har ditt hår, dina ögon och dina kläder idag?',
    learn: 'Att rita en människa, sitt eget namn',
    templates: ['portrait'],
    window: { face: 'elsa' },
  },
  {
    n: 2,
    from: 'olof',
    message:
      'Hej! Det är Olof. Jag älskar snöflingor! Men inne i slottet snöar det ju inte. Kan du göra snöflingor till fönstren i Stora salen?',
    pyssel: {
      title: 'Snöflingor till Stora salen',
      minutes: 20,
      need: ['mallen', 'en barnsax', 'tejp'],
      steps: [
        'Klipp ut en cirkel ur mallen.',
        'Vik cirkeln på mitten. Vik den sedan i tre delar, som en tårtbit (följ de streckade linjerna).',
        'Elsa klipper små hack och bågar längs kanterna. Klipp aldrig av hela vikningen!',
        'Veckla upp, titta, och tejpa upp snöflingan i ett fönster.',
      ],
    },
    talk: 'Räkna snöflingans armar. Ser båda sidorna av en arm likadana ut?',
    learn: 'Symmetri, att klippa med sax, att räkna till sex',
    templates: ['snowflakes'],
    window: { icon: 'snowflake' },
  },
  {
    n: 3,
    from: 'elsa',
    message:
      'Visste du att du också kan göra is? Det är inte ens magi, det är bara kyla! Ställ vatten i frysen i kväll, så får vi se vad som har hänt i morgon.',
    pyssel: {
      title: 'Is utan magi',
      minutes: 15,
      need: ['en muffinsform eller små skålar', 'vatten', 'snöre', 'lingon, granris eller apelsinskivor'],
      steps: [
        'Lägg något fint i varje fack: bär, en liten granskvist eller en apelsinskiva.',
        'Fyll med vatten. Lägg ner en snörögla i varje fack så att den sticker upp.',
        'Ställ in i frysen, eller ut om det är minusgrader.',
        'Fråga innan läggdags: vad tror du händer med vattnet i natt?',
      ],
    },
    talk: 'Vad tror du händer med vattnet i frysen? Varför?',
    learn: 'Vatten blir is när det är kallt. Att gissa först och titta efter sedan.',
    window: { icon: 'ice' },
  },
  {
    n: 4,
    from: 'kristoffer',
    message:
      'Hej, Kristoffer här. Jag jobbar med is varje dag, och din is ser riktigt fin ut! Häng upp den i ett träd, så glittrar den. Titta på den varje dag. Smälter den?',
    pyssel: {
      title: 'Isprydnader i trädet',
      minutes: 15,
      need: ['isen från i går', 'ljummet vatten'],
      steps: [
        'Ta ut formen ur frysen. Doppa undersidan i ljummet vatten, så lossnar isen.',
        'Titta och känn: är isen kall, hal, hård? Kan du se vad som finns inuti?',
        'Häng upp isprydnaderna i ett träd eller på balkongen.',
        'Rita isen i rutan för idag på mallen. Titta igen i morgon och på söndag, och rita den igen.',
      ],
    },
    talk: 'Var smälter isen fortast, inne eller ute? Varför?',
    learn: 'Is smälter när det blir varmt. Att titta efter och jämföra.',
    templates: ['icewatch'],
    window: { face: 'kristoffer' },
  },
  {
    n: 5,
    from: 'anna',
    message:
      'Hej, det är Anna! Det luktar pepparkakor i hela slottet. Kokerskan säger att man får baka hur många man vill. Hur många bakar du? Jag räknade till hundra … tror jag.',
    pyssel: {
      title: 'Pepparkaksbak',
      minutes: 45,
      need: ['pepparkaksdeg (färdig eller egen)', 'mjöl och kavel', 'pepparkaksformar', 'bakplåtspapper'],
      steps: [
        'Kavla ut degen tunt på lite mjöl.',
        'Elsa tar ut figurer. Tips: ett hjärta upp och ner blir ett renansikte, precis som Sven!',
        'Grädda enligt paketet.',
        'Räkna kakorna. Färglägg en pepparkaka på räknearket för varje kaka ni bakade.',
      ],
    },
    talk: 'Vilka former tog du ut? Hur många stjärnor blev det? Och hur många hjärtan?',
    learn: 'Att räkna, former',
    templates: ['cookies'],
    window: { icon: 'gingerbread' },
  },
  {
    n: 6,
    from: 'olof',
    episode: 'Olof kan inte vänta',
    message:
      'Är det jul nu? Nu då? NU? Elsa säger att Klocktornet på torget vet hur lång tid det är kvar. Men jag kan inte läsa klockan … Kan du?',
    pyssel: {
      title: 'En egen klocka',
      minutes: 30,
      need: ['mallen, gärna på tjockt papper', 'en papptallrik eller kartong', 'lim och sax', 'en splint eller en piprensare'],
      steps: [
        'Andra advent: tänd två ljus och räkna dem. Titta på dagens avsnitt tillsammans.',
        'Klipp ut urtavlan och visarna. Limma urtavlan på tallriken eller kartongen.',
        'Gör ett litet hål i mitten och fäst visarna med splinten (eller en piprensare som viks bakom).',
        'Den korta röda visaren visar timmen. Vrid den till sju: då äter vi frukost. Och till sju igen på kvällen: godnatt!',
      ],
    },
    talk: 'Vad är klockan när du vaknar? När du äter mellanmål? När du ska sova?',
    learn: 'Siffrorna 1–12, den korta visaren visar hela timmar',
    templates: ['clock'],
    window: { icon: 'clock' },
  },
  {
    n: 7,
    from: 'sven',
    message:
      'Sven har hittat kottar i skogen. Massor! Han tycker att de ser frusna ut och borde få lite snö på sig. Sven säger: ”Mmmff!” Det betyder ja.',
    pyssel: {
      title: 'Snöiga kottar',
      minutes: 20,
      need: ['kottar (plocka på vägen hem)', 'vit färg och en pensel'],
      steps: [
        'Plocka kottar på vägen hem eller på en promenad.',
        'Lägg dem på rad, från den minsta till den största.',
        'Måla topparna på fjällen vita, som snö.',
        'Låt dem torka och lägg dem i en skål på bordet.',
      ],
    },
    talk: 'Vilken kotte är störst? Vilken är minst? Hur många hittade du?',
    learn: 'Naturen, att sortera efter storlek, att räkna',
    window: { icon: 'pinecone' },
  },
  {
    n: 8,
    from: 'mamma',
    message:
      'Hej, min vän. Det är drottningen, Elsas och Annas mamma. På slottet skickar vi julkort till alla vi tycker om. Vem vill du skicka ett julkort till?',
    pyssel: {
      title: 'Julkort med stjärnor',
      minutes: 30,
      need: ['en potatis', 'färg (gärna röd eller guld)', 'kartong eller tjockt papper', 'lim och sax'],
      steps: [
        'Den vuxna skär en potatis på mitten och skär fram en stjärna i snittytan.',
        'Vik kartongen till ett kort. Elsa doppar stjärnan i färg och stämplar på framsidan.',
        'Klipp ut en insida ur mallen. Elsa spårar GOD JUL och sitt namn, och limmar in den.',
        'Bestäm tillsammans vem kortet ska till, och lämna eller posta det.',
      ],
    },
    talk: 'Vilka bokstäver finns i ditt namn? Vem blir glad av ett kort från dig?',
    learn: 'Bokstäverna i sitt namn, att ge',
    templates: ['card'],
    window: { face: 'mamma' },
  },
  {
    n: 9,
    from: 'pappa',
    message:
      'Hej! Det är kungen. Jag har ett stort schema, men det viktigaste vet alla: morgon, dag, kväll och natt. Vad gör du på morgonen? Och på natten? Snarkar du som jag?',
    pyssel: {
      title: 'Min dag',
      minutes: 20,
      need: ['mallen', 'färgpennor'],
      steps: [
        'Titta på de fyra rutorna: samma slott på morgonen, dagen, kvällen och natten. Vad är skillnaden?',
        'Elsa ritar sig själv i varje ruta. Vad gör hon då?',
        'Prata om ordningen: vad kommer först, och vad kommer sedan?',
        'Häng upp arket på kylskåpet.',
      ],
    },
    talk: 'Vad kommer efter morgonen? Vad gör du på kvällen innan du sover?',
    learn: 'Dygnets delar i rätt ordning, det första steget mot klockan',
    templates: ['myday'],
    window: { face: 'pappa' },
  },
  {
    n: 10,
    from: 'elsa',
    message:
      'I Stjärntornet har vi ett teleskop, och till jul ska det sitta en stor stjärna högst upp. Kan du göra den? Och psst: i kväll ska du ställa en låda vatten i frysen. Det är till en hemlighet i morgon!',
    pyssel: {
      title: 'Stjärntornets stjärna',
      minutes: 20,
      need: ['mallen, gärna på tjockt papper', 'färgpennor, glitter eller klistermärken', 'sax och snöre'],
      steps: [
        'Elsa färglägger och dekorerar stjärnan.',
        'Räkna uddarna tillsammans.',
        'Klipp ut den, gör ett hål och häng upp den med ett snöre. Ta gärna ett foto av den till slottet.',
        'Innan läggdags: fyll en plastlåda (en glassbytta) med vatten och ställ in den i frysen.',
      ],
    },
    talk: 'Hur många uddar har stjärnan? Var har du sett stjärnor?',
    learn: 'Formen stjärna, att räkna till fem',
    prep: 'Lådan med vatten ska stå i frysen till i morgon.',
    templates: ['star'],
    window: { icon: 'star' },
  },
  {
    n: 11,
    from: 'olof',
    message:
      'Elsa säger att salt gör något konstigt med is. Det knastrar! Jag vågar inte prova själv, för jag är ju gjord av snö. Kan du prova åt mig?',
    pyssel: {
      title: 'Salt på is',
      minutes: 30,
      need: ['islådan från i går', 'salt', 'vattenfärg eller karamellfärg i lite vatten', 'en bricka eller ugnsform', 'en sked eller pipett'],
      steps: [
        'Stjälp ut isen på en bricka. Doppa lådan i ljummet vatten om isen sitter fast.',
        'Elsa strör salt på isen. Lyssna: knastrar det? Titta: blir det gropar och sprickor?',
        'Droppa färg på isen. Färgen kryper in i gångarna som saltet har gjort.',
        'Tvätta händerna efteråt, för salt svider i små sår.',
      ],
    },
    talk: 'Vad hände där saltet hamnade? Varför saltar man vägarna på vintern?',
    learn: 'Salt får is att smälta. Att experimentera.',
    window: { icon: 'salt' },
  },
  {
    n: 12,
    from: 'anna',
    message:
      'I morgon är det Lucia! Då måste det finnas lussekatter. Kan du forma degen som ett S? Som en katt som har somnat i en boll.',
    pyssel: {
      title: 'Lussekatter',
      minutes: 60,
      need: ['lussekattsdeg (eget recept eller köpt)', 'russin', 'ett ägg att pensla med', 'bakplåtspapper'],
      steps: [
        'Den vuxna gör degen.',
        'Elsa rullar korvar och formar dem som ett S. Båda ändarna rullas in.',
        'Ett russin i varje snurra, alltså två på varje bulle. Räkna: två, fyra, sex …',
        'Pensla med ägg och grädda. Spara några till luciatåget i morgon!',
      ],
    },
    talk: 'Hur många russin behövs till tre bullar, om varje bulle har två?',
    learn: 'Formen S, att räkna två och två',
    window: { icon: 'lussekatt' },
  },
  {
    n: 13,
    from: 'elsa',
    episode: 'Lucia på slottet',
    message:
      'God morgon! Idag är det Lucia. På slottet går vi luciatåg medan det fortfarande är mörkt ute, och vi sjunger tills ljuset kommer. Gör en krona och gå luciatåg hemma!',
    pyssel: {
      title: 'Luciakrona',
      minutes: 30,
      need: ['mallen', 'färgpennor', 'sax och tejp', 'ett batteriljus'],
      steps: [
        'Tredje advent: tänd tre ljus och räkna dem.',
        'Elsa färglägger ljusen på kronan. Klipp ut remsorna och tejpa ihop dem så att kronan passar runt huvudet.',
        'Gå luciatåg genom hemmet med batteriljus och sjung ”Sankta Lucia”. Bjud på lussekatter!',
        'Titta på dagens avsnitt tillsammans.',
      ],
    },
    talk: 'Varför tänder vi ljus när det är mörkt ute?',
    learn: 'Lucia, en svensk tradition, och sånger att kunna',
    templates: ['crown'],
    window: { icon: 'crown' },
  },
  {
    n: 14,
    from: 'olof',
    message:
      'Kommer du ihåg när min näsa försvann? Nu får du sätta dit den! Men det finns ett knep: man måste blunda. Hihi!',
    pyssel: {
      title: 'Sätt näsan på Olof',
      minutes: 20,
      need: ['mallen', 'tejp eller häftmassa', 'en halsduk att ha för ögonen'],
      steps: [
        'Tejpa upp Olof på en vägg eller en dörr, i Elsas höjd.',
        'Klipp ut morötterna och skriv ett namn på varje.',
        'Den som är på tur blundar, snurrar ett varv och försöker sätta näsan på rätt ställe.',
        'De andra hjälper till med ord: upp, ner, lite till vänster, höger!',
      ],
    },
    talk: 'Var hamnade näsan? Ovanför ögonen? Under munnen? Bredvid?',
    learn: 'Lägesord: upp, ner, vänster, höger, ovanför, under',
    templates: ['olof'],
    window: { icon: 'carrot' },
  },
  {
    n: 15,
    from: 'elsa',
    message:
      'Med min magi kan jag skriva med frost. Det kan du också! Skriv ditt namn i snön, i salt eller på en kall fönsterruta.',
    pyssel: {
      title: 'Skriv i snön',
      minutes: 15,
      need: ['en bricka med ett tunt lager salt eller mjöl (eller riktig snö)', 'mallen'],
      steps: [
        'Fyll en bricka med ett tunt lager salt eller mjöl, eller gå ut i snön.',
        'Titta på bokstäverna på mallen. Elsa följer dem med fingret, från pricken.',
        'Sedan skriver hon dem i ”snön”. Skaka brickan, så blir den slät igen!',
        'Extra: andas på en kall fönsterruta och skriv med fingret, som frost.',
      ],
    },
    talk: 'Vilken bokstav börjar ditt namn på? Vem mer har ett namn som börjar på E?',
    learn: 'Bokstäverna i sitt namn',
    templates: ['letters'],
    window: { icon: 'letter' },
  },
  {
    n: 16,
    from: 'kristoffer',
    message:
      'Sven vill ge alla en julklapp. Problemet är att han har hovar. Han försökte slå in ett paket, och nu sitter han fast i tejpen. Kan du hjälpa honom?',
    pyssel: {
      title: 'Julklappar att slå in',
      minutes: 20,
      need: ['en liten sak eller en teckning att ge bort', 'en liten kartong', 'omslagspapper, tejp och snöre', 'mallen (paketlappar)'],
      steps: [
        'Bestäm tillsammans vem julklappen ska till.',
        'Lägg saken i kartongen. Mät pappret: räcker det hela vägen runt?',
        'Elsa river tejpbitar och hjälper till att vika och tejpa.',
        'Färglägg en paketlapp, skriv TILL och FRÅN och knyt fast den.',
      ],
    },
    talk: 'Vem blir glad av din julklapp? Vad tror du att den personen önskar sig?',
    learn: 'Finmotorik, att tänka på andra',
    templates: ['tags'],
    window: { icon: 'gift' },
  },
  {
    n: 17,
    from: 'anna',
    message:
      'Jag älskar äventyr! Här är sagokort från slottet. Dra tre kort, ett av varje färg, och hitta på en saga. Vem är med? Var är de? Och vad händer?',
    pyssel: {
      title: 'Sagokorten',
      minutes: 25,
      need: ['mallen, gärna på tjockt papper', 'en sax'],
      steps: [
        'Klipp ut korten och lägg dem i tre högar: Vem? (rosa), Var? (gröna) och Vad? (gula).',
        'Elsa drar ett kort ur varje hög.',
        'Berätta en saga tillsammans. Hur börjar den, vad händer, och hur slutar den?',
        'Skriv ner sagan. Den kan bli ett riktigt avsnitt!',
      ],
    },
    talk: 'Vad händer sedan? Hur känner sig figuren? Hur löser de det?',
    learn: 'Att berätta med början, mitten och slut. Fantasi.',
    templates: ['storycards'],
    window: { icon: 'cards' },
  },
  {
    n: 18,
    from: 'elsa',
    message:
      'Har du tittat noga på en snöflinga? Alla snöflingor har sex armar. Varenda en! Kan du bygga en egen? Och om det snöar: fånga en på vanten och titta.',
    pyssel: {
      title: 'Snöflinga av tops',
      minutes: 20,
      need: ['bomullspinnar (tops)', 'lim', 'mallen eller mörkt papper'],
      steps: [
        'Räkna fram sex tops till varje snöflinga.',
        'Limma dem på linjerna så att de möts i mitten.',
        'Den vuxna klipper några tops på mitten: de blir små grenar på armarna.',
        'Snöar det? Fånga snöflingor på en mörk vante och titta med förstoringsglas.',
      ],
    },
    talk: 'Hur många armar har snöflingan? Tror du att två snöflingor kan vara likadana?',
    learn: 'Att räkna till sex, mönster i naturen',
    prep: 'Ingen snö ute? Fyll en hink med vatten, ställ en mindre burk med vatten i mitten och frys den i natt, till islyktan i morgon.',
    templates: ['swabflake'],
    window: { icon: 'snowflake' },
  },
  {
    n: 19,
    from: 'pappa',
    message:
      'På slottets borggård tänder vi ljus i snön när det blir mörkt. Det blir så vackert! Ikväll får du bygga en egen lykta.',
    pyssel: {
      title: 'En lykta i snön',
      minutes: 45,
      need: ['snö (eller isen från hinken)', 'ett värmeljus eller ett batteriljus', 'tändstickor (för den vuxna)'],
      steps: [
        'Rulla snöbollar: stora först, sedan mindre och mindre.',
        'Bygg en ring av de stora bollarna och lägg de mindre ovanpå, som en pyramid. Lämna ett hål i toppen.',
        'När det är mörkt tänder den vuxna ljuset inuti.',
        'Ingen snö? Ta ut isen ur hinken och burken. Nu har du en islykta att ställa ljuset i.',
      ],
    },
    talk: 'Vilken boll är störst? Varför syns ljuset bättre när det är mörkt?',
    learn: 'Stor, mindre, minst. Att bygga.',
    window: { icon: 'lantern' },
  },
  {
    n: 20,
    from: 'sven',
    episode: 'Sven väntar',
    message:
      'Sven tycker att det är jättesvårt att vänta. Han har gått runt julgranen fyrtio gånger! Nu är det bara fyra dagar kvar. Gör en kedja, så ser du hur många.',
    pyssel: {
      title: 'Väntekedjan',
      minutes: 20,
      need: ['mallen', 'färgpennor', 'sax och tejp'],
      steps: [
        'Fjärde advent: tänd fyra ljus och räkna dem. Titta på dagens avsnitt.',
        'Färglägg remsorna och klipp ut dem.',
        'Tejpa remsorna till ringar i en kedja: 21, 22, 23 och sist stjärnan.',
        'Varje morgon river Elsa av dagens ring. När bara stjärnan är kvar är det julafton!',
      ],
    },
    talk: 'Hur många ringar finns det? Hur många är kvar i morgon?',
    learn: 'Att räkna baklänges, att vänta',
    templates: ['chain'],
    window: { face: 'sven' },
  },
  {
    n: 21,
    from: 'anna',
    message:
      'Röd, vit, röd, vit … Jag gör mönster! Kan du göra polkagriskäppar till granen? Man får hitta på egna mönster också.',
    pyssel: {
      title: 'Polkagriskäppar',
      minutes: 25,
      need: ['piprensare', 'röda och vita pärlor (inte för små)', 'mallen'],
      steps: [
        'Vik in ena änden av piprensaren så att pärlorna inte ramlar av.',
        'Välj ett mönster på mallen. Elsa trär pärlorna i samma ordning.',
        'Vik in den andra änden och böj toppen som en käpp.',
        'Hitta på ett eget mönster och färglägg det på mallen. Häng käpparna i granen.',
      ],
    },
    talk: 'Vilken pärla kommer härnäst i mönstret? Kan du göra ett mönster med tre färger?',
    learn: 'Mönster, finmotorik',
    templates: ['patterns'],
    window: { icon: 'candycane' },
  },
  {
    n: 22,
    from: 'kristoffer',
    message:
      'Min stuga i skogen är liten men mysig. Sven och jag skulle bli så glada om du byggde en stuga av pepparkaka. Glöm inte en morot till Sven!',
    pyssel: {
      title: 'En stuga av pepparkaka',
      minutes: 45,
      need: ['ett pepparkakshus att bygga (färdigt kit)', 'kristyr (florsocker och lite vatten)', 'godis att dekorera med'],
      steps: [
        'Den vuxna limmar ihop huset med tjock kristyr. Låt det stå en stund.',
        'Elsa dekorerar: snö på taket, godis som fönster och en dörr.',
        'Räkna väggarna och fönstren. Vilka former ser du: rektanglar, trianglar?',
        'Ställ en liten morot, eller en orange godisbit, vid dörren till Sven.',
      ],
    },
    talk: 'Vilka former har väggarna och taket? Hur många fönster har din stuga?',
    learn: 'Former (rektangel, triangel), att bygga',
    window: { icon: 'cabin' },
  },
  {
    n: 23,
    from: 'olof',
    message:
      'I morgon är det julafton! Sven är jättetrött efter allt pyntande. Kan du lägga ut en morot och en julhälsning till honom i kväll? Han älskar morötter. Det vet ju alla.',
    pyssel: {
      title: 'En morot till Sven',
      minutes: 15,
      need: ['en morot', 'papper och färgpennor'],
      steps: [
        'Elsa ritar en julhälsning till Sven.',
        'Lägg moroten och teckningen vid dörren eller fönstret innan läggdags.',
        'Till den vuxna: när Elsa sover tar du ett stort bett av moroten och tar teckningen.',
        'Sov gott! I morgon är det julafton.',
      ],
    },
    talk: 'Vad tror du att Sven gör i natt?',
    learn: 'Att vänta, och att somna fast man är förväntansfull',
    window: { icon: 'carrot' },
  },
  {
    n: 24,
    from: 'elsa',
    episode: 'Jul i Stora salen',
    message:
      'God jul, Elsa! Tack för all din hjälp. Titta så fint slottet blev med ditt porträtt, dina snöflingor och din stjärna! Och Sven har visst varit hos dig i natt …',
    pyssel: {
      title: 'Slottets julhjälpare',
      minutes: 20,
      need: ['diplomet (mallen)', 'fingerfärg eller vattenfärg'],
      steps: [
        'Gå och titta på moroten. Någon har tagit ett stort bett!',
        'Titta på dagens avsnitt tillsammans.',
        'Elsa sätter sitt handavtryck på diplomet, som ett sigill.',
        'Häng upp diplomet. God jul!',
      ],
    },
    talk: 'Vilket pyssel tyckte du var roligast i december?',
    learn: 'Att minnas och berätta',
    templates: ['diploma'],
    window: { icon: 'star' },
  },
];

const WEEKDAYS = ['söndag', 'måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag'];

/** "tisdag 1 december" */
export const dateLabel = (n: number) => `${WEEKDAYS[new Date(Date.UTC(YEAR, 11, n)).getUTCDay()]} ${n} december`;

/** "23 dagar kvar till julafton" */
export const daysLeft = (n: number) =>
  n === 24 ? 'Idag är det julafton!' : n === 23 ? '1 dag kvar till julafton' : `${24 - n} dagar kvar till julafton`;

export const SPEAKER_NAME: Record<Speaker, string> = {
  elsa: 'Elsa',
  anna: 'Anna',
  olof: 'Olof',
  kristoffer: 'Kristoffer',
  sven: 'Sven',
  mamma: 'Drottningen',
  pappa: 'Kungen',
};
