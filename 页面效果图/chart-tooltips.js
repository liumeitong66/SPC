(()=>{
  const selector='[data-custom-chart],.device-analysis-card,.export-chart,[data-runtime-chart]';
  let box;const ready=new WeakSet();
  const caption=c=>c.querySelector('.phead-title b,.phead b,.panel-title,.panel-head b')?.textContent.trim()||'图表';
  const svgTitle=n=>n instanceof SVGElement?n.querySelector(':scope>title'):null;
  const titleOf=n=>svgTitle(n)?.textContent.trim()||n?.getAttribute?.('title')||n?.dataset?.chartTooltip;
  function put(n,text){if(text&&!titleOf(n))n.dataset.chartTooltip=text}
  function takeTitle(node){
    const nativeTitle=svgTitle(node);
    const text=nativeTitle?.textContent.trim()||node.getAttribute('title')||node.dataset.chartTooltip;
    if(!text)return '';
    if(nativeTitle){
      if(node.matches('svg')&&!node.hasAttribute('aria-label'))node.setAttribute('aria-label',text);
      nativeTitle.remove();
    }
    if(nativeTitle||node.hasAttribute('title')){
      node.dataset.chartTooltip=text;
      node.removeAttribute('title');
    }
    return text;
  }
  function prepare(svg,c){if(ready.has(svg))return;ready.add(svg);svg.querySelectorAll('title').forEach(t=>{if(t.textContent.includes('二次复判'))t.textContent=t.textContent.replaceAll('二次复判','最终复判')});const texts=[...svg.querySelectorAll('text')].map(n=>({text:n.textContent.trim(),x:Number(n.getAttribute('x')),y:Number(n.getAttribute('y'))})).filter(t=>t.text);
    const pie=[...svg.querySelectorAll('circle[stroke-dasharray],path[d*="A"]')].filter(n=>!titleOf(n));const legends=texts.filter(t=>/·\s*[\d,]+/.test(t.text));pie.forEach((n,i)=>put(n,legends[i]?.text));
    for(const n of svg.querySelectorAll('rect')){if(n.closest('defs')||titleOf(n)||titleOf(n.parentElement))continue;const width=+n.getAttribute('width'),height=+n.getAttribute('height');if(width<=10||height<3||n.getAttribute('fill')==='none'||/track|grid/.test(n.getAttribute('class')||''))continue;const x=+n.getAttribute('x'),y=+n.getAttribute('y'),horizontal=width>height,near=texts.filter(t=>horizontal?Math.abs(t.y-(y+height/2))<15:Math.abs(t.x-(x+width/2))<15),name=near.find(t=>!/^[-\d,.%]+$/.test(t.text)),value=near.find(t=>/^[-\d,.]+%?$/.test(t.text));if(name&&value)put(n,name.text+'\n'+caption(c)+'：'+value.text)}
  }
  function detail(target,c,e){const svg=target.closest('svg');if(svg)prepare(svg,c);let text="";for(let node=target;node;node=node.parentElement){const hint=takeTitle(node);if(!text)text=hint;if(node===c)break}const item=target.closest('.legend-item,.device-legend-item');if(item)return item.innerText.trim().replace(/\n+/g,'：');if(text)return text;const row=target.closest('.device-yield-row,.quality-bar,.export-bar-row,.legend-item,.device-legend-item');if(row)return row.getAttribute('title')||row.innerText.trim().replace(/\n+/g,'：');const pie=target.closest('.pie-graphic');if(pie){const list=[...c.querySelectorAll('.legend-item')].map(n=>({name:n.querySelector('.legend-name')?.textContent,value:n.querySelector('.legend-value')?.textContent})),rect=pie.getBoundingClientRect();let angle=(Math.atan2(e.clientY-rect.top-rect.height/2,e.clientX-rect.left-rect.width/2)+Math.PI/2+Math.PI*2)%(Math.PI*2)/(Math.PI*2)*100,sum=0;for(const item of list){sum+=parseFloat(item.value)||0;if(angle<=sum)return item.name+'\n占比：'+item.value}return list.map(x=>x.name+'：'+x.value).join('\n')}
    if(svg){let nearest=null,distance=Infinity;for(const point of svg.querySelectorAll('circle')){const t=titleOf(point);if(!t)continue;const r=point.getBoundingClientRect(),dist=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);if(dist<distance){nearest=t;distance=dist}}if(distance<35)return nearest}return ''}
  function hide(){if(box)box.hidden=true}
  document.addEventListener('pointermove',e=>{const c=e.target.closest(selector);if(!c||e.target.closest('.phead,.quality-component-tools,.shared-layout-drag')){hide();return}const text=detail(e.target,c,e);if(!text){hide();return}if(!box){box=document.createElement('div');box.className='spc-chart-tooltip';box.setAttribute('role','tooltip');document.body.append(box)}box.textContent=(caption(c)+'\n'+text).replaceAll('二次复判','最终复判');box.hidden=false;box.style.left=Math.max(8,Math.min(e.clientX+14,innerWidth-box.offsetWidth-8))+'px';box.style.top=Math.max(8,Math.min(e.clientY+14,innerHeight-box.offsetHeight-8))+'px'});
  document.addEventListener('pointerleave',hide);document.addEventListener('scroll',hide,true);window.addEventListener('blur',hide);
})();
