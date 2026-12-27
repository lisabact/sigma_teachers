'use strict';

const ns = 'http://www.w3.org/2000/svg';
const palette = ['#c8acf9', '#acc9f3', '#ff8456'];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const drawings = [...document.querySelectorAll('[data-art]')];

function svgElement(tag, attrs = {}) {
  const node = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

function ellipsePath(cx, cy, rx, ry, angle) {
  const radians = angle * Math.PI / 180;
  const dx = rx * Math.cos(radians), dy = rx * Math.sin(radians);
  const arc = ' A ' + rx + ' ' + ry + ' ' + angle + ' 0 1 ';
  return 'M ' + (cx + dx) + ' ' + (cy + dy) + arc + (cx - dx) + ' ' + (cy - dy) + arc + (cx + dx) + ' ' + (cy + dy) + ' Z';
}

function draw(container) {
  const {width: w, height: h} = container.getBoundingClientRect();
  if (!w || !h) return;
  const svg = svgElement('svg', {viewBox: '0 0 ' + w + ' ' + h, 'aria-hidden':'true', focusable:'false'});
  container.replaceChildren(svg);
  const radius = Math.max(4, Math.min(11, document.documentElement.clientWidth * .0065));
  function trail(d, color = '#bdbdbd', fill = 'none') {
    const p = svgElement('path', {d, fill, stroke:color, 'stroke-width':1.15});
    svg.append(p);
    return p;
  }
  function dot(path, color, offset, seconds, options = {}) {
    const group = svgElement('g');
    const mobileScale = document.documentElement.clientWidth <= 760 ? 1.3 : 1;
    const r = options.number ? Math.max(11, radius * 1.8) : (options.radius || radius) * mobileScale;
    group.append(svgElement('circle', {r, fill:color}));
    if (options.number) {
      const label = svgElement('text', {'text-anchor':'middle',y:r*.39,'font-family':'Arial,sans-serif','font-size':r*1.35});
      label.textContent = options.number;
      group.append(label);
    }
    if (options.number || reducedMotion.matches) {
      const point = path.getPointAtLength(offset * path.getTotalLength());
      group.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ')');
    } else {
      const duration = seconds * 3;
      const attrs = {path:path.getAttribute('d'), dur:duration+'s', begin:'-'+(offset*duration)+'s', repeatCount:'indefinite'};
      if (options.shuttle) Object.assign(attrs,{keyPoints:'0;1;0',keyTimes:'0;0.5;1',calcMode:'linear'});
      if (options.ease) Object.assign(attrs, {
        calcMode:'spline', keyTimes:'0;0.27;0.56;0.82;1',
        keyPoints:'0;0.43;1;0.48;0',
        keySplines:'.34 .12 .64 .83;.28 .12 .72 .91;.34 .16 .68 .78;.28 .22 .66 .91'
      });
      group.append(svgElement('animateMotion', attrs));
    }
    svg.append(group);
  }
  const kind = container.dataset.art;
  if (kind === 'orbit') {
    const upright = container.classList.contains('orbit') && h > w;
    const mobileHero = upright && matchMedia('(max-width: 760px)').matches;
    const tilt = mobileHero ? 17 : upright ? 8 : Math.atan2(h*.24,w) * 180/Math.PI * 1.8;
    const rx = w * (mobileHero ? .44 : upright ? .478 : .484);
    const ry = h * (upright ? .482 : .426);
    const paths = [-tilt, tilt].map(a => trail(ellipsePath(w/2,h/2,rx,ry,a)));
    dot(paths[0],palette[0],.27,29); dot(paths[0],palette[0],.77,29);
    dot(paths[1],palette[0],.03,33); dot(paths[1],palette[0],.53,33);
    if (container.closest('dialog')) {
      for (const [i,c] of [...svg.querySelectorAll('circle')].entries()) c.setAttribute('fill',palette[[2,1,0,2][i]]);
    }
  } else if (kind === 'mission' || kind === 'single') {
    const count = kind === 'mission' ? 3 : 1;
    const paths = [];
    const id = 'mission-clip-' + drawings.indexOf(container);
    for (let i=0; i<count; i++) {
      const dx = w/count;
      const p = trail(ellipsePath(dx*(i+.5),h/2,dx*(count===1?.485:.59),h*(count===1?.47:.445),count===1?-30:-22), '#bebebe', count===1?'none':'#fff');
      if (i>0) {
        const clip = svgElement('clipPath',{id:id+i});
        clip.append(svgElement('path',{d:paths[i-1].getAttribute('d')}));
        svg.append(clip,svgElement('path',{d:p.getAttribute('d'),fill:palette[2],'clip-path':'url(#'+id+i+')'}));
      }
      paths.push(p);
    }
    paths.forEach((path, i) => {
      const number = Number(container.dataset.number || i + 1);
      const offset = .67;
      dot(path, palette[0], offset, 0, {number});
    });
  } else if (kind === 'bounce') {
    const y=h-6; let d='M 5 '+y;
    const fractions=[0,.15,.34,.625,1], heights=[.25,.46,.69,.97];
    for (let i=0;i<4;i++){
      const left=5+(w-10)*fractions[i], right=5+(w-10)*fractions[i+1];
      d+=' A '+((right-left)/2)+' '+(h*heights[i])+' 0 0 1 '+right+' '+y;
    }
    const p=trail(d);
    for(let i=0;i<7;i++) dot(p,palette[i%3],i/7,30,{shuttle:true,radius:radius*.88});
  } else if (kind === 'portrait') {
    const r=Math.min(w*.25,h*.5), x=1, y=1;
    const d='M '+x+' '+h+' V '+(r+y)+' Q '+x+' '+y+' '+(r+x)+' '+y+' H '+(w-r-x)+' Q '+(w-x)+' '+y+' '+(w-x)+' '+(r+y)+' V '+h;
    const p=trail(d);
    const index = drawings.indexOf(container) % 3;
    dot(p, palette[index], [.13,.38,.75][index], [28,36,32][index], {ease:true});
    dot(p, palette[(index+1)%3], [.61,.84,.24][index], [39,30,43][index], {ease:true});

  }
}
const resize = new ResizeObserver(entries=>entries.forEach(entry=>draw(entry.target)));
drawings.forEach(el=>resize.observe(el));
reducedMotion.addEventListener('change',()=>drawings.forEach(draw));

// Each group includes its trailing gap, so the second copy starts exactly one loop later.
const filmTrack = document.querySelector('.film-track');
const secondGroup = filmTrack.querySelector('.film-group').cloneNode(true);
secondGroup.setAttribute('aria-hidden', 'true');
filmTrack.append(secondGroup);
filmTrack.classList.add('loop');

const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
document.querySelectorAll('.condition').forEach(card => {
  function resetTilt() {
    card.style.removeProperty('--tilt-x');
    card.style.removeProperty('--tilt-y');
  }
  card.addEventListener('pointermove', event => {
    if (!finePointer.matches || reducedMotion.matches || event.pointerType === 'touch') return;
    const box = card.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, 2 * (event.clientX - box.left) / box.width - 1));
    const y = Math.max(-1, Math.min(1, 2 * (event.clientY - box.top) / box.height - 1));
    card.style.setProperty('--tilt-x', (-2.3*y).toFixed(2) + 'deg');
    card.style.setProperty('--tilt-y', (2.3*x).toFixed(2) + 'deg');
  });
  card.addEventListener('pointerleave', resetTilt);
  card.addEventListener('pointercancel', resetTilt);
  finePointer.addEventListener('change', resetTilt);
  reducedMotion.addEventListener('change', resetTilt);
});

const header = document.querySelector('.site-header');
const headerResize = new ResizeObserver(() => {
  document.documentElement.style.setProperty('--header-height', header.offsetHeight + 'px');
});
headerResize.observe(header);

const menuButton=document.querySelector('.menu-button');
const nav=document.querySelector('#header-nav');
function setMenu(open){
  menuButton.setAttribute('aria-expanded',String(open));
  menuButton.setAttribute('aria-label',open ? 'Сигма — закрыть меню разделов' : 'Сигма — открыть меню разделов');
  nav.classList.toggle('open',open);
}
menuButton.addEventListener('click',()=>setMenu(menuButton.getAttribute('aria-expanded')!=='true'));
document.addEventListener('click',event=>{
  if(event.target.closest('a') || !event.target.closest('.site-header')) setMenu(false);
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && nav.classList.contains('open')) {setMenu(false);menuButton.focus();}
});
matchMedia('(max-width:760px)').addEventListener('change',()=>setMenu(false));

const form=document.querySelector('#teacher-form');
const dialog=document.querySelector('#success');
const submitButton=form.querySelector('[type=submit]');
const statusMessage=document.querySelector('#form-status');
function closeDialog(){dialog.close();}
dialog.querySelectorAll('.close-dialog,.close-x').forEach(b=>b.addEventListener('click',closeDialog));
dialog.addEventListener('click',event=>{
  if(event.target!==dialog) return;
  const r=dialog.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) closeDialog();
});
dialog.addEventListener('close',()=>submitButton.focus({preventScroll:true}));
form.addEventListener('input',event=>{
  if(event.target.setCustomValidity) event.target.setCustomValidity('');
  statusMessage.hidden=true;
});
form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(submitButton.disabled) return;
  const data=new FormData(form);
  for(const input of form.querySelectorAll('input:not([type=checkbox]),textarea')){
    const value=input.value.trim();
    data.set(input.name,value);
    if(input.required && !value){input.setCustomValidity('Заполни это поле.');input.reportValidity();return;}
  }
  if(!form.reportValidity()) return;
  data.set('trial', form.elements.trial.checked ? 'Да' : 'Нет');
  data.set('consent', form.elements.consent.checked ? 'Да' : 'Нет');
  data.set('_subject', 'Новая заявка преподавателя — Сигма');
  submitButton.disabled=true;submitButton.textContent='Отправляем…';statusMessage.hidden=true;
  try{
    if(location.protocol==='file:') throw Error('file');
    const response=await fetch(form.action,{method:'POST',headers:{Accept:'application/json'},body:data});
    if(!response.ok) throw Error('request');
    const result=await response.json();
    if(result.ok===false || result.error || result.errors?.length) throw Error('request');
    form.reset();
    dialog.showModal();dialog.querySelector('.close-dialog').focus();
  }catch(error){
    statusMessage.textContent=error.message==='file'?'Для отправки анкеты открой опубликованный сайт на GitHub Pages.':'Не удалось отправить анкету. Ответы остались в форме — попробуй ещё раз.';
    statusMessage.hidden=false;
  }finally{
    submitButton.disabled=false;submitButton.textContent='Отправить заявку';
  }
});
