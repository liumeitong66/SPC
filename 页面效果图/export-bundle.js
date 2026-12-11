(() => {
  const encode = new TextEncoder();
  const image = kind => Uint8Array.from(atob(window.spcExportSampleImages[kind]), char => char.charCodeAt(0));
  const csv = rows => '\ufeff' + rows.map(row => row.map(value => {
    const text = String(value ?? '').trim();
    return '"' + (/^[=+@]|^-[^\d—]/.test(text) ? "'" : '') + text.replaceAll('"','""') + '"';
  }).join(',')).join('\r\n');
  const crcTable = Array.from({length:256},(_,value) => {
    for (let bit=0; bit<8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    return value >>> 0;
  });
  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
    return (crc ^ 0xffffffff) >>> 0;
  }

  // Small uncompressed ZIP archives stay usable when these pages are opened directly from disk.
  function zip(entries) {
    const files=[], directory=[];
    let offset=0, directorySize=0;
    const now = new Date();
    const time = (now.getHours()<<11) | (now.getMinutes()<<5) | (now.getSeconds()>>1);
    const day = ((now.getFullYear()-1980)<<9) | ((now.getMonth()+1)<<5) | now.getDate();
    for (const [path,content] of entries) {
      const name=encode.encode(path);
      const bytes=typeof content==='string'?encode.encode(content):content;
      const checksum=crc32(bytes);
      const header=new DataView(new ArrayBuffer(30));
      header.setUint32(0,0x04034b50,true);
      header.setUint16(4,20,true);
      header.setUint16(6,0x0800,true);
      header.setUint16(10,time,true);
      header.setUint16(12,day,true);
      header.setUint32(14,checksum,true);
      header.setUint32(18,bytes.length,true);
      header.setUint32(22,bytes.length,true);
      header.setUint16(26,name.length,true);
      files.push(header.buffer,name,bytes);

      const record=new DataView(new ArrayBuffer(46));
      record.setUint32(0,0x02014b50,true);
      record.setUint16(4,20,true);
      record.setUint16(6,20,true);
      record.setUint16(8,0x0800,true);
      record.setUint16(12,time,true);
      record.setUint16(14,day,true);
      record.setUint32(16,checksum,true);
      record.setUint32(20,bytes.length,true);
      record.setUint32(24,bytes.length,true);
      record.setUint16(28,name.length,true);
      record.setUint32(42,offset,true);
      directory.push(record.buffer,name);
      directorySize+=46+name.length;
      offset+=30+name.length+bytes.length;
    }
    const end=new DataView(new ArrayBuffer(22));
    end.setUint32(0,0x06054b50,true);
    end.setUint16(8,entries.length,true);
    end.setUint16(10,entries.length,true);
    end.setUint32(12,directorySize,true);
    end.setUint32(16,offset,true);
    return new Blob([...files,...directory,end.buffer],{type:'application/zip'});
  }

  function component(rows,label,withImage) {
    const filename=label+'.csv';
    const data=csv(rows);
    if (!withImage) return {filename,blob:new Blob([data],{type:'text/csv;charset=utf-8'})};
    return {
      filename:label+'.zip',
      blob:zip([[filename,data],['器件图/演示器件图.jpg',image('component')],
        ['说明.txt','本包内图像为原型内置演示图。报表记录以页面勾选内容为准。']])
    };
  }

  function project(templateIds,options) {
    const directory=[];
    const samples=window.spcComboSamples;
    const projects=samples.projects.filter(template=>templateIds.includes(template.uuid));
    const imagePaths = {
      board:'图像/整板大图示例.jpg',
      false:'图像/误报小图示例.jpg',
      ng:'图像/NG小图示例.jpg',
      ok:'图像/OK小图示例.jpg'
    };
    const needed=new Set();
    const result = row => {
      const final=row.second==='—'?row.review:row.second;
      const isNg=final==='不良'||final==='漏报';
      if (row.algorithm==='不良') return isNg?'不良':'误报';
      return isNg?'漏报':final==='直通'?'直通':'良好';
    };
    const records=[];
    for (const template of projects) {
      if (options.includeTemplate) {
        directory.push(['模板/'+template.name+'.json',JSON.stringify({id:template.uuid,name:template.name,devices:template.devices},null,2)]);
      }
      if (!options.images.length) continue;
      const devices=template.devices.map(name=>[name,samples.devices.find(device=>device.name===name)?.sn||'']);
      for (const row of window.spcSamplePcbRows({name:template.name,devices})) {
        const detection=result(row);
        if (options.skip && ['直通','良好'].includes(detection)) continue;
        const classification=detection==='误报'?'false':['不良','漏报'].includes(detection)?'ng':'ok';
        const kinds=options.images.filter(kind=>kind==='board'||kind===classification);
        kinds.forEach(kind=>needed.add(kind));
        records.push([row.templateName,row.id,row.barcode,row.time,detection,...Object.keys(imagePaths).map(kind=>kinds.includes(kind)?imagePaths[kind]:'')]);
      }
    }
    if (options.images.length) {
      directory.push(['检测结果.csv',csv([['模板名称','PCB ID','条码号','检测开始时间','检测结果','整板大图','误报小图','NG小图','OK小图'],...records])]);
    }
    for (const kind of needed) directory.push([imagePaths[kind],image(kind==='board'?'board':'component')]);
    directory.push(['说明.txt','本包由 SPC 原型的演示记录和内置演示图生成。未连接生产环境或 Buddy。']);
    return {filename:'项目统计数据.zip',blob:zip(directory)};
  }
  window.spcExportBundle={project,component};
})();
