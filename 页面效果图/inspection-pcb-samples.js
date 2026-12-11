(() => {
  const resultPairs = [['不良','误报'],['良好','直通'],['不良','不良'],['良好','直通'],['不良','误报'],['良好','良好']];
  const secondPairs = [['良好','J20816 · 李明'],['—','—'],['不良','J20731 · 赵敏'],['良好','J20816 · 李明'],['漏报','J20731 · 赵敏'],['—','—']];
  const areaByDevice = {'AOI-01':'区域A','AOI-02':'区域B','AOI-03':'区域C','AOI-04':'区域D','AOI-05':'区域B','AOI-06':'区域C','AOI-07':'区域A','AOI-08':'区域D','AOI-09':'区域A','AOI-10':'区域B','AOI-11':'区域C','AOI-12':'区域D'};
  window.spcSampleDeviceAreas=areaByDevice;
  window.spcSamplePcbRows=(project,device=null)=>{
    return Array.from({length:6},(_,index) => {
      const [name,sn] = project.devices[index%project.devices.length];
      const [algorithm,review] = resultPairs[index];
      const [second,secondReviewer] = secondPairs[index];
      const stamp = 29-index*2;
      const template = device?.projects[index % device.projects.length];
      const templateName = template?.name || project.name;
      const barcodeBase = `SY-${name.replace('AOI-','')}-${templateName.split('_')[0]}-${String(index+1).padStart(2,'0')}`;
      const barcodes = index%3===0 ? [barcodeBase,`${barcodeBase}-A`] : index%3===2 ? [barcodeBase,`${barcodeBase}-A`,`${barcodeBase}-B`] : [barcodeBase];
      return {device:name,sn,templateName,templateUuid:template?.uuid,area:areaByDevice[name]||'区域A',id:`${(device ? name + '-' : '') + templateName.replace(/[^A-Za-z0-9]/g,'')}_${String(index+1).padStart(2,'0')}_20260804`,barcode:barcodes.join(','),algorithm,review,second,secondReviewer,total:2350+index*130,ok:algorithm==='良好'?2480+index*100:2338+index*126,time:`2026-08-04 14:${String(stamp).padStart(2,'0')}:18`,duration:(9.41+index*.37).toFixed(2),reviewer:['J20678 · 张三','J20542 · 王芳','J20911 · 陈杰'][index%3]};
    });
  };
})();
