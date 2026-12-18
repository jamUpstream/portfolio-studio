import { colors, defaultLook, hairColors, randomLook, skinTones, type Look } from '../player/look.ts'
import { button, element } from './projectPanel.ts'
import './wardrobe.css'

type Editor = {
  look: Look
  owner: boolean
  preview: (host: HTMLElement) => { show: (look: Look) => void, dispose: () => void }
  save: (look: Look) => Promise<boolean>
  close: () => void
}
const fabrics = ['Sage','Ivory','Ink','Clay','Ocean','Mustard','Rose','Plum']

function icon(path: string) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns,'svg')
  const line = document.createElementNS(ns,'path')
  svg.setAttribute('viewBox','0 0 24 24')
  svg.setAttribute('aria-hidden','true')
  line.setAttribute('d',path)
  svg.append(line)
  return svg
}

export function openWardrobe(options: Editor): void {
  let look = options.look
  const dialog = element('dialog')
  dialog.id = 'wardrobe'
  const title = element('h2',options.owner ? 'James’s avatar' : 'Customize avatar')
  title.id = 'wardrobe-title'
  dialog.setAttribute('aria-labelledby',title.id)
  const header = element('header')
  const close = button('','Close',()=>dialog.close(),'wardrobe-close')
  close.append(icon('M6 6l12 12M6 18L18 6'))
  header.append(title,close)

  const stage = element('div','','wardrobe-stage')
  const model = element('div','','wardrobe-model')
  model.tabIndex = 0
  model.setAttribute('role','group')
  model.setAttribute('aria-label','Avatar preview. Drag or use the left and right arrow keys to rotate.')
  const hint = element('span','Drag to rotate')
  hint.prepend(icon('M7 16C4 15 2 14 2 12c0-3 5-5 10-5s10 2 10 5c0 2.5-4 4.5-10 5m3-3-3 3 3 3'))
  const shuffle = button('Randomize','Randomize',()=>apply(randomLook()),'wardrobe-random')
  shuffle.prepend(icon('M3 6h2c6 0 8 12 13 12h3l-3-3m0 6 3-3M3 18h2c2 0 3.5-1.5 5-3.5m4-5C15.5 7.5 17 6 19 6h2l-3-3m0 6 3-3'))
  const tools = element('div','','wardrobe-tools')
  tools.append(hint,shuffle)
  stage.append(model,tools)

  const tabs = element('div','','wardrobe-tabs')
  tabs.setAttribute('role','tablist')
  tabs.setAttribute('aria-label','Avatar options')
  const fields = element('div','','wardrobe-fields')
  const error = element('p','','wardrobe-error')
  error.setAttribute('role','alert')
  const updates: (()=>void)[] = []
  function apply(next: Look) {
    look = next
    error.textContent = ''
    for (const update of updates) update()
    preview.show(look)
  }
  function group(key: keyof Look, name: string, labels: string[], palette?: readonly number[]) {
    const field = element('fieldset')
    const legend = element('legend',name)
    const choices = element('div','',palette ? 'wardrobe-swatches' : 'wardrobe-styles')
    if (palette) {
      const value = element('span')
      value.setAttribute('aria-hidden','true')
      legend.append(value)
      updates.push(()=>{value.textContent = labels[look[key]]!})
    }
    labels.forEach((label,i)=>{
      const option = element('label')
      const input = element('input')
      input.type = 'radio'
      input.name = key
      input.value = String(i)
      input.onchange = ()=>apply({...look,[key]:i})
      const face = element('span',palette ? '' : label)
      if (palette) {
        input.setAttribute('aria-label',label)
        option.title = label
        face.style.backgroundColor = '#'+palette[i]!.toString(16).padStart(6,'0')
      }
      updates.push(()=>{input.checked = look[key] === i})
      option.append(input,face)
      choices.append(option)
    })
    field.append(legend,choices)
    return field
  }
  const sections = [
    ['Appearance',
      group('skin','Skin tone',['Porcelain','Sand','Warm','Amber','Umber','Cocoa'],skinTones),
      group('hair','Hairstyle',['Crop','Curls','Bob']),
      group('hairColor','Hair color',['Espresso','Black','Chestnut','Honey','Silver','Auburn'],hairColors),
      group('glasses','Glasses',['None','Round'])],
    ['Outfit',
      group('top','Shirt',['Sweater','Striped','Overshirt']),
      group('shirt','Shirt color',fabrics,colors),
      group('pants','Pants',fabrics,colors),
      group('shoes','Shoes',fabrics,colors)],
    ['Extras',
      group('hat','Headwear',['None','Beanie','Cap']),
      group('hatColor','Hat color',fabrics,colors),
      group('bag','Backpack',['Off','On'])],
  ] as const
  const panels = sections.map(([name,...groups],i)=>{
    const tab = button(name,name,()=>activate(i))
    const panel = element('div')
    tab.id = 'wardrobe-tab-'+i
    panel.id = 'wardrobe-panel-'+i
    tab.setAttribute('role','tab')
    tab.setAttribute('aria-controls',panel.id)
    panel.setAttribute('role','tabpanel')
    panel.setAttribute('aria-labelledby',tab.id)
    tab.onkeydown = e=>{
      const next = {ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:sections.length-1}[e.key]
      if (next===undefined) return
      e.preventDefault()
      activate((next+sections.length)%sections.length)
    }
    panel.append(...groups)
    tabs.append(tab)
    fields.append(panel)
    return {tab,panel}
  })
  function activate(index:number) {
    panels.forEach(({tab,panel},i)=>{
      tab.tabIndex = i===index ? 0 : -1
      tab.setAttribute('aria-selected',String(i===index))
      panel.hidden = i!==index
    })
    fields.scrollTop = 0
    panels[index]!.tab.focus({preventScroll:true})
  }

  const footer = element('footer')
  const reset = button('Reset','Reset',()=>apply(defaultLook),'wardrobe-reset')
  const save = button('Save avatar','Save avatar',async()=>{
    save.disabled = true
    fields.inert = shuffle.disabled = reset.disabled = true
    save.textContent = 'Saving…'
    try {
      if (await options.save(look)) {
        dialog.close()
        return
      }
    } catch { /* Keep the current look available for another attempt. */ }
    fields.inert = shuffle.disabled = reset.disabled = save.disabled = false
    save.textContent = 'Save avatar'
    error.textContent = options.owner ? 'Couldn’t save. Please try again.' : 'Allow browser storage to save this avatar.'
    save.focus()
  },'wardrobe-save')
  footer.append(error,reset,save)
  dialog.append(header,stage,tabs,fields,footer)
  dialog.onkeydown = e=>e.stopPropagation()
  dialog.onclose = ()=>{
    preview.dispose()
    dialog.remove()
    options.close()
  }
  document.body.append(dialog)
  dialog.showModal()
  activate(0)
  const preview = options.preview(model)
  apply(look)
}
