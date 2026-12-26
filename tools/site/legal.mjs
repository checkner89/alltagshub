// Privacy page and legal notice of the website, German and English side by side.
// Name, address and e-mail are never written down here. They come from the repository secrets SITE_ADDRESS and
// SITE_MAIL when the site is built (.github/workflows/website.yml). Without them there is no legal notice.
// Text in [words](address) becomes a link. A page may only claim what the website really does.
import {REPO} from './content.mjs';

const GITHUB={privacy:'https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement',pages:'https://docs.github.com/pages/getting-started-with-github-pages/what-is-github-pages'};

export function legal({address=[],mail=''}={}){
 const known=!!(address.length&&mail),contact=`[${mail}](mailto:${mail})`,code=`[GitHub](${REPO})`;
 const privacy={key:'privacy',plain:true,
  de:{slug:'datenschutz',nav:'Datenschutz',title:'Datenschutz auf dieser Website | Alltagshub',description:'Welche Daten beim Besuch der Alltagshub-Website anfallen, wer sie bekommt und welche Rechte du hast.',
   h1:'Datenschutz',lead:'Diese Website setzt keine Cookies, zählt keine Besuche und lädt nichts von anderen Servern.',
   parts:[
    ['Wer verantwortlich ist',known?[address.join(', '),'E-Mail: '+contact]:['Verantwortlich ist die Person hinter dem Projekt Alltagshub auf '+code+'.']],
    ['Wenn du die Website besuchst',[`Die Website liegt bei GitHub Pages. Anbieter sind GitHub, Inc. (USA) und GitHub B.V. (Niederlande). Damit eine Seite bei dir ankommt, bekommt GitHub deine IP-Adresse und technische Angaben wie Uhrzeit, aufgerufene Seite und Browser. GitHub speichert die IP-Adresse [aus Sicherheitsgründen](${GITHUB.pages}).`,
     'Rechtsgrundlage ist das berechtigte Interesse, die Website sicher und zuverlässig zu zeigen (Art. 6 Abs. 1 lit. f DSGVO). Ohne diese Daten lässt sich keine Seite aufrufen. Wir sehen diese Protokolle nicht.',
     `Wie lange GitHub die Daten aufbewahrt, legt GitHub selbst fest. Daten können in die USA gelangen. GitHub nimmt am EU-U.S. Data Privacy Framework teil. Mehr steht in der [Datenschutzerklärung von GitHub](${GITHUB.privacy}).`]],
    ['Die Demo',['Die Demo läuft nur in deinem Browser. Was du dort eintippst, wird nicht gesendet und nicht auf deinem Gerät gespeichert. Es verschwindet, sobald du die Demo schließt oder neu lädst.']],
    ['Links zu anderen Websites',['Manche Links führen zu GitHub oder Home Assistant. Erst wenn du darauf tippst, bekommt die andere Website Daten von dir. Dort gelten deren eigene Regeln.']],
    ['Wenn du uns schreibst',[`Wenn du ${known?'eine E-Mail schickst oder ':''}auf GitHub etwas schreibst, nutzen wir deine Angaben nur, um dir zu antworten und das Anliegen zu bearbeiten (Art. 6 Abs. 1 lit. f DSGVO).${known?' E-Mails löschen wir, wenn sie dafür nicht mehr gebraucht werden und keine Pflicht zum Aufbewahren besteht.':''} Beiträge auf GitHub sind öffentlich.`]],
    ['Deine Rechte',['Du kannst Auskunft über deine Daten verlangen, sie berichtigen, löschen oder einschränken lassen und, soweit das Gesetz es vorsieht, in einem gängigen Format bekommen. Du kannst dich außerdem bei einer Datenschutzaufsichtsbehörde beschweren.']],
    ['Dein Widerspruchsrecht',['Du kannst der Nutzung deiner Daten auf Grundlage eines berechtigten Interesses jederzeit widersprechen, wenn dafür Gründe aus deiner besonderen Situation sprechen (Art. 21 DSGVO).']],
    ['Und die App selbst?',[`Diese Seite gilt nur für die Website. Alltagshub speichert Haushaltsdaten lokal in eurem Home Assistant. Optionale KI-Dienste und Importe, die du selbst startest, kontaktieren diese Dienste.`]]],stand:'Stand: Dezember 2026'},
  en:{slug:'privacy',nav:'Privacy',title:'Privacy on this website | Alltagshub',description:'Which data a visit to the Alltagshub website creates, who receives it and which rights you have.',
   h1:'Privacy',lead:'This website sets no cookies, counts no visits and loads nothing from other servers.',
   parts:[
    ['Who is responsible',known?[address.join(', '),'E-mail: '+contact]:['The person behind the Alltagshub project on '+code+' is responsible.']],
    ['When you visit the website',[`The website is hosted on GitHub Pages. The providers are GitHub, Inc. (USA) and GitHub B.V. (Netherlands). To deliver a page, GitHub receives your IP address and technical details such as the time, the page and your browser. GitHub stores the IP address [for security purposes](${GITHUB.pages}).`,
     'The legal basis is the legitimate interest in showing the website safely and reliably (Art. 6(1)(f) GDPR). No page can be opened without this data. We cannot see these logs.',
     `GitHub decides how long it keeps the data. Data may be transferred to the USA. GitHub takes part in the EU-U.S. Data Privacy Framework. You can read more in the [GitHub privacy statement](${GITHUB.privacy}).`]],
    ['The demo',['The demo runs only in your browser. What you type there is not sent and not stored on your device. It is gone as soon as you close or reload the demo.']],
    ['Links to other websites',['Some links lead to GitHub or Home Assistant. The other website only receives data from you once you tap the link. Its own rules apply there.']],
    ['When you write to us',[`If you ${known?'send an e-mail or ':''}write something on GitHub, we use your details only to answer you and to deal with your request (Art. 6(1)(f) GDPR).${known?' We delete e-mails once they are no longer needed for that and no duty to keep them applies.':''} Posts on GitHub are public.`]],
    ['Your rights',['You can ask for access to your data, have it corrected, deleted or restricted and, where the law provides for it, receive it in a common format. You can also complain to a data protection authority.']],
    ['Your right to object',['You can object at any time to the use of your data on the basis of a legitimate interest, on grounds relating to your particular situation (Art. 21 GDPR).']],
    ['And the app itself?',['This page only covers the website. Alltagshub stores household data locally in your Home Assistant. Optional AI services and imports you start yourself contact those services.']]],stand:'As of December 2026'}};
 if(!known)return [privacy];
 const reach={de:[`E-Mail: ${contact}`,`Fragen und Fehler zu Alltagshub gern auch auf [GitHub](${REPO}/issues).`],en:[`E-mail: ${contact}`,`Questions and bugs about Alltagshub are also welcome on [GitHub](${REPO}/issues).`]};
 return [{key:'imprint',plain:true,
  de:{slug:'impressum',nav:'Impressum',title:'Impressum | Alltagshub',description:'Wer hinter der Alltagshub-Website steht und wie du uns erreichst.',h1:'Impressum',lead:'Angaben gemäß § 5 DDG.',parts:[['Anbieter',[address.join('\n')]],['Kontakt',reach.de]]},
  en:{slug:'legal-notice',nav:'Legal notice',title:'Legal notice | Alltagshub',description:'Who is behind the Alltagshub website and how to reach us.',h1:'Legal notice',lead:'Information according to § 5 DDG (German Digital Services Act).',parts:[['Provider',[address.join('\n')]],['Contact',reach.en]]}},privacy];
}
