'use strict'
let game,
  stamp,
  stored = '',
  locked = false,
  localOnly = false,
  available = false,
  lastBackup = 0
const now = () => Date.now()
const notice = (x) => ($('notice').textContent = x)
function persist(force = false) {
  const raw = encode(game, stamp)
  try {
    if (!localOnly) {
      if (stored && (force || now() - lastBackup >= 30000)) {
        decode(stored)
        localStorage.setItem(bakKey, stored)
        lastBackup = now()
      }
      localStorage.setItem(mainKey, raw)
    }
    stored = raw
  } catch {
    localOnly = true
    notice('Écriture impossible. Exportez votre partie avant de fermer.')
  }
}
function showStatus() {
  $('status').textContent = locked
    ? 'Lecture seule · sauvegarde à restaurer'
    : localOnly
      ? 'Session en mémoire · export conseillé'
      : 'Sauvegarde locale' + (available ? ' · hors ligne disponible' : '')
}
function sync(action) {
  if (locked) return
  if (!localOnly) {
    const current = localStorage.getItem(mainKey)
    if (current && current !== stored) {
      try {
        ;({ s: game, time: stamp } = decode(current))
        stored = current
        comment = ''
      } catch {
        locked = true
        showStatus()
        notice('Sauvegarde endommagée. Ouvrez Sauvegardes pour la restaurer.')
        return
      }
    }
  }
  const time = now(),
    elapsed = Math.floor((time - stamp) / 1000)
  const old = game.total,
    before = game.r,
    stage = game.p
  if (elapsed > 0) {
    advance(game, elapsed)
    stamp += elapsed * 1000
    if (game.r !== before || elapsed > 12 || game.age === 0) comment = ''
    if (elapsed >= 15 && game.auto && !game.ending)
      $('notice').innerHTML =
        'Retour · +' +
        long(game.total - old) +
        ' gestes en ' +
        long(elapsed) +
        ' s. ' +
        (ready(game) ? 'Votre décision est attendue.' : 'Les notes de Glose sont dans Relire.')
  } else if (elapsed < -1)
    notice('Horloge reculée. Reprise à la dernière date enregistrée pour éviter un double gain.')
  if (action) {
    if (act(game, action)) {
      if (elapsed >= 0 && action === 'auto') stamp = time
      if (elapsed >= 0) notice('')
      comment = ''
      const i = Number(action.split(':')[1])
      if (action.startsWith('look:')) {
        comment =
          details[game.p][i] +
          (game.scar && game.legacy === i
            ? ' La cicatrice porte votre signature.'
            : game.secret
              ? ' Les trois marques forment un mot. « Table ».'
              : '')
      }
      if (action === 'auto')
        comment = 'Je commence par le gain immédiat. Vous pouvez me faire changer de ligne.'
      if (action === 'pool')
        comment = game.pool
          ? 'Une erreur pour tous. Une seule correction aussi.'
          : 'À chacun ses fautes. C’est presque du luxe.'
      if (action === 'next' && stage === 1)
        comment =
          'Vous m’avez surtout appris à ' +
          verbs[game.legacy].toLowerCase() +
          '. J’ai donné cette avance au ' +
          species[game.legacy].toLowerCase() +
          '.'
      if (game.ending) {
        persist()
        collect()
      }
    }
  }
  if (action || elapsed > 0 || !stored) persist()
  draw(game)
  showStatus()
}
function run(fn) {
  const go = () => {
    try {
      fn()
    } catch (err) {
      notice('Opération interrompue. ' + err.message)
    }
  }
  if (navigator.locks && !localOnly) return navigator.locks.request(key, go)
  go()
}
function load() {
  try {
    stored = localStorage.getItem(mainKey) || ''
  } catch {
    localOnly = true
  }
  if (stored) {
    try {
      ;({ s: game, time: stamp } = decode(stored))
    } catch {
      locked = true
      try {
        ;({ s: game, time: stamp } = decode(localStorage.getItem(bakKey)))
      } catch {
        game = fresh()
        stamp = now()
      }
      notice('Le registre est illisible. Copie en lecture seule. Restaurez le secours ou importez une copie.')
      draw(game)
      showStatus()
      return
    }
  } else {
    game = fresh(crypto.getRandomValues(new Uint32Array(1))[0])
    stamp = now()
  }
  sync()
}
function collect() {
  if (localOnly || !game.ending) return
  const a = JSON.parse(localStorage.getItem(archiveKey) || '[]'),
    raw = encode(game, stamp)
  if (!a.some((x) => json(decode(x).s) === json(game))) {
    a.push(raw)
    localStorage.setItem(archiveKey, json(a))
  }
}
function install(raw) {
  const checked = decode(raw)
  if (!confirm('Remplacer la partie en cours ? Elle sera conservée en secours si elle est valide.')) return
  run(() => {
    const current = localOnly ? stored : localStorage.getItem(mainKey)
    if (current && !locked && current !== stored) {
      notice('Partie modifiée dans un autre onglet. Réessayez.')
      return
    }
    if (!locked) collect()
    else stored = ''
    locked = false
    game = checked.s
    stamp = checked.time
    comment = ''
    notice('')
    persist(true)
    sync()
    document.querySelector('dialog').close()
  })
}
function modal(title, html) {
  $('msg').textContent = ''
  $('modalTitle').textContent = title
  $('tech').innerHTML = html
  document.querySelector('dialog').showModal()
}
function openFiles() {
  let library = [],
    backup = ''
  if (!localOnly) {
    try {
      library = JSON.parse(localStorage.getItem(archiveKey) || '[]')
      backup = localStorage.getItem(bakKey)
    } catch {}
  }
  modal(
    'Sauvegardes',
    '<button id="download">Exporter la partie</button><label>Importer une copie JSON<input type="file" id="upload" accept=".json,application/json"></label><button id="restore">Restaurer le secours</button>' +
      library
        .map((x, i) => '<button data-save="' + i + '">Partie terminée ' + (i + 1) + '</button>')
        .join(''),
  )
  const restore = (raw) => {
    try {
      install(raw)
    } catch {
      $('msg').textContent = 'Copie invalide. La partie reste intacte.'
    }
  }
  ;/** @type {HTMLButtonElement} */ ($('restore')).disabled = !backup
  $('restore').onclick = () => restore(backup)
  for (const b of document.querySelectorAll('[data-save]'))
    if (b instanceof HTMLButtonElement) b.onclick = () => restore(library[b.dataset.save])
  $('upload').onchange = async (e) => {
    const file = /** @type {HTMLInputElement} */ (e.target).files[0]
    if (file) restore(file.size > 20000 ? '' : await file.text())
  }
  $('download').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([encode(game, stamp)], { type: 'application/json' }))
    a.download = 'le-tour-de-main.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
}
$('files').onclick = openFiles
$('archive').onclick = () =>
  modal(
    'Notes de Glose',
    notes
      .slice(0, game.p + 1)
      .map(
        (a, i) =>
          '<h3>' +
          heads[i] +
          '</h3>' +
          a
            .slice(0, i === game.p ? game.r + 1 : a.length)
            .map((x) => '<p>' + x + '</p>')
            .join(''),
      )
      .join(''),
  )
$('restart').onclick = () => install(encode(fresh(crypto.getRandomValues(new Uint32Array(1))[0]), now()))
$('page').onclick = (e) => {
  if (!(e.target instanceof Element)) return
  const b = e.target.closest('button[data-a]')
  if (!(b instanceof HTMLButtonElement)) return
  const a = b.dataset.a
  run(() => {
    sync(a)
    if (['auto', 'next'].includes(a)) window.scrollTo(0, 0)
  })
}
run(load)
setInterval(() => {
  if (!document.hidden && game && (now() - stamp >= 1000 || now() < stamp - 1000)) run(() => sync())
}, 250)
addEventListener('storage', (e) => {
  if (e.key === mainKey && game) run(() => sync())
})
document.addEventListener('visibilitychange', () => {
  if (game) run(() => sync())
})
if (location.protocol !== 'file:' && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('./sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      available = true
      showStatus()
    })
    .catch(() => notice('Cache hors ligne indisponible sur ce navigateur.'))
}
