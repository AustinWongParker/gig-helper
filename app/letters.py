"""The emails clients and musicians get, in English, Spanish and French."""
from datetime import date, datetime, timedelta

NAMES = {  # starter ensembles; a name you type yourself is used as it is
    "String quartet": ("Cuarteto de cuerdas", "Quatuor à cordes"), "String trio": ("Trío de cuerdas", "Trio à cordes"),
    "Violin and cello duo": ("Dúo de violín y violonchelo", "Duo violon et violoncelle"),
    "Jazz trio": ("Trío de jazz", "Trio de jazz"),
    "Guitar and violin duo": ("Dúo de guitarra y violín", "Duo guitare et violon"),
    "Brenda Rengel and Jorge Torres": ("Brenda Rengel y Jorge Torres", "Brenda Rengel et Jorge Torres"),
    "Caracas Trio with Rubén Rengel": ("Caracas Trio con Rubén Rengel", "Caracas Trio avec Rubén Rengel"),
    "String quartet with Rubén Rengel": ("Cuarteto de cuerdas con Rubén Rengel", "Quatuor à cordes avec Rubén Rengel"),
    "Harp and violin duo": ("Dúo de arpa y violín", "Duo harpe et violon"),
}
DAYS = {"en": "Monday Tuesday Wednesday Thursday Friday Saturday Sunday", "es": "lunes martes miércoles jueves viernes sábado domingo",
        "fr": "lundi mardi mercredi jeudi vendredi samedi dimanche"}
MONTHS = {"en": "January February March April May June July August September October November December",
          "es": "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre",
          "fr": "janvier février mars avril mai juin juillet août septembre octobre novembre décembre"}
UNSET = {"en": "to be set", "es": "por definir", "fr": "à définir"}
HELLO = {"en": "Hello {n},", "es": "Hola, {n}:", "fr": "Bonjour {n},"}

QUOTE = {
    "en": ("Your quote for {date}", "Thank you for thinking of us for your event.\n\n{ens}, {hours} hours\n{date}, {span}\n\nTotal: {total}\nDeposit to hold the date: {deposit}\n\nTo accept, sign in with this email address at {url} or reply to this email."),
    "es": ("Su cotización para el {date}", "Gracias por pensar en nosotros para su evento.\n\n{ens}, {hours} horas\n{date}, {span}\n\nTotal: {total}\nDepósito para reservar la fecha: {deposit}\n\nPara aceptar, inicie sesión con esta dirección de correo en {url} o responda a este mensaje."),
    "fr": ("Votre devis pour le {date}", "Merci d’avoir pensé à nous pour votre événement.\n\n{ens}, {hours} heures\n{date}, {span}\n\nTotal : {total}\nAcompte pour réserver la date : {deposit}\n\nPour accepter, connectez-vous avec cette adresse e-mail sur {url} ou répondez à ce message."),
}
FOLLOW = {
    "en": ("Still holding {date} for you", "I wanted to check in on the quote I sent for your event on {date}.\n\n{ens}: still available. A deposit of {deposit} holds the date.\n\nI am happy to adjust the group, the hours or the music if that helps."),
    "es": ("Seguimos reservándole el {date}", "Quería saber qué le pareció la cotización que envié para su evento del {date}.\n\n{ens}: sigue disponible. Un depósito de {deposit} reserva la fecha.\n\nCon gusto ajusto el grupo, las horas o la música si le ayuda."),
    "fr": ("Nous vous gardons toujours le {date}", "Je reviens vers vous au sujet du devis envoyé pour votre événement du {date}.\n\n{ens} : toujours disponible. Un acompte de {deposit} réserve la date.\n\nJe peux volontiers adapter le groupe, les heures ou la musique si besoin."),
}
CONFIRM = {
    "en": ("Confirmed: {date}", "Your deposit has arrived and every detail is in place, so your event is confirmed.\n\n{date}\nMusic: {span}\nVenue: {place}\nEnsemble: {ens}\n\nTotal: {total}\nDeposit received: {deposit}\nBalance: {balance}\n\nNext step: sign in at {url} and tick the pieces you would like us to play."),
    "es": ("Confirmado: {date}", "Recibimos su depósito y todos los detalles están listos, así que su evento está confirmado.\n\n{date}\nMúsica: {span}\nLugar: {place}\nEnsamble: {ens}\n\nTotal: {total}\nDepósito recibido: {deposit}\nSaldo: {balance}\n\nSiguiente paso: inicie sesión en {url} y marque las piezas que le gustaría que toquemos."),
    "fr": ("Confirmé : {date}", "Votre acompte est arrivé et tous les détails sont réglés : votre événement est confirmé.\n\n{date}\nMusique : {span}\nLieu : {place}\nEnsemble : {ens}\n\nTotal : {total}\nAcompte reçu : {deposit}\nSolde : {balance}\n\nProchaine étape : connectez-vous sur {url} et cochez les morceaux que vous souhaitez entendre."),
}
REMIND = {
    "en": ("See you {date}", "Your event is coming up. Here is everything in one place.\n\n{date}\nMusicians arrive: {call}\nMusic: {span}\nVenue: {place}\nParking: {parking}\n\nIf anything has changed, please reply to this email."),
    "es": ("Nos vemos el {date}", "Su evento se acerca. Aquí tiene toda la información.\n\n{date}\nLlegada de los músicos: {call}\nMúsica: {span}\nLugar: {place}\nEstacionamiento: {parking}\n\nSi algo ha cambiado, responda a este correo."),
    "fr": ("Rendez-vous le {date}", "Votre événement approche. Voici toutes les informations.\n\n{date}\nArrivée des musiciens : {call}\nMusique : {span}\nLieu : {place}\nStationnement : {parking}\n\nSi quelque chose a changé, répondez à cet e-mail."),
}
CREW = {
    "en": ("Reminder: {title}, {date}", "You are playing soon.\n\n{date}\nCall time: {call}\nPerformance: {span}\nVenue: {place}\nDress code: {dress}\nEquipment: {equip}\nParking: {parking}\nRepertoire: {pieces}\n\nEverything is also at {url}"),
    "es": ("Recordatorio: {title}, {date}", "Toca pronto.\n\n{date}\nHora de llegada: {call}\nActuación: {span}\nLugar: {place}\nVestimenta: {dress}\nEquipo: {equip}\nEstacionamiento: {parking}\nRepertorio: {pieces}\n\nTodo está también en {url}"),
    "fr": ("Rappel : {title}, {date}", "Vous jouez bientôt.\n\n{date}\nHeure d’arrivée : {call}\nPrestation : {span}\nLieu : {place}\nTenue : {dress}\nMatériel : {equip}\nStationnement : {parking}\nRépertoire : {pieces}\n\nTout est aussi sur {url}"),
}
CODE = {
    "en": ("Your gig-helper.com code: {code}", "Your sign-in code is {code}\n\nIt works once and expires in 10 minutes. If you didn't ask for it, you can ignore this email."),
    "es": ("Su código de gig-helper.com: {code}", "Su código para iniciar sesión es {code}\n\nFunciona una sola vez y vence en 10 minutos. Si no lo pidió, puede ignorar este correo."),
    "fr": ("Votre code gig-helper.com : {code}", "Votre code de connexion est {code}\n\nIl fonctionne une seule fois et expire dans 10 minutes. Si vous ne l’avez pas demandé, ignorez cet e-mail."),
}
KINDS = {"Quote": QUOTE, "Follow-up": FOLLOW, "Confirmation": CONFIRM, "48-hour reminder": REMIND}


def money(n) -> str:
    return f"${n:,.0f}"


def say_date(iso: str, lang: str) -> str:
    if not iso:
        return UNSET[lang]
    d = date.fromisoformat(iso)
    wd, mo = DAYS[lang].split()[d.weekday()], MONTHS[lang].split()[d.month - 1]
    return {"en": f"{wd}, {mo} {d.day}, {d.year}", "es": f"{wd} {d.day} de {mo} de {d.year}", "fr": f"{wd} {d.day} {mo} {d.year}"}[lang]


def say_time(hhmm: str, lang: str) -> str:
    if not hhmm:
        return UNSET[lang]
    h, m = map(int, hhmm.split(":"))
    if lang == "fr":
        return f"{h} h {m:02d}"
    return f"{h % 12 or 12}:{m:02d} {'AM' if h < 12 else 'PM'}"


def _fill(template: str, values: dict) -> str:
    """Fill {names} one time only: text from a visitor that happens to contain braces stays as typed."""
    out, rest = [], template
    while "{" in rest:
        before, _, rest = rest.partition("{")
        name, _, rest = rest.partition("}")
        out += [before, str(values.get(name, ""))]
    return "".join(out) + rest


def write(templates: dict, b: dict, person: dict, ens: dict | None, pieces: list, url: str, lang: str | None = None,
          sign: str = "gig-helper.com"):
    lang = lang or person.get("lang") or "en"
    name = (ens or {}).get("name", "")
    if lang != "en" and name in NAMES:
        name = NAMES[name][0 if lang == "es" else 1]
    span = UNSET[lang]
    if b["start"]:
        end = datetime.strptime(b["start"], "%H:%M") + timedelta(hours=b["hours"])
        span = f"{say_time(b['start'], lang)} {'to' if lang == 'en' else 'a' if lang == 'es' else 'à'} {say_time(end.strftime('%H:%M'), lang)}"
    v = {"date": say_date(b["date"], lang), "span": span, "ens": name, "hours": f"{b['hours']:g}", "total": money(b["total"]),
         "deposit": money(b["dep"]), "balance": money(b["total"] - b["dep"]), "title": b["title"], "call": say_time(b["call"], lang),
         "place": ", ".join(x for x in (b["venue"], b["address"]) if x) or UNSET[lang], "dress": b["dress"] or UNSET[lang],
         "equip": b["equip"] or UNSET[lang], "parking": b["parking"] or UNSET[lang], "pieces": "; ".join(pieces) or UNSET[lang], "url": url}
    subject, text = templates[lang]
    first = (person.get("name") or "").split(" ")[0]
    return _fill(subject, v), f"{_fill(HELLO[lang], {'n': first})}\n\n{_fill(text, v)}\n\n{sign}"
