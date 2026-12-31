'use strict'
const $ = (id) => document.getElementById(id)
const num = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f')
const long = (x) => '<span class="num">' + num(x).replaceAll('\u202f', '\u202f<wbr>') + '</span>'
const roman = ['I', 'II', 'III']
const btn = (a, t, c = '', off = false) =>
  '<button data-a="' + a + '" class="' + c + '"' + (off ? ' disabled' : '') + '>' + t + '</button>'
const on = (x) => (x ? 'on' : '')
const small = (x) => '<span class="tiny">' + x + '</span>'
const sign = (x) => (x > 0 ? '+' + x : String(x))
const rowArt = Array.from({ length: 5 }, (_, p) => tri.map((i) => plate(i, p)))
let comment = '',
  previousDigits = 0
function entry() {
  return (
    '<div class="bar"><span class="caps">Planche I · Le mot</span><span class="folio">Le geste</span></div><div class="first"><div><div class="firstWord">Greffer</div><i>verbe transitif</i></div><div><span class="bridge">⟶</span>' +
    btn('turn:0', 'Inverser', 'hot') +
    '<p class="red">+12 gestes</p></div><div>' +
    rowArt[0][0] +
    '<i>Unir deux plantes</i></div></div>'
  )
}
function row(s, w, f, i) {
  const n = names(s),
    a = w.a[i],
    b = w.b[i],
    pin = s.pin === i,
    flip = s.flip[i],
    p = s.p
  const art = btn(
    'look:' + i,
    rowArt[p][i] +
      '<span class="tiny">' +
      (s.seen & (1 << i) ? 'Vu · ' + roman[i] : 'Voir ' + roman[i]) +
      '</span>',
    'wood',
  )
  let mid = '',
    end = ''
  if (!p) {
    const next = bid(s, w, i),
      other = bid(s, w, i, true)
    mid =
      '<div class="pair"><div><b class="term">' +
      n[i] +
      '</b>' +
      small(flip ? 'Nommer' : 'Montrer') +
      '</div>' +
      btn(
        'turn:' + i,
        '<span class="arrow">' +
          (flip ? '←' : '→') +
          '</span>' +
          (s.auto ? (s.order === i ? 'Annuler' : 'Inverser') : 'Inverser'),
        s.order === i ? 'on' : !s.auto ? 'hot' : '',
      ) +
      '<div><b>' +
      (s.auto ? num(next) + ' traits' : '+' + num(next / 100) + ' gestes') +
      '</b>' +
      small('Retour ' + (s.auto ? num(other) : '+' + num(other / 100))) +
      '</div></div>'
    mid = mid.replace('</button>', '</button>' + art)
    end = s.auto
      ? btn('pin:' + i, pin ? 'Libérer' : 'Privilégier', on(pin)) +
        small(f.pick === i ? 'Prochain tour' : 'En réserve')
      : small(s.last === i ? 'Dernier geste' : '')
  } else if (p === 1) {
    mid =
      '<div class="bar"><b class="term">' +
      n[i] +
      '</b><b>' +
      num(f.out[i]) +
      ' traits/s</b></div>Retard ' +
      s.stock[i] +
      '/90 · ' +
      sign(Math.ceil(b / 4)) +
      ' fautes − ' +
      3 * s.staff[i] +
      '/s · Base ' +
      (a + 2)
    end =
      '<b>' +
      s.staff[i] +
      ' correcteur' +
      (s.staff[i] === 1 ? '' : 's') +
      '</b><div class="flex">' +
      tri
        .filter((j) => j !== i)
        .map((j) => btn('staff:' + i + ':' + j, '→ ' + roman[j], '', !s.staff[i]))
        .join('') +
      '</div>'
  } else if (p === 2) {
    mid =
      '<div class="pair"><div><b class="term">' +
      n[i] +
      '</b>' +
      small(i === s.legacy ? 'Souche héritée' : '') +
      '</div>' +
      btn(
        'root:' + i,
        'Racine' + small('+' + (a + Number(i === s.legacy) * 2) + ' eau/s'),
        on(i === s.root),
      ) +
      btn('tip:' + i, 'Greffon' + small('−' + (4 + Math.floor(b / 2)) + ' eau/s'), on(i === s.tip)) +
      '</div>'
    end = '<b>' + num(forecast({ ...s, tip: i }, w).raw) + ' traits/s</b>' + small('avec ce greffon')
  } else if (p === 3) {
    const j = (i + 1 + Number(flip)) % 3
    mid =
      '<div class="pair"><div><b>' +
      n[i] +
      '</b>' +
      small(s.stock[i] + '/120 · +' + a + ' −' + f.used[i] + '/s') +
      '</div>' +
      btn('turn:' + i, 'Vol →' + small('Dévier')) +
      '<div><b>' +
      n[j] +
      '</b>' +
      small('Accueil ' + (w.b[j] + 2) + '/s') +
      '</div></div>' +
      small('Accueil local ' + (w.b[i] + 2) + '/s · ' + num(f.out[i]) + ' traits/s')
    end = btn('pin:' + i, pin ? 'Reine ici' : 'Reine', on(pin), pin)
  } else {
    const [u, v] = ends(i, flip)
    mid =
      '<div class="pair"><div><b>' +
      actors[u] +
      '</b></div>' +
      btn('turn:' + i, ['instruit', 'cultive', 'écrit'][i] + ' →' + small('Inverser')) +
      '<div><b>' +
      (v === 2 ? actors[v] : actors[v].toLowerCase()) +
      '</b></div></div>' +
      small(
        actors[i] +
          ' · ' +
          s.stock[i] +
          '/100 mots · +' +
          f.flow[i] +
          ' −' +
          f.used[i] +
          '/s · Poids ' +
          long(s.voice[i]),
      )
    end =
      btn('pin:' + i, pin ? 'Plume ici' : 'Plume', on(pin), pin) +
      small('Limite ' + (b + 5 * Number(pin)) + ' · ' + num(f.out[i]) + ' traits/s')
  }
  return (
    '<div class="row' +
    (!p ? ' plates' : '') +
    '"><span class="roman">' +
    roman[i] +
    '</span>' +
    (p ? art : '') +
    '<div class="mid">' +
    mid +
    '</div><div class="end">' +
    end +
    '</div></div>'
  )
}
function workshop(s, w, f) {
  const pay = proof(s, f),
    left = missing(s),
    g = targets(s)
  const data = tri
    .map((i) => {
      const j = route(s, i),
        k = cost(s, i)
      return (
        '<div class="line"><b>' +
        roman[i] +
        (s.back ? ' → ' + roman[j] : '') +
        ' · ' +
        merit(s, i) +
        ' %</b>' +
        small(ready(s) ? 'Achevé' : num(left[i]) + ' restants') +
        '<div class="meter"><div style="width:' +
        Math.floor((100 * (g[i] - left[i])) / g[i]) +
        '%"></div></div>' +
        (ready(s) ? '' : small('+' + num(pay.credit[i]) + ' traits/s')) +
        '<div class="choice">' +
        (k
          ? btn('gear:' + i, '+20 pts' + small(num(k) + ' encres'), '', k > s.ink)
          : '<b>Matériel complet</b>') +
        (ready(s) ? '' : btn('trace:' + i, 'Calque ' + roman[i], on(i === s.trace))) +
        '</div></div>'
      )
    })
    .join('')
  return (
    '<div class="bar"><b>Encre · ' +
    num(s.ink) +
    ' / 99 999</b><span class="small">+' +
    num(f.raw) +
    ' traits/s · 500 traits → 1 encre</span></div><div class="lines">' +
    data +
    '</div>' +
    (ready(s)
      ? ''
      : '<div class="small">Calque · ajoute ¼ de la source ciblée et redirige la moitié des autres apports directs. ' +
        (pay.debit ? '−' + pay.debit : pay.fee) +
        ' encres/s' +
        (s.trace >= 0 && !pay.debit ? ' · à sec' : '') +
        '.</div>')
  )
}
function policy(s, w, f) {
  let p = s.p
  const next = cohort(s, 1),
    warn = (k) => (k === 3 ? 'sain' : 'défaut ' + roman[k])
  const guide = [
    'Glose choisit le meilleur gain chaque seconde. Privilégier fixe la ligne. Inverser impose le prochain geste.',
    'Déplacez les correcteurs. Chacun efface 3 fautes/s. Le retard réduit la copie. En commun, tous subissent le pire retard.',
    'Combinez une racine et un greffon. Croiser deux espèces paie moitié plus. Sans eau, le rendement tombe au quart.',
    'Chaque vol livre 8 pollens/s au plus, dans l’ordre I à III. La reine en livre 16, à valeur triple. Déviez les vols concurrents.',
    'Chaque sujet dépense ses mots dans l’ordre I à III. Le destinataire en reçoit deux sur trois. La plume double la valeur et relève la limite de 5.',
  ][p]
  const auto = [
    'Comparer aussi le retour',
    'Aider la classe en retard',
    'Choisir eau et greffon en retard',
    'Viser les grands accueils',
    'Donner la parole aux plus riches',
  ][p]
  const state = [
    'Glose · ' +
      (s.last >= 0 ? roman[s.last] + ' → ' : '') +
      roman[f.pick] +
      (s.pin >= 0 ? ' · priorité ' + roman[s.pin] : ' · libre'),
    'Retard maximal · ' + Math.max(...s.stock) + '/90',
    'Eau · ' + s.stock[0] + '/180 · +' + f.flow[0] + ' −' + f.used[0] + '/s',
    'Stocks de pollen · ' + sum(s.stock) + '/360',
    'Auteur dominant · ' + actors[s.voice.indexOf(s.voice.reduce((a, b) => (a > b ? a : b)))],
  ][p]
  return (
    '<div class="bar"><h2>' +
    state +
    '</h2></div><div class="group">' +
    guide +
    '<div class="choice">' +
    btn(
      'learn',
      (s.trained ? (s.smart ? '✓ ' : '') : '') +
        auto +
        small(s.trained ? (s.smart ? 'Actif · suspendre' : 'Activer') : tax(s) + ' encres'),
      s.smart ? 'on' : '',
      !s.trained && s.ink < tax(s),
    ) +
    '</div>' +
    small(
      p ? 'Si activée, Glose arbitre en début de lot.' : '100 traits donnent un geste par unité de portée.',
    ) +
    '</div>' +
    '<div class="group"><div class="colophon"><b>Lot ' +
    num(s.batch + 1) +
    ' · ' +
    warn(w.sick) +
    '</b><b>' +
    (w.size - s.age) +
    ' s</b></div>' +
    small('Ensuite · ' + warn(next.sick) + ' · ' + next.size + ' s') +
    '<div class="choice">' +
    btn('pool', s.pool ? 'En commun · isoler' : 'Isolé · mutualiser', on(s.pool)) +
    btn(
      'insure',
      s.understood ? (s.insure ? '✓ Auto · arrêter' : 'Activer auto') : 'Auto · 900 encres',
      on(s.insure),
      !s.understood && s.ink < 900,
    ) +
    '</div>' +
    small(
      'Auto mutualise les lots sains. Commun · 137 % si sain, sinon 40 % sur le défaut et 70 % ailleurs. Isolé · 85 % sur le défaut, 100 % ailleurs.',
    ) +
    '</div>' +
    '<div class="group"><div class="colophon"><b>' +
    ['Tirage', 'Promotion', 'Cerne', 'Floraison', 'Écriture'][p] +
    ' ' +
    Math.min(s.r + 1, ranks[p]) +
    ' / ' +
    ranks[p] +
    '</b>' +
    (s.back ? btn('left', s.left ? 'Verso ↶' : 'Verso ↷') : '') +
    '</div>' +
    (ready(s)
      ? 'Le tirage continue. Le prochain geste clôt cette page.'
      : small(
          'Remplissez les trois lignes pour doubler la portée. ¼ des traits se partage entre toutes.' +
            (s.back ? ' Inversez le décalage des sources.' : double(s) ? ' Un verso suivra.' : ''),
        )) +
    (p >= 2
      ? small('Héritage ' + roman[s.legacy] + ' · +25 pts' + (p === 2 ? ' et +2 eau/s' : '') + '.')
      : '') +
    '</div>'
  )
}
function manual(s) {
  return (
    '<h2>À votre main</h2><p>Le mot donne le geste. Retournez la flèche et le geste donne le mot.</p><p>Le premier chiffre indique le gain immédiat. Le retour indique le gain de l’inversion suivante sur cette ligne.</p><p><b>' +
    num(s.turns) +
    ' inversion' +
    (s.turns > 1 ? 's' : '') +
    '</b></p>' +
    (s.turns >= 5
      ? btn('auto', 'Confier les planches à Glose', 'hot')
      : '<p>Encore ' + (5 - s.turns) + ' avant de déléguer.</p>')
  )
}
function lastAction(s) {
  if (s.p !== 4) return btn('next', advanceLabels[s.p], 'hot')
  return (
    '<div class="flex last"><span class="serif">Votre main</span>' +
    btn('next', '⟵ Inverser', 'hot') +
    '<span class="serif">' +
    actors[s.voice.indexOf(s.voice.reduce((a, b) => (a > b ? a : b)))] +
    '</span></div>'
  )
}
function layout(s, w, f) {
  if (s.ending)
    return (
      '<section class="finish">' +
      rowArt[0][0] +
      '<h2>' +
      endings[s.ending][0] +
      '</h2><p>' +
      endings[s.ending][1] +
      '</p><b>Fin · Partie conservée</b></section>'
    )
  if (!s.turns) return entry()
  return (
    '<div class="spread"><article><div class="bar"><h2>' +
    lessons[s.p] +
    '</h2><span class="small">' +
    (s.auto ? 'Portée × ' + long(scale(s)) : 'Mot ← → geste') +
    '</span></div>' +
    tri.map((i) => row(s, w, f, i)).join('') +
    (s.auto ? workshop(s, w, f) : '') +
    '</article><aside>' +
    (s.auto ? policy(s, w, f) : manual(s)) +
    '</aside></div>' +
    (ready(s)
      ? '<div class="closing"><div class="closeText serif">' +
        threshold[s.p] +
        (s.p === 4 ? '' : ' Encre et matériel restent ici.') +
        '</div>' +
        lastAction(s) +
        '</div>'
      : '')
  )
}
// Patch in place so that an automatic turn never steals focus or a pointer press.
function patch(a, b) {
  if (!a.isEqualNode(b)) {
    if (a.nodeType === 3) {
      a.data = b.data
      return
    }
    for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name)
    for (const x of b.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value)
    while (a.childNodes.length > b.childNodes.length) a.lastChild.remove()
    for (let i = 0; i < b.childNodes.length; i++) {
      const x = a.childNodes[i],
        y = b.childNodes[i]
      if (!x) a.append(y.cloneNode(true))
      else if (x.nodeName !== y.nodeName) x.replaceWith(y.cloneNode(true))
      else patch(x, y)
    }
  }
}
function draw(s) {
  const w = cohort(s),
    f = forecast(s, w)
  document.body.dataset.p = s.p
  $('book').className = !s.turns ? 'start' : s.auto ? '' : 'manual'
  $('heading').textContent = heads[s.p]
  if (!s.ending && s.auto && s.p === 1 && s.r === 0 && !comment)
    comment =
      'Vous m’avez surtout fait ' +
      verbs[best(s.habit)].toLowerCase() +
      '. Trois écoles ont adopté votre méthode.'
  const digits = String(s.total).length
  if (previousDigits && digits > previousDigits) {
    $('total').classList.remove('flash')
    void $('total').offsetWidth
    $('total').classList.add('flash')
  }
  previousDigits = digits
  $('total').innerHTML = long(s.total)
  $('limit').innerHTML = s.ending
    ? 'Partie terminée'
    : s.auto
      ? '<b>' +
        (ready(s)
          ? 'Décision en attente'
          : 'À compléter · ' + roman[best(missing(s))] + ' · ' + num(Math.max(...missing(s))) + ' traits') +
        '</b><br>Prochain gain · +' +
        long((BigInt(f.raw) * scale(s) + BigInt(s.rest)) / 100n) +
        '/s'
      : 'Dernière inversion · <b>+' + num(s.gain) + '</b>'
  const copy = /** @type {HTMLElement} */ ($('page').cloneNode(false))
  copy.innerHTML = layout(s, w, f)
  patch($('page'), copy)
  $('quote').textContent = s.ending ? ' ' : comment || notes[s.p][Math.min(s.r, notes[s.p].length - 1)]
  $('archive').hidden = !s.auto
  document.documentElement.style.scrollPaddingTop =
    (innerWidth <= 1050 ? document.querySelector('.above').getBoundingClientRect().height + 6 : 10) + 'px'
}
