const fs = require('node:fs'),
  vm = require('node:vm')
const files = ['rules', 'progress', 'sim', 'story', 'save', 'art', 'view', 'boot']
const read = (n) => fs.readFileSync('docs/' + n + '.js', 'utf8')
function engine(extra = '') {
  return vm.runInThisContext(
    '(()=>{' +
      files.slice(0, 3).map(read).join('\n') +
      extra +
      ';return {account,route,double,proof,targets,missing,fresh,act,step,advance,cohort,forecast,cost,goal,ready,scale,tax,tri,ends,risk,bid,rank:ranks,merit,best,names}})()',
  )
}
module.exports = { engine }
if (require.main === module) {
  for (const f of files) new vm.Script(read(f), { filename: f })
  const html = fs.readFileSync('docs/index.html', 'utf8')
  const code = files.map(read).join('\n')
  new vm.Script(code)
  fs.writeFileSync(
    '../Le-tour-de-main.html',
    html
      .replace(/<script src=.*?<\/script>/g, '')
      .replace('</body>', () => '<script>' + code + '</script></body>'),
  )
}
