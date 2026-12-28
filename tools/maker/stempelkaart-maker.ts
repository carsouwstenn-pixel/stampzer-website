// Stampzer · de gratis stempelkaart-maker op /stempelkaart-maken/.
// Bouwen: node tools/bouw-maker.mjs → /assets/js/stempelkaart-maker.js (geen inline scripts: CSP).
// De bezoeker ontwerpt een kaart en ziet hem live zoals in Apple of Google Wallet. "Zet deze kaart
// live" geeft het ontwerp mee aan /registreren; de app maakt er na het aanmelden in één tik de
// echte kaart van (zie src/lib/herkomst.ts in de dashboard-repo). Printen kan ook: tien
// kaartjes op visitekaartformaat op een A4.
// Vóór de aanmelding stelt de maker één vraag: waar zie je je klanten? Het antwoord bepaalt de uitleg
// (poster bij de kassa, of je link via WhatsApp) en gaat als ?werkwijze= mee naar /registreren. Wie
// alleen een papieren kaart wil, gaat naar de printknop. Zo weet iedereen vóór de aanmelding wat
// "live" inhoudt (onderzoek december 2026, reports/ in de dashboard-repo).
import { BRANCHES, kaartHtml, printKaartSvg, type Ontwerp, type Platform } from './kaart-html.ts'

// Slugs van de branchepagina's → id's van de voorstellen (voor links als ?branche=kapper).
const VAN_PAGINA: Record<string, string> = {
  koffiebar: 'koffie', lunchroom: 'lunch', restaurant: 'restaurant', bakker: 'bakker',
  kapper: 'kapper', nagelstudio: 'nagels', sportschool: 'sport',
}
const REGISTREREN = 'https://app.stampzer.com/registreren'
// De antwoorden op de vraag na de klik. 'papier' gaat niet naar de app, maar naar de printknop.
const WERKWIJZEN = ['balie', 'onderweg', 'papier']

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null

function start() {
  const form = $<HTMLFormElement>('maker')
  const kaartVak = $('m-kaart')
  if (!form || !kaartVak) return

  const zaakIn = $<HTMLInputElement>('m-zaak')!
  const beloningIn = $<HTMLInputElement>('m-beloning')!
  const stempelsIn = $<HTMLInputElement>('m-stempels')!
  const stempelsUit = $('m-stempels-waarde')!
  const kleurIn = $<HTMLInputElement>('m-kleur')!
  const stempelKnop = $<HTMLButtonElement>('m-stempel')!
  const resetKnop = $<HTMLButtonElement>('m-reset')!
  const liveLink = $<HTMLAnchorElement>('m-live')!
  const printVel = $('m-printvel')!
  const status = $('m-status')!
  const vraag = $<HTMLFieldSetElement>('m-vraag')
  const routes = Array.from(form.querySelectorAll<HTMLElement>('[data-route]'))
  // Elke knop naar de aanmelding krijgt het ontwerp mee, ook die in de vraag en onderaan de pagina.
  const aanmeldLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-maker-aanmelden]'))
  const printKnoppen = Array.from(new Set([$<HTMLButtonElement>('m-print'), ...document.querySelectorAll<HTMLButtonElement>('[data-maker-print]')]))

  const gevraagd = new URLSearchParams(location.search).get('branche') || ''
  const startId = VAN_PAGINA[gevraagd] || (BRANCHES.some((b) => b.id === gevraagd) ? gevraagd : 'koffie')
  const appleToestel = /iPhone|iPad|Macintosh/.test(navigator.userAgent)

  let branche = BRANCHES.find((b) => b.id === startId) || BRANCHES[0]
  let beloningEigen = false
  let kleurEigen = false
  let werkwijze = ''
  const s: Ontwerp = {
    zaak: zaakIn.value, kaartNaam: branche.kaartNaam, beloning: branche.beloning, stempels: branche.stempels,
    kleur: branche.kleur, nu: 3, platform: appleToestel ? 'apple' : 'google', id: 'mk',
  }

  const zetRadio = (naam: string, waarde: string) => {
    form.querySelectorAll<HTMLInputElement>(`input[name="${naam}"]`).forEach((r) => (r.checked = r.value === waarde))
  }

  function aanmeldUrl() {
    const p = new URLSearchParams({
      zaak: s.zaak.trim(), branche: branche.id, beloning: s.beloning.trim(), stempels: String(s.stempels),
      kleur: s.kleur.replace('#', ''),
    })
    if (!s.zaak.trim()) p.delete('zaak')
    if (werkwijze && werkwijze !== 'papier') p.set('werkwijze', werkwijze)
    return `${REGISTREREN}?${p.toString()}`
  }

  function teken() {
    s.nu = Math.min(s.nu, s.stempels)
    kaartVak!.innerHTML = kaartHtml(s)
    stempelsUit.textContent = String(s.stempels)
    const vol = s.nu >= s.stempels
    stempelKnop.textContent = vol ? 'Kaart vol! Begin opnieuw' : 'Zet een stempel'
    status.textContent = vol
      ? `De kaart is vol: tijd voor ${s.beloning || 'de beloning'}.`
      : `${s.nu} van ${s.stempels} stempels.`
    const url = aanmeldUrl()
    liveLink.href = url
    aanmeldLinks.forEach((a) => (a.href = url))
  }

  function kiesBranche(id: string) {
    branche = BRANCHES.find((b) => b.id === id) || branche
    s.kaartNaam = branche.kaartNaam
    s.stempels = branche.stempels
    stempelsIn.value = String(branche.stempels)
    if (!beloningEigen) {
      s.beloning = branche.beloning
      beloningIn.value = branche.beloning
    }
    if (!kleurEigen) {
      s.kleur = branche.kleur
      kleurIn.value = branche.kleur
      zetRadio('kleur', branche.kleur)
    }
    s.nu = Math.min(3, s.stempels - 1)
  }

  // Schuif iets in beeld (zacht, behalve als de bezoeker minder beweging wil).
  const inBeeld = (el: HTMLElement) =>
    el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' })

  // Na een antwoord verschijnt de uitleg die erbij hoort, met de volgende knop.
  function toonRoute() {
    routes.forEach((r) => (r.hidden = r.dataset.route !== werkwijze))
  }

  function openVraag() {
    if (!vraag) return
    vraag.hidden = false
    form!.classList.add('maker--vraag') // de printknop zit nu in de vraag zelf
    liveLink.setAttribute('aria-expanded', 'true')
    vraag.focus({ preventScroll: true })
    inBeeld(vraag)
  }

  form.addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement
    if (t === zaakIn) s.zaak = t.value
    else if (t === beloningIn) { s.beloning = t.value; beloningEigen = t.value.trim() !== '' }
    else if (t === stempelsIn) s.stempels = Number(t.value)
    else if (t === kleurIn) { s.kleur = t.value; kleurEigen = true; zetRadio('kleur', '') }
    else if (t.name === 'kleur') { s.kleur = t.value; kleurIn.value = t.value; kleurEigen = true }
    else if (t.name === 'branche') kiesBranche(t.value)
    else if (t.name === 'platform') s.platform = t.value as Platform
    else if (t.name === 'werkwijze') {
      werkwijze = WERKWIJZEN.includes(t.value) ? t.value : ''
      toonRoute()
      const route = routes.find((r) => !r.hidden)
      if (route) inBeeld(route)
    }
    teken()
  })
  form.addEventListener('submit', (e) => e.preventDefault())

  stempelKnop.addEventListener('click', () => {
    s.nu = s.nu >= s.stempels ? 0 : s.nu + 1
    teken()
  })
  resetKnop.addEventListener('click', () => {
    s.nu = 0
    teken()
  })

  // Een gewone klik op "Zet deze kaart live" opent eerst de vraag. Ctrl/Cmd-klik, Shift-klik of de
  // middelste muisknop volgen gewoon de link (bijvoorbeeld naar een nieuw tabblad).
  if (vraag) {
    liveLink.setAttribute('aria-controls', vraag.id)
    liveLink.setAttribute('aria-expanded', 'false')
    liveLink.addEventListener('click', (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      openVraag()
    })
  }

  const print = () => {
    const een = printKaartSvg(s)
    printVel.innerHTML = `<div class="maker-print__vel">${Array.from({ length: 10 }, () => `<div class="maker-print__kaart">${een}</div>`).join('')}</div>`
    window.print()
  }
  printKnoppen.forEach((k) => k?.addEventListener('click', print))

  // Begintoestand: de gevraagde branche en het toestel van de bezoeker. Een antwoord dat de browser
  // na "terug" nog heeft onthouden, telt mee.
  zetRadio('branche', branche.id)
  zetRadio('platform', s.platform)
  kiesBranche(branche.id)
  const onthouden = form.querySelector<HTMLInputElement>('input[name="werkwijze"]:checked')
  if (onthouden && WERKWIJZEN.includes(onthouden.value)) werkwijze = onthouden.value
  toonRoute()
  form.classList.add('maker--actief')
  teken()
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start)
else start()
